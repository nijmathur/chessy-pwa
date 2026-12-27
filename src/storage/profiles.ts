// Local profiles — "accounts" without accounts.
// A profile is just a name + an id kept in localStorage on THIS device; each
// profile gets its own IndexedDB database (chessy, chessy-<id>, …). Nothing
// is synced or sent anywhere.

export interface Profile {
  id: string;
  name: string;
  emoji: string;
}

const LIST_KEY = 'chessy-profiles';
const ACTIVE_KEY = 'chessy-active-profile';

const DEFAULT_PROFILE: Profile = { id: 'default', name: 'Player', emoji: '♟︎' };

export function listProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as Profile[];
      if (Array.isArray(arr) && arr.length > 0) return arr;
    }
  } catch { /* malformed storage — fall back to default */ }
  return [DEFAULT_PROFILE];
}

export function activeProfileId(): string {
  try {
    const id = localStorage.getItem(ACTIVE_KEY);
    if (id && listProfiles().some(p => p.id === id)) return id;
  } catch { /* ignore */ }
  return 'default';
}

export function getActiveProfile(): Profile {
  const id = activeProfileId();
  return listProfiles().find(p => p.id === id) ?? DEFAULT_PROFILE;
}

export function setActiveProfile(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

/** Default profile keeps the historical database name 'chessy'. */
export function dbNameFor(id: string): string {
  return id === 'default' ? 'chessy' : 'chessy-' + id;
}

export function createProfile(name: string, emoji = '♟︎'): Profile {
  const list = listProfiles();
  const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const profile: Profile = { id, name: name.trim().slice(0, 24) || 'Player', emoji };
  list.push(profile);
  localStorage.setItem(LIST_KEY, JSON.stringify(list));
  return profile;
}

export function deleteProfile(id: string): void {
  if (id === 'default') return; // the default profile is never removed
  const remaining = listProfiles().filter(p => p.id !== id);
  localStorage.setItem(LIST_KEY, JSON.stringify(remaining.length ? remaining : [DEFAULT_PROFILE]));
  if (activeProfileId() === id) setActiveProfile('default');
}

/** Best-effort removal of the profile's IndexedDB (may be blocked while open). */
export function deleteProfileDb(id: string): Promise<void> {
  return new Promise(resolve => {
    try {
      const req = indexedDB.deleteDatabase(dbNameFor(id));
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    } catch { resolve(); }
  });
}

/** List every chessy* database name for the profiles (for "erase all"). */
export function allDbNames(): string[] {
  const names = new Set<string>(listProfiles().map(p => dbNameFor(p.id)));
  return [...names];
}
