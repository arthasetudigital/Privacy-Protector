import { argon2idAsync } from '@noble/hashes/argon2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { hmac } from '@noble/hashes/hmac.js';

export interface Argon2Params {
  memory: number;
  iterations: number;
  parallelism: number;
}

export const DEFAULT_ARGON2_PARAMS: Argon2Params = {
  memory: 32768, // 32 MiB
  iterations: 3,
  parallelism: 1,
};

export interface WrappedKeyBundle {
  kdfAlgorithm: 'argon2id';
  kdfSalt: string;
  kdfMemory: number;
  kdfIterations: number;
  kdfParallelism: number;
  wrappedDekCiphertext: string;
  wrappedDekIv: string;
}

export interface RecoveryKeyBundle {
  recoveryKey: string;
  recoveryKeyHint: string;
  recoveryKeyHash: string;
  recoveryWrappedDekCiphertext: string;
  recoveryWrappedDekIv: string;
}

export interface EncryptedBlob {
  ciphertext: string;
  iv: string;
}

export interface EncryptedBackupEnvelope {
  format: 'privacy-protector-backup-v1';
  exportedAt: string;
  kdfAlgorithm: 'argon2id';
  kdfSalt: string;
  kdfMemory: number;
  kdfIterations: number;
  kdfParallelism: number;
  iv: string;
  ciphertext: string;
  checksum: string;
  itemCount: number;
  noteCount: number;
}

function getSubtle(): SubtleCrypto {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }
  return globalThis.crypto.subtle;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    const copy = new Uint8Array(new ArrayBuffer(buf.length));
    copy.set(buf);
    return copy;
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveKeyArgon2id(
  secret: string,
  salt: Uint8Array,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS,
): Promise<Uint8Array<ArrayBuffer>> {
  const derived = await argon2idAsync(
    new TextEncoder().encode(secret),
    salt,
    {
      m: params.memory,
      t: params.iterations,
      p: params.parallelism,
      dkLen: 32,
      asyncTick: 8,
    },
  );
  const copy = new Uint8Array(new ArrayBuffer(32));
  copy.set(derived);
  return copy;
}

async function importAesGcmKey(rawKey: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return getSubtle().importKey('raw', rawKey, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export function generateMasterDek(): Uint8Array<ArrayBuffer> {
  return randomBytes(32);
}

export async function aesGcmEncryptBytes(
  keyBytes: Uint8Array<ArrayBuffer>,
  plaintext: Uint8Array<ArrayBuffer>,
): Promise<EncryptedBlob> {
  const iv = randomBytes(12);
  const key = await importAesGcmKey(keyBytes);
  const encrypted = await getSubtle().encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
  };
}

export async function aesGcmDecryptBytes(
  keyBytes: Uint8Array<ArrayBuffer>,
  ciphertextB64: string,
  ivB64: string,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await importAesGcmKey(keyBytes);
  const decrypted = await getSubtle().decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(ivB64) },
    key,
    base64ToBytes(ciphertextB64),
  );
  const copy = new Uint8Array(new ArrayBuffer(decrypted.byteLength));
  copy.set(new Uint8Array(decrypted));
  return copy;
}

export async function encryptJsonWithDek<T>(
  dek: Uint8Array<ArrayBuffer>,
  payload: T,
): Promise<EncryptedBlob> {
  const json = JSON.stringify(payload);
  const encoded = new TextEncoder().encode(json);
  const buf = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  buf.set(encoded);
  return aesGcmEncryptBytes(dek, buf);
}

export async function decryptJsonWithDek<T>(
  dek: Uint8Array<ArrayBuffer>,
  ciphertextB64: string,
  ivB64: string,
): Promise<T> {
  const bytes = await aesGcmDecryptBytes(dek, ciphertextB64, ivB64);
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as T;
}

export async function encryptStringWithDek(
  dek: Uint8Array<ArrayBuffer>,
  value: string,
): Promise<EncryptedBlob> {
  const encoded = new TextEncoder().encode(value);
  const buf = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  buf.set(encoded);
  return aesGcmEncryptBytes(dek, buf);
}

