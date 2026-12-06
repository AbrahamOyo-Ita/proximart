/**
 * A very small IndexedDB key–value store.
 *
 * Why not localStorage? A portfolio is several compressed photos; that is
 * megabytes, and localStorage is synchronous, per-origin and capped at ~5MB.
 * IndexedDB holds blobs and large strings without blocking the main thread.
 *
 * Every call resolves rather than throwing: a private-mode browser without
 * IndexedDB must not break onboarding, it just loses the offline copy.
 */
const DB_NAME = "proximart";
const DB_VERSION = 1;
const STORE = "onboarding";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise ??= new Promise<IDBDatabase | null>((resolve) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
  return dbPromise;
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | null,
): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise<T | null>((resolve) => {
    let request: IDBRequest<T> | null = null;
    try {
      const tx = db.transaction(STORE, mode);
      request = run(tx.objectStore(STORE));
    } catch {
      resolve(null);
      return;
    }
    if (!request) {
      resolve(null);
      return;
    }
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export const idb = {
  get<T>(key: string): Promise<T | null> {
    return withStore<T>("readonly", (store) => store.get(key));
  },
  set<T>(key: string, value: T): Promise<boolean> {
    return withStore<IDBValidKey>("readwrite", (store) => store.put(value, key)).then(
      (result) => result !== null,
    );
  },
  delete(key: string): Promise<boolean> {
    return withStore<undefined>("readwrite", (store) => store.delete(key)).then(
      (result) => result !== null,
    );
  },
};

/** One key per role, so a vendor draft never overwrites a rental one. */
export const draftKey = (role: string) => `onboarding:draft:${role}`;
