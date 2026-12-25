import { describe, it, expect } from 'vitest';
import { newCard, grade, isDue, pickDue, STAGE_INTERVALS_DAYS, type Card } from './srs';

describe('srs lite (SM-2 ladder)', () => {
  const t0 = 1_700_000_000_000;

  it('new cards are due immediately', () => {
    const c = newCard('x', 'puzzle', t0);
    expect(isDue(c, t0)).toBe(true);
  });

  it('success advances the interval ladder; failure resets it', () => {
    let c = newCard('x', 'puzzle', t0);
    for (let i = 1; i <= 5; i++) {
      c = grade(c, true, t0);
      expect(c.stage).toBe(i);
      expect(c.due - t0).toBe(STAGE_INTERVALS_DAYS[i] * 86_400_000);
    }
    const mature: Card = c;
    const failed = grade(mature, false, t0);
    expect(failed.stage).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.due).toBe(t0);
  });

  it('ease drifts down on failure and up on success, clamped', () => {
    let c = newCard('x', 'blunder', t0);
    c = grade(c, false, t0);
    expect(c.ease).toBe(2.3);
    c = grade(c, true, t0);
    expect(c.ease).toBeCloseTo(2.35, 6);
    // floor
    for (let i = 0; i < 10; i++) c = grade(c, false, t0);
    expect(c.ease).toBe(1.3);
  });

  it('correct streak tracks consecutive successes', () => {
    let c = newCard('x', 'puzzle', t0);
    c = grade(c, true, t0);
    c = grade(c, true, t0);
    c = grade(c, false, t0);
    expect(c.correctStreak).toBe(0);
    expect(c.reps).toBe(3);
  });

  it('pickDue returns oldest-due first, capped', () => {
    const a: Card = { ...newCard('a', 'puzzle', t0), due: t0 + 10 };
    const b: Card = { ...newCard('b', 'puzzle', t0), due: t0 + 5 };
    const c: Card = { ...newCard('c', 'mate', t0), due: t0 + 100_000 };
    const due = pickDue([a, b, c], 10, t0 + 1000);
    expect(due.map(x => x.id)).toEqual(['b', 'a']);
    expect(pickDue([a, b, c], 1, t0 + 1000)[0].id).toBe('b');
  });
});
