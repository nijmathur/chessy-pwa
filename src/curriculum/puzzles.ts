/**
 * Curated puzzle sets for the training tracks (T2/T3).
 * Every puzzle: FEN + side to move + the correct move (UCI) + a teaching line.
 * Tests validate every entry (legal position, legal answer, mate answers mate).
 */

export interface Puzzle {
  id: string;
  band: 1 | 2 | 3;              // L1 / L2 / L3 difficulty
  theme: 'hanging' | 'mate1' | 'fork' | 'pin' | 'skewer' | 'discovered' | 'endgame';
  fen: string;
  answer: string;               // UCI of the correct move
  teaching: string;             // the habit / idea to remember
}

export const PUZZLES: Puzzle[] = [
  // ── Mate in 1 (band 1) ──────────────────────────────────────────────────────
  {
    id: 'm1-back-rank', band: 1, theme: 'mate1',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    answer: 'd1d8', teaching: 'When the king is trapped behind its own pawns, attack with a rook on the back rank.',
  },
  {
    id: 'm1-rook-ladder', band: 1, theme: 'mate1',
    fen: '7k/8/6K1/8/8/8/8/R7 w - - 0 1',
    answer: 'a1a8', teaching: 'Cut the king off on the last rank — the ladder mate starts here.',
  },
  {
    id: 'm1-queen-support', band: 1, theme: 'mate1',
    fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1',
    answer: 'f1f8', teaching: 'Queen mates on the edge square the king cannot escape to.',
  },
  {
    id: 'm1-smother', band: 1, theme: 'mate1',
    fen: '6rk/6pp/8/6N1/8/8/8/7K w - - 0 1',
    answer: 'g5f7', teaching: 'Smother mate: the knight jumps in — the king is buried behind its own pieces.',
  },

  // ── Hanging pieces (band 1) ─────────────────────────────────────────────────
  {
    id: 'h-pawn-take', band: 1, theme: 'hanging',
    fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
    answer: 'c3d5', teaching: 'The undefended queen falls to a simple capture — always check "is it defended?"',
  },
  {
    id: 'h-knight-pawn', band: 1, theme: 'hanging',
    fen: '4k3/8/3p4/4N3/8/8/8/4K3 b - - 0 1',
    answer: 'd6e5', teaching: 'A pawn attacks diagonally — the knight on e5 is worth a knight, take it.',
  },
  {
    id: 'h-rook-file', band: 1, theme: 'hanging',
    fen: '4k3/8/4r3/8/4P3/8/8/4K3 b - - 0 1',
    answer: 'e6e4', teaching: 'The undefended e4 pawn falls to the rook down the open e-file.',
  },

  // ── Forks (band 2) ──────────────────────────────────────────────────────────
  {
    id: 'f-family', band: 2, theme: 'fork',
    fen: 'r5k1/7r/8/8/4N3/8/8/4K3 w - - 0 1',
    answer: 'e4f6', teaching: 'The family fork: the knight checks the king and attacks the rook on h7 at once.',
  },
  {
    id: 'f-pawn-fork', band: 2, theme: 'fork',
    fen: '4k3/8/2n1r3/8/3PP3/8/8/4K3 w - - 0 1',
    answer: 'd4d5', teaching: 'Push the pawn — it attacks the knight on c6 AND the rook on e6, and the e4 pawn defends it.',
  },
  {
    id: 'f-queen-fork', band: 2, theme: 'fork',
    fen: 'r3k3/8/8/8/8/8/8/4K2Q w - - 0 1',
    answer: 'h1e4', teaching: 'The queen checks the king and attacks the rook on a8 — fork by check.',
  },

  // ── Pins (band 2) ───────────────────────────────────────────────────────────
  {
    id: 'p-bishop-pin', band: 2, theme: 'pin',
    fen: '2k5/1p6/8/8/8/8/4B3/4K3 w - - 0 1',
    answer: 'e2a6', teaching: 'Bishops pin along diagonals — line up enemy king and piece on one diagonal.',
  },

  // ── Skewers (band 2) ────────────────────────────────────────────────────────
  {
    id: 's-rook-check-queen', band: 2, theme: 'fork',
    fen: '4k3/8/8/8/8/8/3q4/4RK2 w - - 0 1',
    answer: 'e1e2', teaching: 'The rook checks the king and attacks the queen at the same time — a fork by check.',
  },

  // ── Discovered attack (band 3) ──────────────────────────────────────────────
  {
    id: 'd-rook-discovered', band: 3, theme: 'discovered',
    fen: '4k3/8/8/8/8/8/4N3/4R1K1 w - - 0 1',
    answer: 'e2d4', teaching: 'Moving the knight discovers the rook battery on the e-file — the rook hits e8 through it.',
  },

  // ── Endgame technique (band 3) ──────────────────────────────────────────────
  {
    id: 'e-rook-cut', band: 3, theme: 'endgame',
    fen: '8/8/8/8/8/8/k7/4K2R w - - 0 1',
    answer: 'h1h3', teaching: 'Cut the king off with the rook — box it away from the pawn promotion zone.',
  },
  {
    id: 'e-king-approach', band: 3, theme: 'endgame',
    fen: '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1',
    answer: 'e1d2', teaching: 'Opposition: approach the enemy king so your king faces theirs with the move.',
  },
  // ── Added set: more mates, hanging pieces, forks, discovered, skewer ───────
  {
    id: 'm1-queen-backrank', band: 1, theme: 'mate1',
    fen: '6k1/5ppp/8/8/8/8/8/4Q2K w - - 0 1',
    answer: 'e1e8', teaching: 'The queen lands on the back rank — the trapped king has no escape square.',
  },
  {
    id: 'm1-rook-backrank', band: 1, theme: 'mate1',
    fen: '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1',
    answer: 'a1a8', teaching: 'Rook to the back rank: the king is boxed in by its own pawns.',
  },
  {
    id: 'm1-queen-kiss', band: 1, theme: 'mate1',
    fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1',
    answer: 'g6g7', teaching: 'The king protects the queen — a queen next to the enemy king is mate.',
  },
  {
    id: 'h-bishop-taken', band: 1, theme: 'hanging',
    fen: '4k3/8/8/8/8/3b4/4P3/4K3 w - - 0 1',
    answer: 'e2d3', teaching: 'The bishop on d3 is undefended — the pawn takes it for free.',
  },
  {
    id: 'h-rook-takes-knight', band: 1, theme: 'hanging',
    fen: '4k3/8/8/3n4/8/8/8/3R3K w - - 0 1',
    answer: 'd1d5', teaching: 'The knight on d5 is attacked by the rook and defended by nothing.',
  },
  {
    id: 'h-pawn-takes-knight', band: 1, theme: 'hanging',
    fen: '4k3/8/8/8/8/4n3/3P4/4K3 w - - 0 1',
    answer: 'd2e3', teaching: 'Pawns capture diagonally — the knight on e3 is simply lost.',
  },
  {
    id: 'f-knight-fork-rook', band: 2, theme: 'fork',
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    answer: 'd5c7', teaching: 'The knight jumps to c7 — it checks the king and attacks the rook at once.',
  },
  {
    id: 'd-rook-discovered-check', band: 3, theme: 'discovered',
    fen: '4k3/8/8/4N3/8/8/8/4R2K w - - 0 1',
    answer: 'e5d3', teaching: 'The knight steps out of the rook’s way — discovered check from the e-file.',
  },
  {
    id: 's-bishop-skewer', band: 2, theme: 'skewer',
    fen: '8/8/5r2/4k3/8/8/8/2B4K w - - 0 1',
    answer: 'c1b2', teaching: 'Check the king; when it moves off the diagonal, the rook behind it falls.',
  },
  {
    id: 'e-king-in-front', band: 3, theme: 'endgame',
    fen: '8/5k2/8/8/8/8/4P3/4K3 w - - 0 1',
    answer: 'e1f2', teaching: 'The king leads the way: stand beside the pawn, not behind it.',
  },
];

/** All puzzles of a band, shuffled. */
export function puzzlesForBand(band: number): Puzzle[] {
  return PUZZLES.filter(p => p.band === band);
}

/** Themes covered by the set. */
export const THEMES = [...new Set(PUZZLES.map(p => p.theme))];
