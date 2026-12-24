import {
  createRecoveryKeyBundle,
  DEFAULT_ARGON2_PARAMS,
  generateMasterDek,
  normalizeIdentityText,
  normalizePhoneDigits,
  unwrapDekWithIdentityQuestions,
  unwrapDekWithPassword,
  wrapDekWithIdentityQuestions,
  wrapDekWithPassword,
  wrapDekWithPinAndDeviceSecret,
  type IdentityRecoveryInput,
  type IdentityRecoveryWrappedBundle,
} from '../shared/crypto';
import {
  clearLocalPinWrap,
  getOrCreateDeviceIdentity,
  saveLocalPinWrap,
} from './localSecureStorage';
import {
  dbDelete,
  dbDeleteAllByUid,
  dbGet,
  dbGetAll,
  dbGetAllByUid,
  dbPut,
  dbPutMany,
  requestPersistentStorage,
} from './vaultDb';
import type {
  SecurityAnalysisSummary,
  UserProfile,
  UserSecurity,
  VaultCategoryRecord,
  VaultItemRecord,
} from '../shared/types';
import { VAULT_CATEGORIES } from '../shared/types';

export interface LocalAccountRecord {
  uid: string;
  email: string;
  phone: string;
  phoneNormalized: string;
  fullName: string;
  birthDate: string;
  photoDataUrl: string;
  securityQuestions: [string, string, string];
  identityRecoveryBundle: IdentityRecoveryWrappedBundle;
  createdAt: number;
}

export interface LocalAuthSession {
  uid: string;
  email: string;
  displayName: string;
  rememberDevice: boolean;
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

const LEGACY_ACCOUNTS_KEY = 'pp_local_accounts_v2';
const SESSION_KEY = 'pp_local_session_v2';
const MIGRATION_META_KEY = 'migrated_from_localstorage_v2';

function makeDocId(prefix: string): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

function safeReadJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getActiveLocalSession(): LocalAuthSession | null {
  try {
    const fromSession = safeReadJson<LocalAuthSession | null>(sessionStorage, SESSION_KEY, null);
    if (fromSession) return fromSession;
    return safeReadJson<LocalAuthSession | null>(localStorage, SESSION_KEY, null);
  } catch {
    return null;
  }
}

export function saveLocalSession(session: LocalAuthSession): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (session.rememberDevice) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors for ephemeral session
  }
}

export function clearLocalSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

let migrationPromise: Promise<void> | null = null;

/**
 * Automatically migrates any existing accounts & vault data from legacy localStorage keys
 * into high-capacity IndexedDB once per browser profile.
 */
export function ensureLegacyMigration(): Promise<void> {
  if (migrationPromise) return migrationPromise;
  migrationPromise = (async () => {
    try {
      const done = await dbGet<{ key: string; value: boolean }>('meta', MIGRATION_META_KEY);
      if (done?.value) return;

      const legacyAccounts = safeReadJson<LocalAccountRecord[]>(localStorage, LEGACY_ACCOUNTS_KEY, []);
      if (legacyAccounts.length > 0) {
        await dbPutMany('accounts', legacyAccounts as unknown as Array<Record<string, unknown>>);
        for (const acc of legacyAccounts) {
          const prefix = `pp_v2_${acc.uid}_`;
          const prof = safeReadJson<UserProfile | null>(localStorage, `${prefix}profile`, null);
          if (prof) await dbPut('profiles', prof as unknown as Record<string, unknown>);
          const sec = safeReadJson<UserSecurity | null>(localStorage, `${prefix}security`, null);
          if (sec) await dbPut('security', sec as unknown as Record<string, unknown>);
          const cats = safeReadJson<VaultCategoryRecord[]>(localStorage, `${prefix}categories`, []);
          if (cats.length > 0) {
            await dbPutMany('categories', cats as unknown as Array<Record<string, unknown>>);
          }
          const items = safeReadJson<VaultItemRecord[]>(localStorage, `${prefix}vaultItems`, []);
          if (items.length > 0) {
            await dbPutMany('vaultItems', items as unknown as Array<Record<string, unknown>>);
          }
          const reps = safeReadJson<SavedSecurityReport[]>(localStorage, `${prefix}securityReports`, []);
          if (reps.length > 0) {
            await dbPutMany('securityReports', reps as unknown as Array<Record<string, unknown>>);
          }
          // Clean up large legacy payloads from localStorage to free its 5 MB quota
          localStorage.removeItem(`${prefix}profile`);
          localStorage.removeItem(`${prefix}security`);
          localStorage.removeItem(`${prefix}categories`);
          localStorage.removeItem(`${prefix}vaultItems`);
          localStorage.removeItem(`${prefix}securityReports`);
          localStorage.removeItem(`${prefix}secureNotes`);
          localStorage.removeItem(`${prefix}passwordHistory`);
          localStorage.removeItem(`${prefix}devices`);
          localStorage.removeItem(`${prefix}activityLogs`);
          localStorage.removeItem(`${prefix}backups`);
          localStorage.removeItem(`${prefix}emergencyContacts`);
        }
        localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
      }

      await dbPut('meta', { key: MIGRATION_META_KEY, value: true, migratedAt: Date.now() });
      void requestPersistentStorage();
    } catch {
      // Allow retry if needed; do not crash boot
    }
  })();
  return migrationPromise;
}

