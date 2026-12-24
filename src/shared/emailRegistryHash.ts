import { sha256 } from '@noble/hashes/sha2.js';

export const EMAIL_REGISTRY_PREFIX = 'pp_email_v1:';

const EMAIL_HASH_REGEX = /^[a-f0-9]{64}$/;

/**
 * Zero-PII SHA-256 digests (`pp_email_v1:` + normalized email) for accounts permanently
 * deleted before the Firestore `deletedEmails` blocklist existed.
 */
export const LEGACY_DELETED_EMAIL_HASHES: ReadonlySet<string> = new Set([
  'd5f5cf463900c457bc5ef42bd978b62dc2c7a88f142c2dcb93002d563b0b76cd',
]);

export function normalizeRegistryEmail(email: string): string {
  return String(email ?? '').trim().toLowerCase();
}

export function isValidEmailRegistryId(id: string): boolean {
  return typeof id === 'string' && EMAIL_HASH_REGEX.test(id);
}

export function isLegacyDeletedEmailHash(hashId: string): boolean {
  return isValidEmailRegistryId(hashId) && LEGACY_DELETED_EMAIL_HASHES.has(hashId);
}

export function computeEmailRegistryId(email: string): string {
  const normalized = normalizeRegistryEmail(email);
  if (!normalized || !normalized.includes('@')) {
    return '';
  }
  const encoder = new TextEncoder();
  const digest = sha256(encoder.encode(`${EMAIL_REGISTRY_PREFIX}${normalized}`));
  let hex = '';
  for (let i = 0; i < digest.length; i += 1) {
    hex += digest[i].toString(16).padStart(2, '0');
  }
  return hex;
}

