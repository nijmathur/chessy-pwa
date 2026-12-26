// Spaced-repetition scheduler — FSRS-inspired stability/difficulty model.
//
// Each card tracks STABILITY (days until recall probability drops to ~90%),
// DIFFICULTY (how hard this item is for this learner) and the last review
// time. The next interval is derived from stability, stability grows on
// every successful recall and shrinks after a lapse — the core idea of the
// FSRS algorithm (open source, Kravchenko & Ye), with closed-form
// coefficients that need no training.
//
// Cards created by older builds (no stability/difficulty) are migrated on
// the fly from their `stage`.

export interface Card {
  id: string;              // unique, e.g. "blunder:game123:17e2"
  kind: 'blunder' | 'puzzle' | 'mate' | 'lesson';
  /** Proficiency level 0..5 (kept for mastery display + legacy migration) */
  stage: number;
  /** Legacy ease factor (unused by the new scheduler; kept for old cards) */
  ease: number;
  /** Date.now() when the card should next be shown */
  due: number;
  correctStreak: number;
  reps: number;
  lapses: number;
  // ── FSRS-style memory state ─────────────────────────────────────────────────
  stability?: number;      // days until recall probability ~90%
  difficulty?: number;     // 1 (easy for me) … 10 (very hard for me)
  lastReview?: number;     // Date.now() of the last grading
}

const DAY = 86_400_000;

/** Days->stability seed per stage, for legacy cards. */
export const STAGE_INTERVALS_DAYS = [0, 1, 3, 7, 16, 35] as const;
const STAGE_STABILITY = [0.6, 2, 4, 8, 16, 32];

/** Initial stability for a brand-new card answered correctly. */
export const INITIAL_STABILITY = 2;
/** Target recall probability used to compute the next interval. */
export const DESIRED_RETENTION = 0.9;

export function newCard(id: string, kind: Card['kind'], now = Date.now()): Card {
  return {
    id, kind, stage: 0, ease: 2.5, due: now,
    correctStreak: 0, reps: 0, lapses: 0,
    stability: 0.1, difficulty: 5, lastReview: now,
  };
}

export function isDue(card: Card, now = Date.now()): boolean {
  return card.due <= now;
}

/** FSRS-style retrievability after `t` days with stability `s`. */
export function retrievability(tDays: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + (tDays / (9 * stability)), -1);
}

/** Interval in days needed for the target retention, from (possibly new) stability. */
export function intervalDays(stability: number, retention = DESIRED_RETENTION): number {
  // Inverse of retrievability(): I = 9*S*(1/R - 1) — fractional so growth is visible
  return Math.max(0.25, 9 * stability * (1 / retention - 1));
}

/**
 * Grade a card: true = recalled/solved correctly.
 * Returns a NEW card object (never mutates).
 */
export function grade(card: Card, correct: boolean, now = Date.now()): Card {
  const stability = card.stability ?? STAGE_STABILITY[Math.min(card.stage, 5)] ?? 1;
  const difficulty = card.difficulty ?? 5;
  const lastReview = card.lastReview ?? card.due ?? now;
  const elapsedDays = Math.max(0, (now - lastReview) / DAY);

  const next: Card = { ...card, reps: card.reps + 1, lastReview: now };

  if (!correct) {
    next.lapses = card.lapses + 1;
    next.correctStreak = 0;
    next.stage = 0;
    next.ease = Math.max(1.3, card.ease - 0.2);
    // Lapse: stability shrinks (but never below a floor), difficulty rises
    next.stability = Math.max(0.4, stability * 0.3);
    next.difficulty = Math.min(10, difficulty + 0.8);
    next.due = now;               // re-show within the same session
    return next;
  }

  next.correctStreak = card.correctStreak + 1;
  next.stage = Math.min(5, card.stage + 1);
  next.ease = Math.min(3.0, card.ease + 0.05);

  const r = retrievability(elapsedDays, stability);
  // Success growth: larger when recall was weak (r < 1), damped by difficulty
  const gain = 1 + 1.6 * (1 - r) * (10 - difficulty) / 6;
  next.stability = Math.min(365, Math.max(INITIAL_STABILITY, stability * gain));
  next.difficulty = Math.max(1, difficulty - 0.1);
  next.due = now + intervalDays(next.stability) * DAY;
  return next;
}

/** Pick the due cards for a session, oldest-due first, capped. */
export function pickDue(cards: Card[], cap: number, now = Date.now()): Card[] {
  return cards
    .filter(c => isDue(c, now))
    .sort((a, b) => a.due - b.due)
    .slice(0, cap);
}