export async function listLocalAccounts(): Promise<LocalAccountRecord[]> {
  await ensureLegacyMigration();
  return dbGetAll<LocalAccountRecord>('accounts');
}

export async function getLocalAccountByUid(uid: string): Promise<LocalAccountRecord | null> {
  await ensureLegacyMigration();
  return dbGet<LocalAccountRecord>('accounts', uid);
}

export async function findLocalAccountsByIdentifier(
  identifier: string,
): Promise<LocalAccountRecord[]> {
  const accounts = await listLocalAccounts();
  const trimmed = identifier.trim();
  const lower = trimmed.toLowerCase();
  const phoneNorm = normalizePhoneDigits(trimmed);

  return accounts.filter(
    (acc) =>
      acc.email.toLowerCase() === lower ||
      (phoneNorm.length >= 8 && acc.phoneNormalized === phoneNorm) ||
      normalizeIdentityText(acc.fullName) === normalizeIdentityText(trimmed),
  );
}

export async function registerLocalAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  photoDataUrl: string;
  password: string;
  pin: string;
  questions: [string, string, string];
  answers: [string, string, string];
  language: 'en' | 'id';
  theme: 'light' | 'dark';
}): Promise<{
  session: LocalAuthSession;
  profile: UserProfile;
  security: UserSecurity;
  dek: Uint8Array<ArrayBuffer>;
  recoveryKey: string;
}> {
  const accounts = await listLocalAccounts();
  const emailLower = input.email.trim().toLowerCase();
  const phoneNorm = normalizePhoneDigits(input.phone);

  if (accounts.some((a) => a.email.toLowerCase() === emailLower)) {
    throw new Error('EMAIL_EXISTS');
  }
  if (phoneNorm && accounts.some((a) => a.phoneNormalized === phoneNorm)) {
    throw new Error('PHONE_EXISTS');
  }

  const uid = makeDocId('usr');
  const dek = generateMasterDek();
  const wrapped = await wrapDekWithPassword(dek, input.password, DEFAULT_ARGON2_PARAMS);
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
    uid,
    deviceId: device.deviceId,
    deviceSecret: device.deviceSecret,
    pinSalt: pinWrap.pinSalt,
    ciphertext: pinWrap.ciphertext,
    iv: pinWrap.iv,
    updatedAt: Date.now(),
  });

  const account: LocalAccountRecord = {
    uid,
    email: emailLower,
    phone: input.phone.trim(),
    phoneNormalized: phoneNorm,
    fullName: input.fullName.trim(),
    birthDate: input.birthDate.trim(),
    photoDataUrl: input.photoDataUrl,
    securityQuestions: [
      input.questions[0].trim(),
      input.questions[1].trim(),
      input.questions[2].trim(),
    ],
    identityRecoveryBundle: identityBundle,
    createdAt: Date.now(),
  };

  const profile: UserProfile = {
    uid,
    fullName: account.fullName,
    email: account.email,
    phone: account.phone,
    birthDate: account.birthDate,
    photoDataUrl: account.photoDataUrl,
    language: input.language,
    theme: input.theme,
    autoLockMinutes: 15,
    clipboardClearSeconds: 30,
    notifyNewLogin: false,
    notifySecurityAlerts: false,
    notifyBackupReminder: false,
  };

  const security: UserSecurity = {
    uid,
    kdfAlgorithm: 'argon2id',
    kdfSalt: wrapped.kdfSalt,
    kdfMemory: wrapped.kdfMemory,
    kdfIterations: wrapped.kdfIterations,
    kdfParallelism: wrapped.kdfParallelism,
    wrappedDekCiphertext: wrapped.wrappedDekCiphertext,
    wrappedDekIv: wrapped.wrappedDekIv,
    recoveryWrappedDekCiphertext: recovery.recoveryWrappedDekCiphertext,
    recoveryWrappedDekIv: recovery.recoveryWrappedDekIv,
    recoveryKeyHint: recovery.recoveryKeyHint,
    recoveryKeyHash: recovery.recoveryKeyHash,
    pinEnabled: true,
    pinSalt: pinWrap.pinSalt,
    pinFailedAttempts: 0,
    pinLockedUntil: 0,
  };

  await dbPut('accounts', account as unknown as Record<string, unknown>);
  await dbPut('profiles', profile as unknown as Record<string, unknown>);
  await dbPut('security', security as unknown as Record<string, unknown>);
  void requestPersistentStorage();

  const session: LocalAuthSession = {
    uid,
    email: account.email,
    displayName: account.fullName,
    rememberDevice: true,
  };
  saveLocalSession(session);

  return { session, profile, security, dek, recoveryKey: recovery.recoveryKey };
}

