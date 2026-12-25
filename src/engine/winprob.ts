// Win-probability based move classification (Lichess semantics).
//
// Raw centipawns are a poor basis for "how bad was that move": losing 0.3
// pawns at +9 is nothing, at 0.0 it can be decisive. Lichess converts the
// engine's evaluation to a WIN PROBABILITY and classifies by how much of
// that probability the mover threw away. We match that behaviour.

/** Convert centipawns (positive = White better) to a win probability for
 *  the side that is about to... convention here: probability WHITE wins.
 *  mate scores map to 100/0. Uses the logistic curve popularised by
 *  lichess's open-source evaluation. */
export function cpToWinPercent(cp: number): number {
  if (cp >= 90_000) return 100;
  if (cp <= -90_000) return 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** Same, but accepts a mate score already converted to cp by the caller
 *  (MATE_SCORE from minimax ≈ 99_999 → clamps at the ends). */
export function scoreToWinPercent(score: number): number {
  return cpToWinPercent(score);
}

export type MoveClass =
  | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

/** Lichess-style thresholds on the win% DROP for the mover. */
export const DROP_THRESHOLDS = {
  inaccuracy: 0.10, // ≥10% of win probability lost
  mistake: 0.20,
  blunder: 0.30,
} as const;

export function classifyByDrop(winPercentBefore: number, winPercentAfter: number): MoveClass {
  const drop = (winPercentBefore - winPercentAfter) / 100;
  if (drop >= DROP_THRESHOLDS.blunder) return 'blunder';
  if (drop >= DROP_THRESHOLDS.mistake) return 'mistake';
  if (drop >= DROP_THRESHOLDS.inaccuracy) return 'inaccuracy';
  if (drop > 0.005) return 'good'; // a hair worse than the engine line
  return 'best';
}

/**
 * Per-move accuracy in [0, 100] from the win% drop, lichess formula:
 *   accuracy = 103.1668 * exp(-0.04354 * dropPercent) - 3.1668
 * Clamped to [0, 100].
 */
export function moveAccuracy(winPercentBefore: number, winPercentAfter: number): number {
  const drop = Math.max(0, winPercentBefore - winPercentAfter);
  const a = 103.1668 * Math.exp(-0.04354 * drop) - 3.1668;
  return Math.min(100, Math.max(0, a));
}

/** Average accuracy over a game. */
export function gameAccuracy(moves: { before: number; after: number }[]): number {
  if (moves.length === 0) return 100;
  return moves.reduce((s, m) => s + moveAccuracy(m.before, m.after), 0) / moves.length;
}

/** NAG symbols for PGN annotation. */
export const MOVE_CLASS_NAG: Record<MoveClass, string> = {
  best: '',
  good: '',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

export const MOVE_CLASS_LABEL: Record<MoveClass, string> = {
  best: 'Best move',
  good: 'Good move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};