export async function decryptStringWithDek(
  dek: Uint8Array<ArrayBuffer>,
  ciphertextB64: string,
  ivB64: string,
): Promise<string> {
  const bytes = await aesGcmDecryptBytes(dek, ciphertextB64, ivB64);
  return new TextDecoder().decode(bytes);
}

export async function wrapDekWithPassword(
  dek: Uint8Array<ArrayBuffer>,
  masterPassword: string,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS,
): Promise<WrappedKeyBundle> {
  const salt = randomBytes(16);
  const kek = await deriveKeyArgon2id(masterPassword, salt, params);
  const wrapped = await aesGcmEncryptBytes(kek, dek);
  return {
    kdfAlgorithm: 'argon2id',
    kdfSalt: bytesToBase64(salt),
    kdfMemory: params.memory,
    kdfIterations: params.iterations,
    kdfParallelism: params.parallelism,
    wrappedDekCiphertext: wrapped.ciphertext,
    wrappedDekIv: wrapped.iv,
  };
}

export async function unwrapDekWithPassword(
  masterPassword: string,
  bundle: WrappedKeyBundle,
): Promise<Uint8Array<ArrayBuffer>> {
  const salt = base64ToBytes(bundle.kdfSalt);
  const kek = await deriveKeyArgon2id(masterPassword, salt, {
    memory: bundle.kdfMemory,
    iterations: bundle.kdfIterations,
    parallelism: bundle.kdfParallelism,
  });
  return aesGcmDecryptBytes(kek, bundle.wrappedDekCiphertext, bundle.wrappedDekIv);
}

export function formatRecoveryKey(raw: Uint8Array): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let chars = '';
  for (let i = 0; i < 32; i += 1) {
    chars += alphabet[raw[i % raw.length] % alphabet.length];
  }
  const groups = chars.match(/.{1,4}/g) ?? [];
  return `PP-${groups.join('-')}`;
}

export async function createRecoveryKeyBundle(
  dek: Uint8Array<ArrayBuffer>,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS,
): Promise<RecoveryKeyBundle> {
  const raw = randomBytes(32);
  const recoveryKey = formatRecoveryKey(raw);
  const salt = new TextEncoder().encode('privacy-protector-recovery-v1');
  const recoveryKek = await deriveKeyArgon2id(recoveryKey, salt, params);
  const wrapped = await aesGcmEncryptBytes(recoveryKek, dek);
  const hashBytes = sha256(new TextEncoder().encode(recoveryKey));
  return {
    recoveryKey,
    recoveryKeyHint: `${recoveryKey.slice(0, 7)}••••${recoveryKey.slice(-4)}`,
    recoveryKeyHash: bytesToHex(hashBytes),
    recoveryWrappedDekCiphertext: wrapped.ciphertext,
    recoveryWrappedDekIv: wrapped.iv,
  };
}

export async function unwrapDekWithRecoveryKey(
  recoveryKey: string,
  wrappedCiphertext: string,
  wrappedIv: string,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS,
): Promise<Uint8Array<ArrayBuffer>> {
  const normalized = recoveryKey.trim().toUpperCase();
  const salt = new TextEncoder().encode('privacy-protector-recovery-v1');
  const recoveryKek = await deriveKeyArgon2id(normalized, salt, params);
  return aesGcmDecryptBytes(recoveryKek, wrappedCiphertext, wrappedIv);
}

/**
 * Computes a keyed reuse fingerprint using the user's DEK so duplicate password
 * detection works locally and stores no unsalted password digest on the server.
 */
export function computePasswordFingerprint(
  dek: Uint8Array<ArrayBuffer>,
  password: string,
): string {
  if (!password) return '';
  const mac = hmac(sha256, dek, new TextEncoder().encode(password));
  return bytesToHex(mac).slice(0, 32);
}

export interface PinLockState {
  failedAttempts: number;
  lockedUntil: number;
  wipedLocalWrap: boolean;
}

export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 15 * 60 * 1000;