export async function loginLocalAccount(
  identifier: string,
  password: string,
  rememberDevice: boolean,
): Promise<{
  session: LocalAuthSession;
  profile: UserProfile;
  security: UserSecurity;
  dek: Uint8Array<ArrayBuffer>;
}> {
  const matches = await findLocalAccountsByIdentifier(identifier);
  if (matches.length === 0) {
    throw new Error('ACCOUNT_NOT_FOUND');
  }

  // Try matching accounts in case duplicate display names exist
  let lastError: 'ACCOUNT_CORRUPTED' | 'INVALID_PASSWORD' = 'INVALID_PASSWORD';
  for (const account of matches) {
    const security = await dbGet<UserSecurity>('security', account.uid);
    const profile = await dbGet<UserProfile>('profiles', account.uid);
    if (!security || !profile) {
      lastError = 'ACCOUNT_CORRUPTED';
      continue;
    }
    try {
      const dek = await unwrapDekWithPassword(password, {
        kdfAlgorithm: security.kdfAlgorithm,
        kdfSalt: security.kdfSalt,
        kdfMemory: security.kdfMemory,
        kdfIterations: security.kdfIterations,
        kdfParallelism: security.kdfParallelism,
        wrappedDekCiphertext: security.wrappedDekCiphertext,
        wrappedDekIv: security.wrappedDekIv,
      });
      const session: LocalAuthSession = {
        uid: account.uid,
        email: account.email,
        displayName: profile.fullName,
        rememberDevice,
      };
      saveLocalSession(session);
      return { session, profile, security, dek };
    } catch {
      lastError = 'INVALID_PASSWORD';
    }
  }
  throw new Error(lastError);
}

export async function verifyIdentityForPasswordReset(
  uid: string,
  identity: IdentityRecoveryInput,
): Promise<Uint8Array<ArrayBuffer>> {
  const account = await getLocalAccountByUid(uid);
  if (!account) throw new Error('ACCOUNT_NOT_FOUND');
  return unwrapDekWithIdentityQuestions(identity, account.identityRecoveryBundle);
}

export async function completePasswordReset(
  uid: string,
  dek: Uint8Array<ArrayBuffer>,
  newPassword: string,
): Promise<{ session: LocalAuthSession; profile: UserProfile; security: UserSecurity }> {
  const account = await getLocalAccountByUid(uid);
  if (!account) throw new Error('ACCOUNT_NOT_FOUND');
  const security = await dbGet<UserSecurity>('security', uid);
  const profile = await dbGet<UserProfile>('profiles', uid);
  if (!security || !profile) throw new Error('ACCOUNT_CORRUPTED');

  const wrapped = await wrapDekWithPassword(dek, newPassword, DEFAULT_ARGON2_PARAMS);
  const updatedSecurity: UserSecurity = {
    ...security,
    kdfSalt: wrapped.kdfSalt,
    kdfMemory: wrapped.kdfMemory,
    kdfIterations: wrapped.kdfIterations,
    kdfParallelism: wrapped.kdfParallelism,
    wrappedDekCiphertext: wrapped.wrappedDekCiphertext,
    wrappedDekIv: wrapped.wrappedDekIv,
    pinFailedAttempts: 0,
    pinLockedUntil: 0,
  };
  await dbPut('security', updatedSecurity as unknown as Record<string, unknown>);

  const session: LocalAuthSession = {
    uid: account.uid,
    email: account.email,
    displayName: profile.fullName,
    rememberDevice: true,
  };
  saveLocalSession(session);

  return { session, profile, security: updatedSecurity };
}

