// Minimal promise-based IndexedDB wrapper — no dependencies.
// One database per local profile: 'chessy' (default) or 'chessy-<profileId>'
// (see storage/profiles.ts). Stores: games, cards, profile.

import { activeProfileId, dbNameFor } from './profiles';

const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const dbName = dbNameFor(activeProfileId());
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('games')) {
        const s = db.createObjectStore('games', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('cards')) {
        db.createObjectStore('cards', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function dbPut(store: string, value: any): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  await reqToPromise(tx.objectStore(store).put(value));
}

export async function dbGet<T>(store: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return reqToPromise<T | undefined>(tx.objectStore(store).get(key));
}

export async function dbAll<T>(store: string): Promise<T[]> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return reqToPromise<T[]>(tx.objectStore(store).getAll());
}

export async function dbDelete(store: string, key: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  await reqToPromise(tx.objectStore(store).delete(key));
}

/** All values in `store` matching predicate (client-side filter — stores are small). */
export async function dbFilter<T>(store: string, pred: (v: T) => boolean): Promise<T[]> {
  const all = await dbAll<T>(store);
  return all.filter(pred);
}

/** Delete every value in `store` matching predicate. */
export async function dbDeleteWhere(store: string, pred: (v: any) => boolean): Promise<void> {
  const doomed = await dbFilter<any>(store, pred);
  for (const v of doomed) await dbDelete(store, v.id);
}

export async function dbCount(store: string): Promise<number> {
  const db = await openDb();
  const tx = db.transaction(store, 'readonly');
  return reqToPromise(tx.objectStore(store).count());
}

/** Wipe every record in a store (used by "restore backup"). */
export async function dbClear(store: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  await reqToPromise(tx.objectStore(store).clear());
}
