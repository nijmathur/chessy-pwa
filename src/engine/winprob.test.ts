import { describe, it, expect } from 'vitest';
import {
  cpToWinPercent, classifyByDrop, moveAccuracy, gameAccuracy,
  MOVE_CLASS_NAG, scoreToWinPercent,
} from './winprob';

describe('cpToWinPercent', () => {
  it('is 50 at dead equal, monotonic in cp, clamped at the ends', () => {
    expect(cpToWinPercent(0)).toBeCloseTo(50, 5);
    expect(cpToWinPercent(100)).toBeGreaterThan(cpToWinPercent(50));
    expect(cpToWinPercent(-300)).toBeLessThan(cpToWinPercent(-100));
    expect(cpToWinPercent(90_000)).toBe(100);
    expect(cpToWinPercent(-90_000)).toBe(0);
    expect(cpToWinPercent(90_000)).toBe(scoreToWinPercent(99_999));
  });

  it('treats a 0.3 pawn drop differently depending on the base position', () => {
    // +900 → +870 is nothing (win% barely moves); 0 → -30 is real.
    const dropHigh = cpToWinPercent(900) - cpToWinPercent(870);
    const dropEqual = cpToWinPercent(0) - cpToWinPercent(-30);
    expect(dropEqual).toBeGreaterThan(dropHigh * 3);
  });
});

describe('classifyByDrop (Lichess semantics)', () => {
  it('best/good within tiny drop, inaccuracy ≥10%, mistake ≥20%, blunder ≥30%', () => {
    expect(classifyByDrop(50, 50)).toBe('best');
    expect(classifyByDrop(60, 59)).toBe('good');
    expect(classifyByDrop(60, 50)).toBe('inaccuracy');   // 10%
    expect(classifyByDrop(60, 40)).toBe('mistake');      // 20%
    expect(classifyByDrop(60, 30)).toBe('blunder');      // 30%
  });

  it('a losing-position move is NOT auto-blunder (drop capped at 100)', () => {
    // from 5% to 0% is a 5-point drop → not a blunder by win%
    expect(classifyByDrop(5, 0)).toBe('good');
  });
});

describe('moveAccuracy (lichess formula sanity)', () => {
  it('100 for no drop, decays with drop, never negative', () => {
    expect(moveAccuracy(50, 50)).toBeCloseTo(100, 1);
    expect(moveAccuracy(60, 30)).toBeLessThan(moveAccuracy(60, 50));
    expect(moveAccuracy(100, 0)).toBeGreaterThanOrEqual(0);
  });

  it('gameAccuracy averages per-move values', () => {
    const acc = gameAccuracy([
      { before: 50, after: 50 },
      { before: 50, after: 50 },
    ]);
    expect(acc).toBeCloseTo(100, 1);
  });
});

describe('NAG symbols', () => {
  it('maps inaccuracy/mistake/blunder to ?! ? ??', () => {
    expect(MOVE_CLASS_NAG.inaccuracy).toBe('?!');
    expect(MOVE_CLASS_NAG.mistake).toBe('?');
    expect(MOVE_CLASS_NAG.blunder).toBe('??');
    expect(MOVE_CLASS_NAG.best).toBe('');
  });
});
