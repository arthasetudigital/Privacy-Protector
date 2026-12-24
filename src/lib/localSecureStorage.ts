import { bytesToBase64, randomBytes } from '../shared/crypto';

const DB_NAME = 'privacy_protector_secure_v1';
const STORE_NAME = 'device_keys';

export interface LocalPinWrapRecord {
  uid: string;
  deviceId: string;
  deviceSecret: string;
  pinSalt: string;
  ciphertext: string;
  iv: string;
  updatedAt: number;
}

const memoryDeviceStore = new Map<string, unknown>();

function openSecureDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openSecureDb();
    if (!db) return (memoryDeviceStore.get(key) as T | undefined) ?? null;
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return (memoryDeviceStore.get(key) as T | undefined) ?? null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openSecureDb();
    if (!db) {
      memoryDeviceStore.set(key, value);
      return;
    }
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        memoryDeviceStore.set(key, value);
        resolve();
      };
    });
  } catch {
    memoryDeviceStore.set(key, value);
  }
}

async function idbDelete(key: string): Promise<void> {
  memoryDeviceStore.delete(key);
  try {
    const db = await openSecureDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cleanup failures
  }
}

export async function getOrCreateDeviceIdentity(): Promise<{
  deviceId: string;
  deviceSecret: string;
}> {
  const existing = await idbGet<{ deviceId: string; deviceSecret: string }>('device_identity');
  if (existing) return existing;

  const created = {
    deviceId: `dev_${bytesToBase64(randomBytes(12)).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
    deviceSecret: bytesToBase64(randomBytes(32)),
  };
  await idbSet('device_identity', created);
  return created;
}

export async function saveLocalPinWrap(record: LocalPinWrapRecord): Promise<void> {
  await idbSet(`pin_wrap_${record.uid}`, record);
}

export async function getLocalPinWrap(uid: string): Promise<LocalPinWrapRecord | null> {
  return idbGet<LocalPinWrapRecord>(`pin_wrap_${uid}`);
}

export async function clearLocalPinWrap(uid: string): Promise<void> {
  await idbDelete(`pin_wrap_${uid}`);
}

/**
 * Purges all device-local artifacts for a deleted account (PIN wrap, any legacy
 * IndexedDB vault rows, and legacy localStorage keys) while preserving app theme/language.
 */
export async function purgeLocalAccountArtifacts(uid: string): Promise<void> {
  await clearLocalPinWrap(uid);

  if (typeof window !== 'undefined') {
    try {
      const prefix = `pp_v2_${uid}_`;
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      window.localStorage.removeItem('pp_local_session_v2');
      window.sessionStorage.removeItem('pp_local_session_v2');
    } catch {
      // ignore storage access errors
    }
  }

  if (typeof indexedDB !== 'undefined') {
    await new Promise<void>((resolve) => {
      try {
        const req = indexedDB.open('privacy_protector_vault_v3');
        req.onupgradeneeded = () => {
          // Do not create legacy stores if this browser never had them.
          req.transaction?.abort();
        };
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
        req.onsuccess = () => {
          const legacyDb = req.result;
          const storeNames = Array.from(legacyDb.objectStoreNames).filter((name) =>
            ['accounts', 'profiles', 'security', 'categories', 'vaultItems', 'securityReports'].includes(
              name,
            ),
          );
          if (storeNames.length === 0) {
            legacyDb.close();
            resolve();
            return;
          }
          try {
            const tx = legacyDb.transaction(storeNames, 'readwrite');
            for (const name of storeNames) {
              const store = tx.objectStore(name);
              if (name === 'accounts' || name === 'profiles' || name === 'security') {
                store.delete(uid);
              } else if (store.indexNames.contains('uid')) {
                const idx = store.index('uid');
                const cursorReq = idx.openKeyCursor(IDBKeyRange.only(uid));
                cursorReq.onsuccess = () => {
                  const cursor = cursorReq.result;
                  if (cursor) {
                    store.delete(cursor.primaryKey);
                    cursor.continue();
                  }
                };
              }
            }
            tx.oncomplete = () => {
              legacyDb.close();
              resolve();
            };
            tx.onerror = () => {
              legacyDb.close();
              resolve();
            };
          } catch {
            legacyDb.close();
            resolve();
          }
        };
      } catch {
        resolve();
      }
    });
  }
}