export function evaluatePinAttempt(
  state: { failedAttempts: number; lockedUntil: number },
  succeeded: boolean,
  nowMs: number = Date.now(),
): PinLockState {
  if (state.lockedUntil > nowMs) {
    return {
      failedAttempts: state.failedAttempts,
      lockedUntil: state.lockedUntil,
      wipedLocalWrap: state.failedAttempts >= MAX_PIN_ATTEMPTS,
    };
  }
  if (succeeded) {
    return {
      failedAttempts: 0,
      lockedUntil: 0,
      wipedLocalWrap: false,
    };
  }
  const nextAttempts = state.failedAttempts + 1;
  const wiped = nextAttempts >= MAX_PIN_ATTEMPTS;
  return {
    failedAttempts: nextAttempts,
    lockedUntil: wiped ? nowMs + PIN_LOCKOUT_MS : 0,
    wipedLocalWrap: wiped,
  };
}

export async function wrapDekWithPinAndDeviceSecret(
  dek: Uint8Array<ArrayBuffer>,
  pin: string,
  deviceSecret: string,
  pinSaltB64?: string,
  params: Argon2Params = { memory: 16384, iterations: 2, parallelism: 1 },
): Promise<{ pinSalt: string; ciphertext: string; iv: string }> {
  const salt = pinSaltB64 ? base64ToBytes(pinSaltB64) : randomBytes(16);
  const kek = await deriveKeyArgon2id(`${pin}:${deviceSecret}`, salt, params);
  const encrypted = await aesGcmEncryptBytes(kek, dek);
  return {
    pinSalt: bytesToBase64(salt),
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
  };
}

export async function unwrapDekWithPinAndDeviceSecret(
  pin: string,
  deviceSecret: string,
  pinSaltB64: string,
  ciphertext: string,
  iv: string,
  params: Argon2Params = { memory: 16384, iterations: 2, parallelism: 1 },
): Promise<Uint8Array<ArrayBuffer>> {
  const salt = base64ToBytes(pinSaltB64);
  const kek = await deriveKeyArgon2id(`${pin}:${deviceSecret}`, salt, params);
  return aesGcmDecryptBytes(kek, ciphertext, iv);
}

export async function createEncryptedBackupBundle(
  payload: { items: unknown[]; notes: unknown[] },
  backupPassword: string,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS,
): Promise<EncryptedBackupEnvelope> {
  const salt = randomBytes(16);
  const kek = await deriveKeyArgon2id(backupPassword, salt, params);
  const serialized = JSON.stringify(payload);
  const encoded = new TextEncoder().encode(serialized);
  const buf = new Uint8Array(new ArrayBuffer(encoded.byteLength));
  buf.set(encoded);
  const encrypted = await aesGcmEncryptBytes(kek, buf);
  const checksum = bytesToHex(sha256(new TextEncoder().encode(`${encrypted.iv}:${encrypted.ciphertext}`)));
  return {
    format: 'privacy-protector-backup-v1',
    exportedAt: new Date().toISOString(),
    kdfAlgorithm: 'argon2id',
    kdfSalt: bytesToBase64(salt),
    kdfMemory: params.memory,
    kdfIterations: params.iterations,
    kdfParallelism: params.parallelism,
    iv: encrypted.iv,
    ciphertext: encrypted.ciphertext,
    checksum,
    itemCount: payload.items.length,
    noteCount: payload.notes.length,
  };
}

export async function decryptEncryptedBackupBundle<T = { items: unknown[]; notes: unknown[] }>(
  envelope: EncryptedBackupEnvelope,
  backupPassword: string,
): Promise<T> {
  if (envelope.format !== 'privacy-protector-backup-v1') {
    throw new Error('Unsupported backup file format.');
  }
  const expectedChecksum = bytesToHex(
    sha256(new TextEncoder().encode(`${envelope.iv}:${envelope.ciphertext}`)),
  );
  if (expectedChecksum !== envelope.checksum) {
    throw new Error('Backup checksum verification failed. File may be corrupted.');
  }
  const kek = await deriveKeyArgon2id(backupPassword, base64ToBytes(envelope.kdfSalt), {
    memory: envelope.kdfMemory,
    iterations: envelope.kdfIterations,
    parallelism: envelope.kdfParallelism,
  });
  const plainBytes = await aesGcmDecryptBytes(kek, envelope.ciphertext, envelope.iv);
  return JSON.parse(new TextDecoder().decode(plainBytes)) as T;
}

