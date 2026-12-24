import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createRecoveryKeyBundle,
  DEFAULT_ARGON2_PARAMS,
  generateMasterDek,
  wrapDekWithIdentityQuestions,
  wrapDekWithPassword,
  wrapDekWithPinAndDeviceSecret,
  type IdentityRecoveryWrappedBundle,
} from '../shared/crypto';
import type {
  Language,
  SecurityAnalysisSummary,
  ThemeMode,
  UserProfile,
  UserSecurity,
  VaultCategoryRecord,
  VaultItemRecord,
} from '../shared/types';
import { VAULT_CATEGORIES } from '../shared/types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  deleteEmailRegistryEntry,
  ensureEmailRegistryEntry,
  markEmailDeletedInRegistry,
} from './emailRegistry';
import {
  getOrCreateDeviceIdentity,
  purgeLocalAccountArtifacts,
  saveLocalPinWrap,
} from './localSecureStorage';

export interface CloudAccountRecord {
  uid: string;
  email: string;
  phone: string;
  fullName: string;
  birthDate: string;
  photoDataUrl: string;
  securityQuestions: [string, string, string];
  identityRecoveryBundle: IdentityRecoveryWrappedBundle;
  language: Language;
  theme: ThemeMode;
  autoLockMinutes: number;
  clipboardClearSeconds: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudAuthSession {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

export interface SavedSecurityReport {
  id: string;
  uid: string;
  overallScore: number;
  totalCount: number;
  weakCount: number;
  reusedCount: number;
  agedCount: number;
  createdAtMs: number;
}

function makeDocId(prefix: string): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${Date.now()}_${hex}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').slice(0, max);
}

function clampInt(val: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function clampTags(tags: string[]): string[] {
  return tags
    .map((t) => clampStr(t.trim(), 40))
    .filter(Boolean)
    .slice(0, 10);
}

function toTimestampMs(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function accountToUserProfile(acc: CloudAccountRecord): UserProfile {
  return {
    uid: acc.uid,
    fullName: acc.fullName,
    email: acc.email,
    phone: acc.phone,
    birthDate: acc.birthDate,
    photoDataUrl: acc.photoDataUrl,
    language: acc.language,
    theme: acc.theme,
    autoLockMinutes: acc.autoLockMinutes,
    clipboardClearSeconds: acc.clipboardClearSeconds,
    notifyNewLogin: false,
    notifySecurityAlerts: false,
    notifyBackupReminder: false,
  };
}

export async function loadCloudAccountAndSecurity(uid: string): Promise<{
  account: CloudAccountRecord | null;
  profile: UserProfile | null;
  security: UserSecurity | null;
}> {
  const userPath = `users/${uid}`;
  const secPath = `users/${uid}/private/security`;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) {
      return { account: null, profile: null, security: null };
    }
    const account = userSnap.data() as CloudAccountRecord;
    const secSnap = await getDoc(doc(db, 'users', uid, 'private', 'security'));
    const security = secSnap.exists() ? (secSnap.data() as UserSecurity) : null;
    return {
      account,
      profile: accountToUserProfile(account),
      security,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${userPath} | ${secPath}`);
  }
}

export async function initializeCloudVaultAccount(input: {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  birthDate: string;
  photoDataUrl: string;
  masterPassword: string;
  pin: string;
  questions: [string, string, string];
  answers: [string, string, string];
  language: Language;
  theme: ThemeMode;
  purgeOrphaned?: boolean;
}): Promise<{
  account: CloudAccountRecord;
  profile: UserProfile;
  security: UserSecurity;
  dek: Uint8Array<ArrayBuffer>;
  recoveryKey: string;
}> {
  if (input.purgeOrphaned) {
    await purgeOrphanedCloudVaultData(input.uid);
  }
  const dek = generateMasterDek();
  const wrapped = await wrapDekWithPassword(dek, input.masterPassword, DEFAULT_ARGON2_PARAMS);
  const recovery = await createRecoveryKeyBundle(dek, DEFAULT_ARGON2_PARAMS);
  const identityBundle = await wrapDekWithIdentityQuestions(dek, {
    fullName: input.fullName,
    birthDate: input.birthDate,
    phone: input.phone,
    answers: input.answers,
  });

  const device = await getOrCreateDeviceIdentity();
  const pinWrap = await wrapDekWithPinAndDeviceSecret(dek, input.pin, device.deviceSecret);
  await saveLocalPinWrap({
    uid: input.uid,
    deviceId: device.deviceId,
    deviceSecret: device.deviceSecret,
    pinSalt: pinWrap.pinSalt,
    ciphertext: pinWrap.ciphertext,
    iv: pinWrap.iv,
    updatedAt: Date.now(),
  });

  const accountDoc = {
    uid: input.uid,
    fullName: clampStr(input.fullName.trim(), 120) || 'Pengguna',
    email: clampStr(input.email.trim().toLowerCase(), 254),
    phone: clampStr(input.phone.trim(), 32),
    birthDate: clampStr(input.birthDate.trim(), 16),
    photoDataUrl: clampStr(input.photoDataUrl, 160000),
    securityQuestions: [
      clampStr(input.questions[0].trim(), 200),
      clampStr(input.questions[1].trim(), 200),
      clampStr(input.questions[2].trim(), 200),
    ] as [string, string, string],
    identityRecoveryBundle: identityBundle,
    language: input.language,
    theme: input.theme,
    autoLockMinutes: 15,
    clipboardClearSeconds: 30,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const securityDoc = {
    uid: input.uid,
    kdfAlgorithm: 'argon2id' as const,
    kdfSalt: wrapped.kdfSalt,
    kdfMemory: wrapped.kdfMemory,
    kdfIterations: wrapped.kdfIterations,
    kdfParallelism: wrapped.kdfParallelism,
    wrappedDekCiphertext: wrapped.wrappedDekCiphertext,
    wrappedDekIv: wrapped.wrappedDekIv,
    recoveryWrappedDekCiphertext: recovery.recoveryWrappedDekCiphertext,
    recoveryWrappedDekIv: recovery.recoveryWrappedDekIv,
    recoveryKeyHint: clampStr(recovery.recoveryKeyHint, 64),
    recoveryKeyHash: recovery.recoveryKeyHash,
    pinEnabled: true,
    pinSalt: pinWrap.pinSalt,
    pinFailedAttempts: 0,
    pinLockedUntil: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', input.uid), accountDoc);
    batch.set(doc(db, 'users', input.uid, 'private', 'security'), securityDoc);
    await batch.commit();
    void ensureEmailRegistryEntry(accountDoc.email);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${input.uid}`);
  }

  const account: CloudAccountRecord = {
    ...accountDoc,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const security: UserSecurity = {
    uid: securityDoc.uid,
    kdfAlgorithm: securityDoc.kdfAlgorithm,
    kdfSalt: securityDoc.kdfSalt,
    kdfMemory: securityDoc.kdfMemory,
    kdfIterations: securityDoc.kdfIterations,
    kdfParallelism: securityDoc.kdfParallelism,
    wrappedDekCiphertext: securityDoc.wrappedDekCiphertext,
    wrappedDekIv: securityDoc.wrappedDekIv,
    recoveryWrappedDekCiphertext: securityDoc.recoveryWrappedDekCiphertext,
    recoveryWrappedDekIv: securityDoc.recoveryWrappedDekIv,
    recoveryKeyHint: securityDoc.recoveryKeyHint,
    recoveryKeyHash: securityDoc.recoveryKeyHash,
    pinEnabled: securityDoc.pinEnabled,
    pinSalt: securityDoc.pinSalt,
    pinFailedAttempts: securityDoc.pinFailedAttempts,
    pinLockedUntil: securityDoc.pinLockedUntil,
  };

  return {
    account,
    profile: accountToUserProfile(account),
    security,
    dek,
    recoveryKey: recovery.recoveryKey,
  };
}

export async function updateCloudProfile(
  uid: string,
  current: CloudAccountRecord,
  patch: Omit<UserProfile, 'uid'>,
): Promise<{ account: CloudAccountRecord; profile: UserProfile }> {
  const payload = {
    fullName: clampStr(patch.fullName.trim(), 120) || current.fullName,
    email: clampStr(patch.email.trim().toLowerCase(), 254),
    phone: clampStr(patch.phone.trim(), 32),
    birthDate: clampStr((patch.birthDate ?? current.birthDate).trim(), 16),
    photoDataUrl: clampStr(patch.photoDataUrl, 160000),
    language: patch.language,
    theme: patch.theme,
    autoLockMinutes: clampInt(patch.autoLockMinutes, 1, 120, 15),
    clipboardClearSeconds: clampInt(patch.clipboardClearSeconds, 5, 300, 30),
    updatedAt: serverTimestamp(),
  };
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  const account: CloudAccountRecord = {
    ...current,
    ...payload,
    updatedAt: Date.now(),
  };
  return { account, profile: accountToUserProfile(account) };
}

export async function updateCloudIdentityRecovery(
  uid: string,
  current: CloudAccountRecord,
  dek: Uint8Array<ArrayBuffer>,
  input: {
    fullName: string;
    birthDate: string;
    phone: string;
    questions: [string, string, string];
    answers: [string, string, string];
  },
): Promise<{ account: CloudAccountRecord; profile: UserProfile }> {
  const identityBundle = await wrapDekWithIdentityQuestions(dek, {
    fullName: input.fullName,
    birthDate: input.birthDate,
    phone: input.phone,
    answers: input.answers,
  });

  const payload = {
    fullName: clampStr(input.fullName.trim(), 120),
    birthDate: clampStr(input.birthDate.trim(), 16),
    phone: clampStr(input.phone.trim(), 32),
    securityQuestions: [
      clampStr(input.questions[0].trim(), 200),
      clampStr(input.questions[1].trim(), 200),
      clampStr(input.questions[2].trim(), 200),
    ] as [string, string, string],
    identityRecoveryBundle: identityBundle,
    updatedAt: serverTimestamp(),
  };
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  const account: CloudAccountRecord = {
    ...current,
    ...payload,
    updatedAt: Date.now(),
  };
  return { account, profile: accountToUserProfile(account) };
}

export async function updateCloudSecurityMasterPassword(
  uid: string,
  current: UserSecurity,
  bundle: Awaited<ReturnType<typeof wrapDekWithPassword>>,
): Promise<UserSecurity> {
  const patch = {
    kdfSalt: bundle.kdfSalt,
    kdfMemory: bundle.kdfMemory,
    kdfIterations: bundle.kdfIterations,
    kdfParallelism: bundle.kdfParallelism,
    wrappedDekCiphertext: bundle.wrappedDekCiphertext,
    wrappedDekIv: bundle.wrappedDekIv,
    pinFailedAttempts: 0,
    pinLockedUntil: 0,
    updatedAt: serverTimestamp(),
  };
  const path = `users/${uid}/private/security`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'security'), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return {
    ...current,
    kdfSalt: bundle.kdfSalt,
    kdfMemory: bundle.kdfMemory,
    kdfIterations: bundle.kdfIterations,
    kdfParallelism: bundle.kdfParallelism,
    wrappedDekCiphertext: bundle.wrappedDekCiphertext,
    wrappedDekIv: bundle.wrappedDekIv,
    pinFailedAttempts: 0,
    pinLockedUntil: 0,
  };
}

export async function updateCloudSecurityPin(
  uid: string,
  current: UserSecurity,
  patch: Partial<Pick<UserSecurity, 'pinEnabled' | 'pinSalt' | 'pinFailedAttempts' | 'pinLockedUntil'>>,
): Promise<UserSecurity> {
  const safePatch = {
    pinEnabled: patch.pinEnabled ?? current.pinEnabled,
    pinSalt: clampStr(patch.pinSalt ?? current.pinSalt, 256),
    pinFailedAttempts: clampInt(patch.pinFailedAttempts ?? current.pinFailedAttempts, 0, 20, 0),
    pinLockedUntil: Math.max(0, Math.round(patch.pinLockedUntil ?? current.pinLockedUntil)),
    updatedAt: serverTimestamp(),
  };
  const path = `users/${uid}/private/security`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'security'), safePatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return {
    ...current,
    ...safePatch,
  };
}

