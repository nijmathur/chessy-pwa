// Spaced-repetition, lite-but-honest: an SM-2-style interval ladder with
// ease adjustment, stored as plain objects (no scheduler daemon needed —
// cards carry their own next-due timestamp).
//
// Deliberately simpler than full FSRS (Phase 3 upgrade path) but a real
// scheduler, not theatre: failing resets, success grows the interval by
// ease, and ease drifts down when you fail and up when you breeze through.

export interface Card {
  id: string;              // unique, e.g. "blunder:game123:17e2"
  kind: 'blunder' | 'puzzle' | 'mate' | 'lesson';
  /** Interval ladder state */
  stage: number;           // 0 = new/learning, 1..5 = increasing intervals
  ease: number;            // multiplier, starts 2.5, clamped [1.3, 3.0]
  due: number;             // Date.now() when the card should next be shown
  /** Stats */
  correctStreak: number;
  reps: number;
  lapses: number;
}

/** Interval per stage, in days. Learning → weeks → months. */
export const STAGE_INTERVALS_DAYS = [0, 1, 3, 7, 16, 35] as const;

export function newCard(id: string, kind: Card['kind'], now = Date.now()): Card {
  return { id, kind, stage: 0, ease: 2.5, due: now, correctStreak: 0, reps: 0, lapses: 0 };
}

export function isDue(card: Card, now = Date.now()): boolean {
  return card.due <= now;
}

/**
 * Grade a card's answer: true = recalled/solved correctly.
 * Mutates and returns a NEW card object.
 */
export function grade(card: Card, correct: boolean, now = Date.now()): Card {
  const next: Card = { ...card, reps: card.reps + 1 };
  if (!correct) {
    next.lapses = card.lapses + 1;
    next.correctStreak = 0;
    next.stage = 0;                       // back to learning
    next.ease = Math.max(1.3, card.ease - 0.2);
    next.due = now;                       // re-show within the same session
    return next;
  }
  next.correctStreak = card.correctStreak + 1;
  next.stage = Math.min(5, card.stage + 1);
  next.ease = Math.min(3.0, card.ease + 0.05);
  next.due = now + Math.round(STAGE_INTERVALS_DAYS[next.stage] * 86_400_000);
  return next;
}

/** Pick the due cards for a session, oldest-due first, capped. */
export function pickDue(cards: Card[], cap: number, now = Date.now()): Card[] {
  return cards
    .filter(c => isDue(c, now))
    .sort((a, b) => a.due - b.due)
    .slice(0, cap);
}
