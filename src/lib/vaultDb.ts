/**
 * High-capacity IndexedDB engine for Privacy Protector.
 * Supports storing hundreds to thousands of encrypted credentials and logos
 * (hundreds of MB to GB depending on browser disk quota), far beyond localStorage's ~5 MB cap.
 */

const DB_NAME = 'privacy_protector_vault_v3';
const DB_VERSION = 1;

export type VaultStoreName =
  | 'accounts'
  | 'profiles'
  | 'security'
  | 'categories'
  | 'vaultItems'
  | 'securityReports'
  | 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;
let fallbackMode = false;

const memoryFallback: Record<VaultStoreName, Map<string, unknown>> = {
  accounts: new Map(),
  profiles: new Map(),
  security: new Map(),
  categories: new Map(),
  vaultItems: new Map(),
  securityReports: new Map(),
  meta: new Map(),
};

function keyPathFor(store: VaultStoreName): string {
  if (store === 'accounts' || store === 'profiles' || store === 'security') return 'uid';
  if (store === 'meta') return 'key';
  return 'id';
}

export function isUsingFallbackMemoryStorage(): boolean {
  return fallbackMode;
}

export async function openVaultDb(): Promise<IDBDatabase | null> {
  if (fallbackMode) return null;
  if (typeof indexedDB === 'undefined') {
    fallbackMode = true;
    return null;
  }
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('accounts')) {
            db.createObjectStore('accounts', { keyPath: 'uid' });
          }
          if (!db.objectStoreNames.contains('profiles')) {
            db.createObjectStore('profiles', { keyPath: 'uid' });
          }
          if (!db.objectStoreNames.contains('security')) {
            db.createObjectStore('security', { keyPath: 'uid' });
          }
          if (!db.objectStoreNames.contains('categories')) {
            const catStore = db.createObjectStore('categories', { keyPath: 'id' });
            catStore.createIndex('uid', 'uid', { unique: false });
          }
          if (!db.objectStoreNames.contains('vaultItems')) {
            const itemStore = db.createObjectStore('vaultItems', { keyPath: 'id' });
            itemStore.createIndex('uid', 'uid', { unique: false });
          }
          if (!db.objectStoreNames.contains('securityReports')) {
            const repStore = db.createObjectStore('securityReports', { keyPath: 'id' });
            repStore.createIndex('uid', 'uid', { unique: false });
          }
          if (!db.objectStoreNames.contains('meta')) {
            db.createObjectStore('meta', { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('INDEXEDDB_OPEN_FAILED'));
        req.onblocked = () => reject(new Error('INDEXEDDB_BLOCKED'));
      } catch (err) {
        reject(err);
      }
    });
  }
  try {
    return await dbPromise;
  } catch {
    fallbackMode = true;
    dbPromise = null;
    return null;
  }
}

export async function dbGet<T>(store: VaultStoreName, key: string): Promise<T | null> {
  const db = await openVaultDb();
  if (!db) {
    return (memoryFallback[store].get(key) as T | undefined) ?? null;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function dbGetAll<T>(store: VaultStoreName): Promise<T[]> {
  const db = await openVaultDb();
  if (!db) {
    return Array.from(memoryFallback[store].values()) as T[];
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function dbGetAllByUid<T>(store: VaultStoreName, uid: string): Promise<T[]> {
  const db = await openVaultDb();
  if (!db) {
    return (Array.from(memoryFallback[store].values()) as Array<{ uid?: string }>).filter(
      (r) => r.uid === uid,
    ) as T[];
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const objStore = tx.objectStore(store);
    const req = objStore.index('uid').getAll(uid);
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function dbPut<T extends Record<string, unknown>>(
  store: VaultStoreName,
  value: T,
): Promise<void> {
  const db = await openVaultDb();
  if (!db) {
    const kp = keyPathFor(store);
    memoryFallback[store].set(String(value[kp]), value);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbPutMany<T extends Record<string, unknown>>(
  store: VaultStoreName,
  values: T[],
): Promise<void> {
  if (values.length === 0) return;
  const db = await openVaultDb();
  if (!db) {
    const kp = keyPathFor(store);
    for (const v of values) memoryFallback[store].set(String(v[kp]), v);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const objStore = tx.objectStore(store);
    for (const v of values) objStore.put(v);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDelete(store: VaultStoreName, key: string): Promise<void> {
  const db = await openVaultDb();
  if (!db) {
    memoryFallback[store].delete(key);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function dbDeleteAllByUid(store: VaultStoreName, uid: string): Promise<void> {
  const records = await dbGetAllByUid<{ id: string }>(store, uid);
  if (records.length === 0) return;
  const db = await openVaultDb();
  if (!db) {
    for (const rec of records) memoryFallback[store].delete(rec.id);
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    const objStore = tx.objectStore(store);
    for (const rec of records) objStore.delete(rec.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Best-effort only
  }
  return false;
}

export async function getStorageQuotaEstimate(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  persisted: boolean;
  engine: 'indexeddb' | 'memory';
}> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let persisted = false;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage ?? 0;
      quotaBytes = est.quota ?? 0;
    }
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    // ignore estimate failures
  }
  return {
    usageBytes,
    quotaBytes,
    persisted,
    engine: fallbackMode ? 'memory' : 'indexeddb',
  };
}
