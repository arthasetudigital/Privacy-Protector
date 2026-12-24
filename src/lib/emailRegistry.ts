import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  computeEmailRegistryId,
  isLegacyDeletedEmailHash,
  isValidEmailRegistryId,
  normalizeRegistryEmail,
} from '../shared/emailRegistryHash';
import { auth, db } from './firebase';

const EMAIL_REGISTRY_COLLECTION = 'emailRegistry';
const DELETED_EMAILS_COLLECTION = 'deletedEmails';

/**
 * Checks whether an email address exists in the privacy-preserving hash registry.
 * Returns true if registered, false if definitively absent, or null if the check could not complete.
 */
export async function checkEmailRegisteredInRegistry(email: string): Promise<boolean | null> {
  const hashId = computeEmailRegistryId(email);
  if (!isValidEmailRegistryId(hashId) || isLegacyDeletedEmailHash(hashId)) {
    return false;
  }
  try {
    const snap = await getDoc(doc(db, EMAIL_REGISTRY_COLLECTION, hashId));
    return snap.exists() && snap.data()?.registered === true;
  } catch {
    return null;
  }
}

/**
 * Checks whether an email address belongs to a permanently deleted account.
 * Returns true if blocked, false if definitively not blocked, or null if the check failed.
 */
export async function checkEmailDeletedInRegistry(email: string): Promise<boolean | null> {
  const hashId = computeEmailRegistryId(email);
  if (!isValidEmailRegistryId(hashId)) {
    return false;
  }
  if (isLegacyDeletedEmailHash(hashId)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, DELETED_EMAILS_COLLECTION, hashId));
    return snap.exists() && snap.data()?.deleted === true;
  } catch {
    return null;
  }
}

/**
 * Permanently records the currently signed-in user's email hash in `deletedEmails`.
 * Must execute before deleteUser() while request.auth.token.email is still valid.
 */
export async function markEmailDeletedInRegistry(email: string | null | undefined): Promise<void> {
  const currentUser = auth.currentUser;
  const normalized = normalizeRegistryEmail(email || currentUser?.email || '');
  const authEmail = normalizeRegistryEmail(currentUser?.email || '');
  if (!currentUser || !normalized || normalized !== authEmail) {
    throw new Error('AUTH_EMAIL_MISMATCH');
  }

  const hashId = computeEmailRegistryId(normalized);
  if (!isValidEmailRegistryId(hashId)) {
    throw new Error('INVALID_EMAIL_HASH');
  }

  const ref = doc(db, DELETED_EMAILS_COLLECTION, hashId);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    return;
  }
  await setDoc(ref, {
    deleted: true,
    deletedAt: serverTimestamp(),
  });
}

/**
 * Idempotently registers the currently signed-in user's email hash in `emailRegistry`.
 * Safe to invoke on manual sign-up and active legacy account sign-in backfill.
 */
export async function ensureEmailRegistryEntry(email: string | null | undefined): Promise<void> {
  const currentUser = auth.currentUser;
  const normalized = normalizeRegistryEmail(email || currentUser?.email || '');
  const authEmail = normalizeRegistryEmail(currentUser?.email || '');
  if (!currentUser || !normalized || normalized !== authEmail) {
    return;
  }

  const hashId = computeEmailRegistryId(normalized);
  if (!isValidEmailRegistryId(hashId) || isLegacyDeletedEmailHash(hashId)) {
    return;
  }

  try {
    const deletedSnap = await getDoc(doc(db, DELETED_EMAILS_COLLECTION, hashId));
    if (deletedSnap.exists()) {
      return;
    }
    const ref = doc(db, EMAIL_REGISTRY_COLLECTION, hashId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return;
    }
    await setDoc(ref, {
      registered: true,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking best-effort backfill.
  }
}

/**
 * Removes the currently signed-in user's email hash from `emailRegistry` on account deletion.
 * Returns true if the document is confirmed absent or deleted, false if deletion failed.
 */
export async function deleteEmailRegistryEntry(email: string | null | undefined): Promise<boolean> {
  const currentUser = auth.currentUser;
  const normalized = normalizeRegistryEmail(email || currentUser?.email || '');
  const authEmail = normalizeRegistryEmail(currentUser?.email || '');
  if (!currentUser || !normalized || normalized !== authEmail) {
    return false;
  }

  const hashId = computeEmailRegistryId(normalized);
  if (!isValidEmailRegistryId(hashId)) {
    return false;
  }

  try {
    await deleteDoc(doc(db, EMAIL_REGISTRY_COLLECTION, hashId));
    return true;
  } catch (err) {
    console.warn('Failed to delete emailRegistry entry:', err);
    return false;
  }
}

/**
 * Self-heals a legacy deleted account whose Firestore profile is gone while a stale
 * `emailRegistry` entry still exists: moves the hash permanently into `deletedEmails`
 * and removes the stale `emailRegistry` marker while the Auth email token is still valid.
 */
export async function finalizeOrphanedDeletedEmail(
  email: string | null | undefined,
): Promise<boolean> {
  let blocked = false;
  try {
    await markEmailDeletedInRegistry(email);
    blocked = true;
  } catch (err) {
    console.warn('Failed to mark orphaned email as deleted:', err);
  }
  await deleteEmailRegistryEntry(email);
  return blocked;
}