export async function loadLocalProfileAndSecurity(uid: string): Promise<{
  profile: UserProfile | null;
  security: UserSecurity | null;
  account: LocalAccountRecord | null;
}> {
  await ensureLegacyMigration();
  const [profile, security, account] = await Promise.all([
    dbGet<UserProfile>('profiles', uid),
    dbGet<UserSecurity>('security', uid),
    dbGet<LocalAccountRecord>('accounts', uid),
  ]);
  return { profile, security, account };
}

export async function updateLocalProfile(
  uid: string,
  patch: Omit<UserProfile, 'uid'>,
): Promise<UserProfile> {
  const account = await getLocalAccountByUid(uid);
  const updated: UserProfile = {
    uid,
    ...patch,
    birthDate: patch.birthDate ?? account?.birthDate ?? '',
  };
  await dbPut('profiles', updated as unknown as Record<string, unknown>);

  if (account) {
    const nextAccount: LocalAccountRecord = {
      ...account,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      phoneNormalized: normalizePhoneDigits(updated.phone),
      birthDate: updated.birthDate ?? account.birthDate,
      photoDataUrl: updated.photoDataUrl,
    };
    await dbPut('accounts', nextAccount as unknown as Record<string, unknown>);
  }

  const activeSession = getActiveLocalSession();
  if (activeSession && activeSession.uid === uid) {
    saveLocalSession({
      ...activeSession,
      displayName: updated.fullName,
    });
  }
  return updated;
}

export async function updateIdentityRecoverySettings(
  uid: string,
  dek: Uint8Array<ArrayBuffer>,
  input: {
    fullName: string;
    birthDate: string;
    phone: string;
    questions: [string, string, string];
    answers: [string, string, string];
  },
): Promise<{ account: LocalAccountRecord; profile: UserProfile }> {
  const account = await getLocalAccountByUid(uid);
  const profile = await dbGet<UserProfile>('profiles', uid);
  if (!account || !profile) throw new Error('ACCOUNT_NOT_FOUND');

  const identityBundle = await wrapDekWithIdentityQuestions(dek, {
    fullName: input.fullName,
    birthDate: input.birthDate,
    phone: input.phone,
    answers: input.answers,
  });

  const nextAccount: LocalAccountRecord = {
    ...account,
    fullName: input.fullName.trim(),
    birthDate: input.birthDate.trim(),
    phone: input.phone.trim(),
    phoneNormalized: normalizePhoneDigits(input.phone),
    securityQuestions: [
      input.questions[0].trim(),
      input.questions[1].trim(),
      input.questions[2].trim(),
    ],
    identityRecoveryBundle: identityBundle,
  };

  const nextProfile: UserProfile = {
    ...profile,
    fullName: nextAccount.fullName,
    birthDate: nextAccount.birthDate,
    phone: nextAccount.phone,
  };

  await dbPut('accounts', nextAccount as unknown as Record<string, unknown>);
  await dbPut('profiles', nextProfile as unknown as Record<string, unknown>);

  const activeSession = getActiveLocalSession();
  if (activeSession && activeSession.uid === uid) {
    saveLocalSession({
      ...activeSession,
      displayName: nextProfile.fullName,
    });
  }

  return { account: nextAccount, profile: nextProfile };
}

export async function regenerateAccountRecoveryKey(
  uid: string,
  dek: Uint8Array<ArrayBuffer>,
): Promise<{ recoveryKey: string; security: UserSecurity }> {
  const existing = await dbGet<UserSecurity>('security', uid);
  if (!existing) throw new Error('ACCOUNT_CORRUPTED');
  const recovery = await createRecoveryKeyBundle(dek, DEFAULT_ARGON2_PARAMS);
  const updated: UserSecurity = {
    ...existing,
    recoveryWrappedDekCiphertext: recovery.recoveryWrappedDekCiphertext,
    recoveryWrappedDekIv: recovery.recoveryWrappedDekIv,
    recoveryKeyHint: recovery.recoveryKeyHint,
    recoveryKeyHash: recovery.recoveryKeyHash,
  };
  await dbPut('security', updated as unknown as Record<string, unknown>);
  return { recoveryKey: recovery.recoveryKey, security: updated };
}

export async function updateLocalSecurityPatch(
  uid: string,
  patch: Partial<UserSecurity>,
): Promise<UserSecurity | null> {
  const existing = await dbGet<UserSecurity>('security', uid);
  if (!existing) return null;
  const next = { ...existing, ...patch };
  await dbPut('security', next as unknown as Record<string, unknown>);
  return next;
}

