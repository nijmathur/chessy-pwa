import { describe, it, expect } from 'vitest';
import { updateRating, puzzleRating, DEFAULT_RATING } from './rating';

describe('puzzle rating (Elo-lite)', () => {
  it('beating an equally-rated puzzle moves the rating up by about k/2', () => {
    const r = updateRating(1000, 1000, true);
    expect(r).toBe(1012);
  });

  it('losing to an equally-rated puzzle moves it down symmetrically', () => {
    expect(updateRating(1000, 1000, false)).toBe(988);
  });

  it('beating a stronger puzzle gains more than beating a weaker one', () => {
    const gainVsStrong = updateRating(1000, 1400, true) - 1000;
    const gainVsWeak = updateRating(1000, 850, true) - 1000;
    expect(gainVsStrong).toBeGreaterThan(gainVsWeak);
  });

  it('beating harder puzzles repeatedly lifts the rating above the band anchor', () => {
    let r = DEFAULT_RATING;
    for (let i = 0; i < 60; i++) r = updateRating(r, puzzleRating(3), true);
    expect(r).toBeGreaterThan(1400);
    expect(r).toBeLessThan(2500);
  });

  it('band → puzzle rating mapping is monotonic', () => {
    expect(puzzleRating(1)).toBeLessThan(puzzleRating(2));
    expect(puzzleRating(2)).toBeLessThan(puzzleRating(3));
  });
});
