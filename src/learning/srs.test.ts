import { describe, it, expect } from 'vitest';
import {
  newCard, grade, isDue, pickDue, retrievability, intervalDays,
  INITIAL_STABILITY, DESIRED_RETENTION, type Card,
} from './srs';

const DAY = 86_400_000;
const t0 = 1_700_000_000_000;

describe('srs (FSRS-inspired scheduler)', () => {
  it('new cards are due immediately', () => {
    const c = newCard('x', 'puzzle', t0);
    expect(isDue(c, t0)).toBe(true);
  });

  it('correct answer schedules the card in the future via stability', () => {
    const c = grade(newCard('x', 'puzzle', t0), true, t0);
    expect(c.stage).toBe(1);
    expect(c.stability!).toBeGreaterThanOrEqual(INITIAL_STABILITY);
    expect(c.due).toBeGreaterThan(t0);
    expect(Math.abs(c.due - t0 - intervalDays(c.stability!) * DAY)).toBeLessThan(1000);
  });

  it('successive correct answers grow the interval (successive relearning)', () => {
    let c = grade(newCard('x', 'puzzle', t0), true, t0);
    const d1 = c.due - t0;
    // review exactly when due — recall probability is then the target
    let now = c.due;
    c = grade(c, true, now);
    const d2 = c.due - now;
    expect(d2).toBeGreaterThan(d1);
    now = c.due;
    c = grade(c, true, now);
    expect(c.due - now).toBeGreaterThan(d2);
  });

  it('a lapse resets stage, returns due now and shrinks stability', () => {
    let c = grade(newCard('x', 'blunder', t0), true, t0);
    c = grade(c, true, c.due);
    const sBefore = c.stability!;
    const failed = grade(c, false, c.due + 1000);
    expect(failed.stage).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.due).toBe(c.due + 1000);      // immediate re-show
    expect(failed.stability!).toBeLessThan(sBefore);
    expect(failed.difficulty!).toBeGreaterThan(c.difficulty!);
  });

  it('difficulty moves down on success and up on failure, clamped 1..10', () => {
    let c = newCard('x', 'puzzle', t0);
    for (let i = 0; i < 30; i++) c = grade(c, true, c.due);
    expect(c.difficulty!).toBeGreaterThanOrEqual(1);
    let d = newCard('y', 'puzzle', t0);
    for (let i = 0; i < 30; i++) d = grade(d, false, t0);
    expect(d.difficulty!).toBeLessThanOrEqual(10);
    expect(d.difficulty!).toBeGreaterThan(5);
  });

  it('retrievability decays with time; intervalDays inverts it at target retention', () => {
    expect(retrievability(0, 5)).toBeCloseTo(1, 5);
    expect(retrievability(5, 5)).toBeLessThan(1);
    expect(retrievability(50, 5)).toBeLessThan(retrievability(10, 5));
    const I = intervalDays(5);
    const rAtI = retrievability(I, 5);
    expect(rAtI).toBeGreaterThan(DESIRED_RETENTION - 0.05);
    expect(rAtI).toBeLessThan(DESIRED_RETENTION + 0.05);
  });

  it('legacy cards without stability/difficulty migrate from stage', () => {
    const legacy: Card = {
      id: 'old', kind: 'puzzle', stage: 3, ease: 2.5, due: t0,
      correctStreak: 3, reps: 3, lapses: 0,
    };
    const g = grade(legacy, true, t0);
    expect(g.stability!).toBeGreaterThan(0);
    expect(g.due).toBeGreaterThan(t0);
    expect(g.stage).toBe(4);
  });

  it('pickDue returns oldest-due first, capped, and excludes future cards', () => {
    const a: Card = { ...newCard('a', 'puzzle', t0), due: t0 + 10 };
    const b: Card = { ...newCard('b', 'puzzle', t0), due: t0 + 5 };
    const future: Card = { ...newCard('c', 'mate', t0), due: t0 + 999_999 };
    const due = pickDue([a, b, future], 10, t0 + 1000);
    expect(due.map(x => x.id)).toEqual(['b', 'a']);
    expect(pickDue([a, b, future], 1, t0 + 1000)[0].id).toBe('b');
  });
});
