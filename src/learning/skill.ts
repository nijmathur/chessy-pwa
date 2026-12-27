// Skill estimation — an internal, offline "what does this player know?" model.
// (Elo/Glicko are public rating ideas; this is our own rough estimate, not an
// official rating.)

import { Chess } from 'chess.js';
import { PUZZLES, type Puzzle } from '../curriculum/puzzles';
import { BAND_RATING } from './rating';

/** Motif adjustment: forks/hanging pieces are spotted earlier than discoveries. */
const THEME_ADJUST: Record<Puzzle['theme'], number> = {
  mate1: -90, hanging: -60, fork: -10, pin: 10, skewer: 25, discovered: 55, endgame: 70,
};

/**
 * Deterministic per-puzzle difficulty estimate (rating scale).
 * band base + motif + branching factor (number of legal moves in the position).
 */
export function puzzleDifficulty(p: Puzzle): number {
  const base = BAND_RATING[p.band] ?? 1100;
  let moves = 22;
  try { moves = new Chess(p.fen).moves().length; } catch { /* keep default */ }
  const branching = Math.max(-40, Math.min(60, Math.round((moves - 22) * 2.5)));
  return Math.round((base + (THEME_ADJUST[p.theme] ?? 0) + branching) / 10) * 10;
}

/** Map puzzle id -> difficulty estimate. */
export function difficultyMap(): Map<string, number> {
  return new Map(PUZZLES.map(p => [p.id, puzzleDifficulty(p)]));
}

export type SkillStatus = 'strong' | 'ok' | 'weak' | 'unseen';

export interface SkillRow {
  theme: string;
  attempts: number;
  correct: number;
  accuracy: number;          // 0..100
  puzzlesSeen: number;
  puzzlesMastered: number;   // card stage >= 2
  status: SkillStatus;
}

const THEMES: string[] = ['mate1', 'hanging', 'fork', 'pin', 'skewer', 'discovered', 'endgame'];

export function buildSkillMap(
  cards: { id: string; stage: number; theme?: string }[],
  themeStats: Record<string, { attempts: number; correct: number }>,
): SkillRow[] {
  return THEMES.map(theme => {
    const rec = themeStats[theme] ?? { attempts: 0, correct: 0 };
    const themeCards = cards.filter(c => c.id.startsWith('puzzle:') && c.theme === theme);
    const seen = themeCards.length;
    const mastered = themeCards.filter(c => c.stage >= 2).length;
    const accuracy = rec.attempts ? Math.round((rec.correct / rec.attempts) * 100) : 0;
    let status: SkillStatus = 'unseen';
    if (rec.attempts > 0 || seen > 0) {
      if (rec.attempts >= 4 && accuracy >= 80) status = 'strong';
      else if (rec.attempts >= 2 && accuracy >= 50) status = 'ok';
      else status = 'weak';
    }
    return { theme, attempts: rec.attempts, correct: rec.correct, accuracy, puzzlesSeen: seen, puzzlesMastered: mastered, status };
  });
}

/** The theme most worth practising next (weak first, then unseen, then ok). */
export function weakestTheme(rows: SkillRow[]): SkillRow | null {
  const rank = (s: SkillStatus): number => s === 'weak' ? 0 : s === 'ok' ? 1 : s === 'unseen' ? 2 : 3;
  const sorted = [...rows].sort((a, b) => rank(a.status) - rank(b.status) || (a.attempts - b.attempts));
  return sorted[0] ?? null;
}

/** Rough playing-strength estimate from the puzzle-rating scale (internal only). */
export function estimatePlayingElo(puzzleRating: number): number {
  return Math.max(400, Math.round((puzzleRating - 150) / 25) * 25);
}

export function levelBandFor(rating: number): 1 | 2 | 3 {
  if (rating < 975) return 1;
  if (1275 > rating) return 2;
  return 3;
}

export function levelLabel(rating: number): string {
  if (rating < 850) return 'Just starting';
  if (rating < 1050) return 'Beginner';
  if (rating < 1250) return 'Improving';
  if (rating < 1450) return 'Tactical';
  return 'Strong';
}

// ── Adaptive placement ("find my level") ────────────────────────────────────

export const PLACEMENT_QUESTIONS = 6;

/** Staircase update: correct → up by ~12% (min 80), wrong → down by the same. */
export function adjustEstimate(est: number, correct: boolean): number {
  const step = Math.max(80, Math.round(est * 0.12));
  const next = est + (correct ? step : -step);
  return Math.max(550, Math.min(1800, next));
}

/** Pick the unasked puzzle whose difficulty is closest to the current estimate. */
export function pickQuestion(est: number, asked: Set<string>): Puzzle | null {
  const d = difficultyMap();
  let bestD = Infinity;
  const cands: Puzzle[] = [];
  for (const p of PUZZLES) {
    if (asked.has(p.id)) continue;
    const dist = Math.abs((d.get(p.id) ?? 1100) - est);
    if (dist < bestD - 0.5) { bestD = dist; cands.length = 0; cands.push(p); }
    else if (Math.abs(dist - bestD) <= 0.5) cands.push(p);
  }
  return cands.length ? cands[Math.floor(Math.random() * cands.length)] : null;
}

/** The final rating after the staircase (rounded to the nearest 10). */
export function finalPlacementRating(est: number): number {
  return Math.round(est / 10) * 10;
}
