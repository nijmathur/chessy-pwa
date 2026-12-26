import { PUZZLES, type Puzzle } from './puzzles';

/**
 * The training path: a small skill tree over the puzzle library.
 * Steps are ordered sets of puzzles grouped by motif; a step unlocks
 * once its prerequisites are mastered (every puzzle in the step has
 * reached stage >= MASTERY_STAGE through spaced repetition).
 */

export interface Step {
  id: string;
  track: 1 | 2 | 3;
  title: string;
  description: string;
  puzzleIds: string[];
  prerequisites: string[];
}

export const MASTERY_STAGE = 2;

export const TRACK_TITLES: Record<number, string> = {
  1: 'T1 · See it — mates & free pieces',
  2: 'T2 · Tactics — forks, pins, skewers',
  3: 'T3 · Depth — discoveries & endgame',
};

export const STEPS: Step[] = [
  {
    id: 't1-mates', track: 1,
    title: 'Mate in 1',
    description: 'Spot the finishing move: every position is mate in one.',
    puzzleIds: [
      'm1-back-rank', 'm1-rook-ladder', 'm1-queen-support', 'm1-smother',
      'm1-queen-backrank', 'm1-rook-backrank', 'm1-queen-kiss',
      'm1-rook-knight-help', 'm1-queen-open-file', 'm1-scholars', 'm1-corner-queen', 'm1-ladder-two-rooks', 'm1-queen-backrank-c8',
    ],
    prerequisites: [],
  },
  {
    id: 't1-hanging', track: 1,
    title: 'Free pieces',
    description: 'Take what the opponent left undefended.',
    puzzleIds: [
      'h-pawn-take', 'h-knight-pawn', 'h-rook-file', 'h-bishop-taken',
      'h-rook-takes-knight', 'h-pawn-takes-knight', 'h-king-takes-queen',
      'h-bishop-takes-rook',
    ],
    prerequisites: [],
  },
  {
    id: 't2-forks', track: 2,
    title: 'Forks',
    description: 'One move attacks two things at once.',
    puzzleIds: ['f-family', 'f-pawn-fork', 'f-queen-fork', 'f-knight-fork-rook', 's-rook-check-queen', 'f-knight-fork-king-rook', 'f-bishop-fork-king-rook', 'f-pawn-fork-king-queen', 'f-queen-check-fork-rook', 'f-knight-fork-queen-rook', 'f-bishop-fork-king-queen'],
    prerequisites: ['t1-hanging'],
  },
  {
    id: 't2-pins-skewers', track: 2,
    title: 'Pins & skewers',
    description: 'Line pieces: pin the front, skewer the back.',
    puzzleIds: ['p-bishop-pin', 's-bishop-skewer', 'p-rook-pin', 's-rook-file-skewer', 's-bishop-diagonal-skewer'],
    prerequisites: ['t1-hanging'],
  },
  {
    id: 't3-discovered', track: 3,
    title: 'Discovered attacks',
    description: 'Move one piece and unleash the one behind it.',
    puzzleIds: ['d-rook-discovered', 'd-rook-discovered-check', 'd-queen-discovered', 'd-bishop-discovered-knight'],
    prerequisites: ['t2-forks'],
  },
  {
    id: 't3-endgames', track: 3,
    title: 'Endgame technique',
    description: 'Cut-off, opposition, pawn races — the clinical finishes.',
    puzzleIds: ['e-rook-cut', 'e-king-approach', 'e-king-in-front', 'e-pawn-race', 'e-rook-cut-4th', 'e-rook-7th', 'e-rook-behind-pawn', 'e-promote', 'e-pawn-race-push'],
    prerequisites: ['t3-discovered'],
  },
];

export function stepById(id: string): Step | undefined {
  return STEPS.find(s => s.id === id);
}

export function stepPuzzles(step: Step): Puzzle[] {
  const byId = new Map(PUZZLES.map(p => [p.id, p]));
  return step.puzzleIds.map(id => byId.get(id)).filter((p): p is Puzzle => !!p);
}

/** Mastered = every puzzle in the step has been solved correctly at least twice in SRS. */
export function isStepMastered(step: Step, cards: { id: string; stage: number }[]): boolean {
  const stageById = new Map<string, number>();
  for (const c of cards) {
    if (c.id.startsWith('puzzle:')) stageById.set(c.id.slice(7), c.stage);
  }
  return step.puzzleIds.every(id => (stageById.get(id) ?? 0) >= MASTERY_STAGE);
}

export type StepStatus = 'mastered' | 'available' | 'locked';

export function stepStatus(step: Step, cards: { id: string; stage: number }[]): StepStatus {
  if (isStepMastered(step, cards)) return 'mastered';
  for (const pre of step.prerequisites) {
    const p = stepById(pre);
    if (p && !isStepMastered(p, cards)) return 'locked';
  }
  return 'available';
}
