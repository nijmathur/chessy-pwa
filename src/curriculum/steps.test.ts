import { describe, it, expect } from 'vitest';
import { PUZZLES } from './puzzles';
import { STEPS, stepById, stepPuzzles, stepStatus, isStepMastered, MASTERY_STAGE } from './steps';

describe('training path (steps) integrity', () => {
  it('every step puzzle id exists in the puzzle library', () => {
    const ids = new Set(PUZZLES.map(p => p.id));
    for (const s of STEPS) {
      for (const pid of s.puzzleIds) expect(ids.has(pid), `${s.id} → ${pid}`).toBe(true);
    }
  });

  it('no puzzle is in two steps (each belongs to exactly one path step)', () => {
    const seen = new Map<string, string>();
    for (const s of STEPS) {
      for (const pid of s.puzzleIds) {
        expect(seen.has(pid), `${pid} in ${seen.get(pid)} and ${s.id}`).toBe(false);
        seen.set(pid, s.id);
      }
    }
  });

  it('every puzzle in the library is reachable from some step', () => {
    const inSteps = new Set(STEPS.flatMap(s => s.puzzleIds));
    const missing = PUZZLES.filter(p => !inSteps.has(p.id)).map(p => p.id);
    expect(missing).toEqual([]);
  });

  it('step ids are unique and prerequisites point at real steps', () => {
    expect(new Set(STEPS.map(s => s.id)).size).toBe(STEPS.length);
    for (const s of STEPS) {
      for (const pre of s.prerequisites) expect(stepById(pre), `${s.id} prereq ${pre}`).toBeTruthy();
    }
  });

  it('prerequisite graph terminates (no cycles)', () => {
    const visiting = new Set<string>();
    const done = new Set<string>();
    const visit = (id: string): void => {
      if (done.has(id)) return;
      if (visiting.has(id)) throw new Error('cycle at ' + id);
      visiting.add(id);
      for (const pre of stepById(id)!.prerequisites) visit(pre);
      visiting.delete(id); done.add(id);
    };
    for (const s of STEPS) visit(s.id);
  });

  it('stepStatus: fresh player → first steps available, later ones locked', () => {
    expect(stepStatus(stepById('t1-mates')!, [])).toBe('available');
    expect(stepStatus(stepById('t2-forks')!, [])).toBe('locked');
  });

  it('mastering a step unlocks its dependants', () => {
    const cards = stepById('t1-hanging')!.puzzleIds.map(id => ({ id: 'puzzle:' + id, stage: MASTERY_STAGE }));
    expect(isStepMastered(stepById('t1-hanging')!, cards)).toBe(true);
    expect(stepStatus(stepById('t2-forks')!, cards)).toBe('available');
    // one puzzle short of mastery → still locked
    const partial = cards.slice(1);
    expect(stepStatus(stepById('t2-forks')!, partial)).toBe('locked');
  });

  it('stepPuzzles returns Puzzle objects with matching ids', () => {
    const ps = stepPuzzles(stepById('t1-mates')!);
    expect(ps.length).toBe(stepById('t1-mates')!.puzzleIds.length);
    expect(ps.every(p => typeof p.fen === 'string' && p.answer.length === 4)).toBe(true);
  });
});
