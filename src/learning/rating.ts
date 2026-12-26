// Local puzzle rating — Elo-style, zero servers.
//
// Each puzzle has a nominal difficulty from its band (1 = beginner … 3 =
// harder). Rating moves toward the puzzle's rating on a win and away on a
// loss; we show it and cap the effect so one bad day doesn't tank it.

export const DEFAULT_RATING = 1000;

/** Elo points a puzzle of each band is worth. */
export const BAND_RATING: Record<number, number> = { 1: 850, 2: 1100, 3: 1400 };

export function puzzleRating(band: number): number {
  return BAND_RATING[band] ?? 1100;
}

/** Elo-lite update. Returns the new rating (integer). */
export function updateRating(rating: number, opponent: number, win: boolean, k = 24): number {
  const expected = 1 / (1 + Math.pow(10, (opponent - rating) / 400));
  const score = win ? 1 : 0;
  return Math.round(rating + k * (score - expected));
}