export async function listAndSeedLocalCategories(uid: string): Promise<VaultCategoryRecord[]> {
  await ensureLegacyMigration();
  const existing = await dbGetAllByUid<VaultCategoryRecord>('categories', uid);
  if (existing.length > 0) return existing;

  const seeded: VaultCategoryRecord[] = VAULT_CATEGORIES.map((name) => ({
    id: `cat_${uid}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    uid,
    name,
    icon: 'folder',
    isSystem: true,
  }));
  await dbPutMany('categories', seeded as unknown as Array<Record<string, unknown>>);
  return seeded;
}

export async function createLocalCategory(
  uid: string,
  name: string,
): Promise<VaultCategoryRecord> {
  const trimmed = name.trim().slice(0, 60);
  const list = await listAndSeedLocalCategories(uid);
  const existing = list.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) return existing;
  const record: VaultCategoryRecord = {
    id: makeDocId('cat'),
    uid,
    name: trimmed,
    icon: 'folder',
    isSystem: false,
  };
  await dbPut('categories', record as unknown as Record<string, unknown>);
  return record;
}

export async function deleteLocalCategory(
  uid: string,
  categoryId: string,
): Promise<VaultCategoryRecord[]> {
  await dbDelete('categories', categoryId);
  return dbGetAllByUid<VaultCategoryRecord>('categories', uid);
}

export async function listLocalVaultItems(uid: string): Promise<VaultItemRecord[]> {
  await ensureLegacyMigration();
  const items = await dbGetAllByUid<VaultItemRecord>('vaultItems', uid);
  const toMs = (value: unknown): number => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
      return (value as { toMillis: () => number }).toMillis();
    }
    return 0;
  };
  return items.sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

export async function createLocalVaultItem(
  uid: string,
  payload: Omit<VaultItemRecord, 'id' | 'uid' | 'createdAt' | 'updatedAt'>,
): Promise<VaultItemRecord> {
  const now = Date.now();
  const rec: VaultItemRecord = {
    id: makeDocId('item'),
    uid,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  await dbPut('vaultItems', rec as unknown as Record<string, unknown>);
  return rec;
}

export async function updateLocalVaultItem(
  uid: string,
  id: string,
  patch: Partial<Omit<VaultItemRecord, 'id' | 'uid'>>,
): Promise<void> {
  const existing = await dbGet<VaultItemRecord>('vaultItems', id);
  if (!existing || existing.uid !== uid) return;
  const updated: VaultItemRecord = {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  };
  await dbPut('vaultItems', updated as unknown as Record<string, unknown>);
}

export async function deleteLocalVaultItem(uid: string, id: string): Promise<void> {
  const existing = await dbGet<VaultItemRecord>('vaultItems', id);
  if (!existing || existing.uid !== uid) return;
  await dbDelete('vaultItems', id);
}

export async function saveLocalSecurityReport(
  uid: string,
  summary: SecurityAnalysisSummary,
): Promise<SavedSecurityReport> {
  const report: SavedSecurityReport = {
    id: makeDocId('rep'),
    uid,
    overallScore: summary.overallScore,
    totalCount: summary.totalCount,
    weakCount: summary.weakOrVeryWeakCount,
    reusedCount: summary.reusedCount,
    agedCount: summary.agedCount,
    createdAtMs: Date.now(),
  };
  await dbPut('securityReports', report as unknown as Record<string, unknown>);
  return report;
}

export async function listLocalSecurityReports(uid: string): Promise<SavedSecurityReport[]> {
  await ensureLegacyMigration();
  const list = await dbGetAllByUid<SavedSecurityReport>('securityReports', uid);
  return list.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 12);
}

export async function importVaultItemsBulk(
  uid: string,
  records: Array<Omit<VaultItemRecord, 'id' | 'uid'>>,
): Promise<number> {
  const mapped: VaultItemRecord[] = records.map((rec) => ({
    ...rec,
    id: makeDocId('item'),
    uid,
    createdAt: rec.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  }));
  await dbPutMany('vaultItems', mapped as unknown as Array<Record<string, unknown>>);
  return mapped.length;
}

export async function deleteLocalAccountCompletely(uid: string): Promise<void> {
  await Promise.all([
    dbDelete('accounts', uid),
    dbDelete('profiles', uid),
    dbDelete('security', uid),
    dbDeleteAllByUid('categories', uid),
    dbDeleteAllByUid('vaultItems', uid),
    dbDeleteAllByUid('securityReports', uid),
    clearLocalPinWrap(uid),
  ]);
  const activeSession = getActiveLocalSession();
  if (activeSession && activeSession.uid === uid) {
    clearLocalSession();
  }
}