export async function regenerateCloudRecoveryKey(
  uid: string,
  current: UserSecurity,
  dek: Uint8Array<ArrayBuffer>,
): Promise<{ recoveryKey: string; security: UserSecurity }> {
  const recovery = await createRecoveryKeyBundle(dek, DEFAULT_ARGON2_PARAMS);
  const patch = {
    recoveryWrappedDekCiphertext: recovery.recoveryWrappedDekCiphertext,
    recoveryWrappedDekIv: recovery.recoveryWrappedDekIv,
    recoveryKeyHint: clampStr(recovery.recoveryKeyHint, 64),
    recoveryKeyHash: recovery.recoveryKeyHash,
    updatedAt: serverTimestamp(),
  };
  const path = `users/${uid}/private/security`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'security'), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return {
    recoveryKey: recovery.recoveryKey,
    security: {
      ...current,
      recoveryWrappedDekCiphertext: patch.recoveryWrappedDekCiphertext,
      recoveryWrappedDekIv: patch.recoveryWrappedDekIv,
      recoveryKeyHint: patch.recoveryKeyHint,
      recoveryKeyHash: patch.recoveryKeyHash,
    },
  };
}

export async function listAndSeedCloudCategories(uid: string): Promise<VaultCategoryRecord[]> {
  const path = `users/${uid}/categories`;
  try {
    const q = query(collection(db, 'users', uid, 'categories'), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map((d) => d.data() as VaultCategoryRecord);
    }

    const batch = writeBatch(db);
    const seeded: VaultCategoryRecord[] = VAULT_CATEGORIES.map((name) => {
      const id = `cat_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`.slice(0, 60);
      const record: VaultCategoryRecord = {
        id,
        uid,
        name: clampStr(name, 60),
        icon: 'folder',
        isSystem: true,
      };
      batch.set(doc(db, 'users', uid, 'categories', id), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return record;
    });
    await batch.commit();
    return seeded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudCategory(uid: string, name: string): Promise<VaultCategoryRecord> {
  const trimmed = clampStr(name.trim(), 60);
  const id = makeDocId('cat');
  const record: VaultCategoryRecord = {
    id,
    uid,
    name: trimmed,
    icon: 'folder',
    isSystem: false,
  };
  const path = `users/${uid}/categories/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'categories', id), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudCategory(
  uid: string,
  categoryId: string,
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listCloudVaultItems(uid: string): Promise<VaultItemRecord[]> {
  const path = `users/${uid}/vaultItems`;
  try {
    const q = query(collection(db, 'users', uid, 'vaultItems'), where('uid', '==', uid), limit(500));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as VaultItemRecord);
    return items.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudVaultItem(
  uid: string,
  payload: Omit<VaultItemRecord, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
): Promise<VaultItemRecord> {
  const id = makeDocId('item');
  const sanitized = {
    id,
    uid,
    accountName: clampStr(payload.accountName.trim(), 120),
    category: clampStr(payload.category || 'Other', 60),
    accountType: clampStr(payload.accountType || 'Login Account', 60),
    websiteUrl: clampStr(payload.websiteUrl, 500),
    favorite: Boolean(payload.favorite),
    folder: clampStr(payload.folder || 'General', 60),
    tags: clampTags(payload.tags || []),
    logoDataUrl: clampStr(payload.logoDataUrl, 120000),
    encryptedPayload: clampStr(payload.encryptedPayload, 120000),
    iv: clampStr(payload.iv, 256),
    strengthCategory: payload.strengthCategory,
    strengthScore: clampInt(payload.strengthScore, 0, 100, 0),
    passwordFingerprint: clampStr(payload.passwordFingerprint, 256),
    passwordChangedAt: Math.max(0, Math.round(payload.passwordChangedAt || Date.now())),
    lastUsedAt: Math.max(0, Math.round(payload.lastUsedAt || Date.now())),
    deletedAt: Math.max(0, Math.round(payload.deletedAt || 0)),
  };
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'vaultItems', id), {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...sanitized,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudVaultItemFull(
  uid: string,
  id: string,
  patch: Pick<
    VaultItemRecord,
    | 'accountName'
    | 'category'
    | 'accountType'
    | 'websiteUrl'
    | 'favorite'
    | 'folder'
    | 'tags'
    | 'logoDataUrl'
    | 'encryptedPayload'
    | 'iv'
    | 'strengthCategory'
    | 'strengthScore'
    | 'passwordFingerprint'
    | 'passwordChangedAt'
    | 'lastUsedAt'
  >,
): Promise<void> {
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'vaultItems', id), {
      accountName: clampStr(patch.accountName.trim(), 120),
      category: clampStr(patch.category || 'Other', 60),
      accountType: clampStr(patch.accountType || 'Login Account', 60),
      websiteUrl: clampStr(patch.websiteUrl, 500),
      favorite: Boolean(patch.favorite),
      folder: clampStr(patch.folder || 'General', 60),
      tags: clampTags(patch.tags || []),
      logoDataUrl: clampStr(patch.logoDataUrl, 120000),
      encryptedPayload: clampStr(patch.encryptedPayload, 120000),
      iv: clampStr(patch.iv, 256),
      strengthCategory: patch.strengthCategory,
      strengthScore: clampInt(patch.strengthScore, 0, 100, 0),
      passwordFingerprint: clampStr(patch.passwordFingerprint, 256),
      passwordChangedAt: Math.max(0, Math.round(patch.passwordChangedAt || Date.now())),
      lastUsedAt: Math.max(0, Math.round(patch.lastUsedAt || Date.now())),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudVaultItemFavorite(
  uid: string,
  id: string,
  favorite: boolean,
): Promise<void> {
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'vaultItems', id), {
      favorite: Boolean(favorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setCloudVaultItemDeletedAt(
  uid: string,
  id: string,
  deletedAt: number,
): Promise<void> {
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'vaultItems', id), {
      deletedAt: Math.max(0, Math.round(deletedAt)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function touchCloudVaultItemLastUsed(
  uid: string,
  id: string,
  lastUsedAt: number,
): Promise<void> {
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'vaultItems', id), {
      lastUsedAt: Math.max(0, Math.round(lastUsedAt)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudVaultItem(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/vaultItems/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vaultItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importCloudVaultItemsBulk(
  uid: string,
  records: Array<Omit<VaultItemRecord, 'id' | 'uid' | 'createdAt' | 'updatedAt'>>,
): Promise<number> {
  const path = `users/${uid}/vaultItems`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < records.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = records.slice(i, i + chunkSize);
      for (const rec of slice) {
        const id = makeDocId('item');
        batch.set(doc(db, 'users', uid, 'vaultItems', id), {
          id,
          uid,
          accountName: clampStr(rec.accountName.trim(), 120) || 'Account',
          category: clampStr(rec.category || 'Other', 60),
          accountType: clampStr(rec.accountType || 'Login Account', 60),
          websiteUrl: clampStr(rec.websiteUrl, 500),
          favorite: Boolean(rec.favorite),
          folder: clampStr(rec.folder || 'General', 60),
          tags: clampTags(rec.tags || []),
          logoDataUrl: clampStr(rec.logoDataUrl, 120000),
          encryptedPayload: clampStr(rec.encryptedPayload, 120000),
          iv: clampStr(rec.iv, 256),
          strengthCategory: rec.strengthCategory,
          strengthScore: clampInt(rec.strengthScore, 0, 100, 0),
          passwordFingerprint: clampStr(rec.passwordFingerprint, 256),
          passwordChangedAt: Math.max(0, Math.round(rec.passwordChangedAt || Date.now())),
          lastUsedAt: Math.max(0, Math.round(rec.lastUsedAt || Date.now())),
          deletedAt: Math.max(0, Math.round(rec.deletedAt || 0)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    return records.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudSecurityReport(
  uid: string,
  summary: SecurityAnalysisSummary,
): Promise<SavedSecurityReport> {
  const id = makeDocId('rep');
  const report: SavedSecurityReport = {
    id,
    uid,
    overallScore: clampInt(summary.overallScore, 0, 100, 100),
    totalCount: clampInt(summary.totalCount, 0, 100000, 0),
    weakCount: clampInt(summary.weakOrVeryWeakCount, 0, 100000, 0),
    reusedCount: clampInt(summary.reusedCount, 0, 100000, 0),
    agedCount: clampInt(summary.agedCount, 0, 100000, 0),
    createdAtMs: Date.now(),
  };
  const path = `users/${uid}/securityReports/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'securityReports', id), {
      ...report,
      createdAt: serverTimestamp(),
    });
    return report;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listCloudSecurityReports(uid: string): Promise<SavedSecurityReport[]> {
  const path = `users/${uid}/securityReports`;
  try {
    const q = query(
      collection(db, 'users', uid, 'securityReports'),
      where('uid', '==', uid),
      limit(12),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as SavedSecurityReport)
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 12);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function deleteSubcollectionInBatches(
  uid: string,
  sub: 'vaultItems' | 'categories' | 'securityReports',
): Promise<void> {
  // Loop until zero documents remain so vaults with >400 items are fully wiped.
  while (true) {
    const q = query(collection(db, 'users', uid, sub), where('uid', '==', uid), limit(400));
    const snap = await getDocs(q);
    if (snap.empty) {
      break;
    }
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    if (snap.docs.length < 400) {
      break;
    }
  }
}

export async function purgeOrphanedCloudVaultData(uid: string): Promise<void> {
  const subcollections = ['vaultItems', 'categories', 'securityReports'] as const;
  for (const sub of subcollections) {
    try {
      await deleteSubcollectionInBatches(uid, sub);
    } catch {
      // Best-effort cleanup when re-initializing an orphaned UID via Register tab.
    }
  }
  await deleteDoc(doc(db, 'users', uid, 'private', 'security')).catch(() => {});
}

export interface DeleteAccountResult {
  authDeleted: boolean;
}

export function currentUserHasPasswordProvider(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'password');
}

export function currentUserHasGoogleProvider(): boolean {
  const user = auth.currentUser;
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'google.com');
}

export async function deleteCloudAccountCompletely(
  uid: string,
  options?: { password?: string },
): Promise<DeleteAccountResult> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error('NO_ACTIVE_USER');
  }

  // Re-authenticate BEFORE deleting any Firestore data so wrong password / canceled popup
  // never leaves the account half-deleted.
  const hasPassword = currentUser.providerData.some((p) => p.providerId === 'password');
  const hasGoogle = currentUser.providerData.some((p) => p.providerId === 'google.com');

  if (hasPassword) {
    if (!options?.password) {
      throw Object.assign(new Error('PASSWORD_REQUIRED'), { code: 'app/password-required' });
    }
    if (!currentUser.email) {
      throw Object.assign(new Error('MISSING_EMAIL'), { code: 'app/missing-email' });
    }
    const cred = EmailAuthProvider.credential(currentUser.email, options.password);
    await reauthenticateWithCredential(currentUser, cred);
  } else if (hasGoogle) {
    await reauthenticateWithPopup(currentUser, googleProvider);
  }

  const path = `users/${uid}`;
  try {
    // Permanently block this email hash BEFORE wiping account data or Auth user so
    // it can never re-register or reset its password from any device.
    await markEmailDeletedInRegistry(currentUser.email);

    const subcollections = ['vaultItems', 'categories', 'securityReports'] as const;
    for (const sub of subcollections) {
      await deleteSubcollectionInBatches(uid, sub);
    }
    await deleteDoc(doc(db, 'users', uid, 'private', 'security'));
    await deleteDoc(doc(db, 'users', uid));
    // Must remove emailRegistry BEFORE deleteUser() while request.auth.token.email is still valid.
    await deleteEmailRegistryEntry(currentUser.email);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await purgeLocalAccountArtifacts(uid);

  let authDeleted = false;
  try {
    await deleteUser(currentUser);
    authDeleted = true;
  } catch (err) {
    console.error('Auth deleteUser warning:', err);
  }

  return { authDeleted };
}