export interface IdentityRecoveryInput {
  fullName: string;
  birthDate: string;
  phone: string;
  answers: [string, string, string];
}

export interface IdentityRecoveryWrappedBundle {
  salt: string;
  ciphertext: string;
  iv: string;
  nameHash: string;
  dobHash: string;
  phoneHash: string;
  answerHashes: [string, string, string];
  kdfMemory: number;
  kdfIterations: number;
  kdfParallelism: number;
}

export function normalizeIdentityText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function hashIdentityField(saltB64: string, normalizedValue: string): string {
  const saltBytes = base64ToBytes(saltB64);
  const mac = hmac(sha256, saltBytes, new TextEncoder().encode(normalizedValue));
  return bytesToHex(mac);
}

export function buildIdentityRecoverySecret(input: IdentityRecoveryInput): string {
  return [
    normalizeIdentityText(input.fullName),
    input.birthDate.trim(),
    normalizePhoneDigits(input.phone),
    normalizeIdentityText(input.answers[0]),
    normalizeIdentityText(input.answers[1]),
    normalizeIdentityText(input.answers[2]),
  ].join('|');
}

export async function wrapDekWithIdentityQuestions(
  dek: Uint8Array<ArrayBuffer>,
  input: IdentityRecoveryInput,
  params: Argon2Params = { memory: 16384, iterations: 2, parallelism: 1 },
): Promise<IdentityRecoveryWrappedBundle> {
  const salt = randomBytes(16);
  const saltB64 = bytesToBase64(salt);
  const secret = buildIdentityRecoverySecret(input);
  const kek = await deriveKeyArgon2id(secret, salt, params);
  const encrypted = await aesGcmEncryptBytes(kek, dek);
  return {
    salt: saltB64,
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
    nameHash: hashIdentityField(saltB64, normalizeIdentityText(input.fullName)),
    dobHash: hashIdentityField(saltB64, input.birthDate.trim()),
    phoneHash: hashIdentityField(saltB64, normalizePhoneDigits(input.phone)),
    answerHashes: [
      hashIdentityField(saltB64, normalizeIdentityText(input.answers[0])),
      hashIdentityField(saltB64, normalizeIdentityText(input.answers[1])),
      hashIdentityField(saltB64, normalizeIdentityText(input.answers[2])),
    ],
    kdfMemory: params.memory,
    kdfIterations: params.iterations,
    kdfParallelism: params.parallelism,
  };
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function unwrapDekWithIdentityQuestions(
  input: IdentityRecoveryInput,
  bundle: IdentityRecoveryWrappedBundle,
): Promise<Uint8Array<ArrayBuffer>> {
  const nameOk = constantTimeEqualHex(
    hashIdentityField(bundle.salt, normalizeIdentityText(input.fullName)),
    bundle.nameHash,
  );
  const dobOk = constantTimeEqualHex(
    hashIdentityField(bundle.salt, input.birthDate.trim()),
    bundle.dobHash,
  );
  const phoneOk = constantTimeEqualHex(
    hashIdentityField(bundle.salt, normalizePhoneDigits(input.phone)),
    bundle.phoneHash,
  );
  const ans0Ok = constantTimeEqualHex(
    hashIdentityField(bundle.salt, normalizeIdentityText(input.answers[0])),
    bundle.answerHashes[0],
  );
  const ans1Ok = constantTimeEqualHex(
    hashIdentityField(bundle.salt, normalizeIdentityText(input.answers[1])),
    bundle.answerHashes[1],
  );
  const ans2Ok = constantTimeEqualHex(
    hashIdentityField(bundle.salt, normalizeIdentityText(input.answers[2])),
    bundle.answerHashes[2],
  );

  if (!nameOk || !dobOk || !phoneOk || !ans0Ok || !ans1Ok || !ans2Ok) {
    throw new Error('IDENTITY_MISMATCH');
  }

  const secret = buildIdentityRecoverySecret(input);
  const kek = await deriveKeyArgon2id(secret, base64ToBytes(bundle.salt), {
    memory: bundle.kdfMemory,
    iterations: bundle.kdfIterations,
    parallelism: bundle.kdfParallelism,
  });
  return aesGcmDecryptBytes(kek, bundle.ciphertext, bundle.iv);
}

