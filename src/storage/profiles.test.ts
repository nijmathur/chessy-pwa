import { describe, it, expect, beforeEach } from 'vitest';
import {
  listProfiles, activeProfileId, getActiveProfile, setActiveProfile,
  createProfile, deleteProfile, dbNameFor,
} from './profiles';

const store: Record<string, string> = {};

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  (globalThis as any).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
    clear: () => { for (const k of Object.keys(store)) delete store[k]; },
  };
});

describe('local profiles', () => {
  it('starts with a single default profile on the historical database name', () => {
    expect(listProfiles()).toHaveLength(1);
    expect(listProfiles()[0].id).toBe('default');
    expect(activeProfileId()).toBe('default');
    expect(dbNameFor('default')).toBe('chessy');
    expect(dbNameFor('p123')).toBe('chessy-p123');
  });

  it('creates profiles with unique ids and switches between them', () => {
    const a = createProfile('Rohan');
    const b = createProfile('Maya');
    expect(a.id).not.toBe(b.id);
    expect(listProfiles()).toHaveLength(3); // default + 2
    setActiveProfile(b.id);
    expect(activeProfileId()).toBe(b.id);
    expect(getActiveProfile().name).toBe('Maya');
    // unknown / stale active id falls back to default
    setActiveProfile('nope');
    expect(activeProfileId()).toBe('default');
  });

  it('trims names and falls back to Player when blank', () => {
    const p = createProfile('   ');
    expect(p.name).toBe('Player');
    const q = createProfile('  Rohan  ');
    expect(q.name).toBe('Rohan');
  });

  it('deleting the active profile falls back to default; default cannot be deleted', () => {
    const p = createProfile('Kid');
    setActiveProfile(p.id);
    deleteProfile(p.id);
    expect(activeProfileId()).toBe('default');
    expect(listProfiles().some(x => x.id === p.id)).toBe(false);
    deleteProfile('default');
    expect(listProfiles().some(x => x.id === 'default')).toBe(true);
  });

  it('survives malformed storage', () => {
    store['chessy-profiles'] = '{not json';
    expect(listProfiles()).toHaveLength(1);
    expect(listProfiles()[0].id).toBe('default');
  });
});
