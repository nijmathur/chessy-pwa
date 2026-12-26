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
  // ── Added set 2: scholar's mate, free pieces, discovered, endgames ─────────
  {
    id: 'm1-rook-knight-help', band: 1, theme: 'mate1',
    fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1',
    answer: 'h1h8', teaching: 'The king covers the escape squares — the rook mates on the back rank.',
  },
  {
    id: 'm1-queen-open-file', band: 1, theme: 'mate1',
    fen: '6k1/5ppp/8/8/8/8/5PPP/2Q3K1 w - - 0 1',
    answer: 'c1c8', teaching: 'Queen to the eighth: the back rank is the king’s prison.',
  },
  {
    id: 'm1-scholars', band: 1, theme: 'mate1',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    answer: 'h5f7', teaching: 'Scholar’s mate: the queen and bishop aim at f7 — the weakest square.',
  },
  {
    id: 'h-king-takes-queen', band: 1, theme: 'hanging',
    fen: '4k3/8/8/8/8/8/4q3/4K3 w - - 0 1',
    answer: 'e1e2', teaching: 'The enemy queen sits right next to your king, undefended — take it.',
  },
  {
    id: 'h-bishop-takes-rook', band: 1, theme: 'hanging',
    fen: '4k3/8/7r/8/8/8/8/2B1K3 w - - 0 1',
    answer: 'c1h6', teaching: 'The bishop’s long diagonal leads straight to an undefended rook.',
  },
  {
    id: 'd-queen-discovered', band: 3, theme: 'discovered',
    fen: '4k3/8/8/8/8/8/4R3/4Q2K w - - 0 1',
    answer: 'e2d2', teaching: 'The rook steps aside and discovers the queen’s check along the e-file.',
  },
  {
    id: 'e-pawn-race', band: 3, theme: 'endgame',
    fen: '8/8/8/8/3k4/8/3P4/3K4 w - - 0 1',
    answer: 'd1c2', teaching: 'Keep your king beside the pawn — the king is the strongest piece in a pawn endgame.',
  },
  {
    id: 'e-rook-cut-4th', band: 3, theme: 'endgame',
    fen: '8/8/8/8/4k3/8/8/R3K3 w - - 0 1',
    answer: 'a1a4', teaching: 'The rook checks and cuts the king off on the fourth rank — box it toward the edge.',
  },
  // ── Added set 5: queen/knight/bishop forks, diagonal skewer, back-rank
  //    queen mate, pawn-race push ───────────────────────────────────────────────
  {
    id: 'f-queen-check-fork-rook', band: 2, theme: 'fork',
    fen: 'r3k3/8/8/8/8/8/8/3QK3 w - - 0 1',
    answer: 'd1a4', teaching: 'Qa4+ checks the king down the long diagonal and hits the rook on a8 — check and fork in one move.',
  },
  {
    id: 'f-knight-fork-queen-rook', band: 2, theme: 'fork',
    fen: '3qk2r/8/8/4N3/8/8/8/6K1 w - - 0 1',
    answer: 'e5f7', teaching: 'Nf7 attacks the queen on d8 and the rook on h8 at once — a knight in the middle of the board is a fork machine.',
  },
  {
    id: 'f-bishop-fork-king-queen', band: 2, theme: 'fork',
    fen: '4k3/8/8/8/q1B5/8/8/6K1 w - - 0 1',
    answer: 'c4b5', teaching: 'Bb5+ checks the king and attacks the queen on a4 — the bishop forks both along separate diagonals.',
  },
  {
    id: 's-bishop-diagonal-skewer', band: 2, theme: 'skewer',
    fen: '7r/8/8/4k3/8/B7/8/6K1 w - - 0 1',
    answer: 'a3b2', teaching: 'Bb2+ checks the king on e5 and lines up the rook on h8 behind it — when the king moves, the rook is taken.',
  },
  {
    id: 'm1-queen-backrank-c8', band: 1, theme: 'mate1',
    fen: '6k1/5ppp/8/8/8/8/8/2Q3K1 w - - 0 1',
    answer: 'c1c8', teaching: 'Queen to the eighth rank — the king is trapped behind its own pawns with no escape square.',
  },
  {
    id: 'e-pawn-race-push', band: 3, theme: 'endgame',
    fen: '7k/8/P7/8/7p/8/8/6K1 w - - 0 1',
    answer: 'a6a7', teaching: 'The pawn race: push a7 and you queen in two moves — first to promote wins.',
  },
  // ── Added set 3: more tactics + classic endgame ideas ───────────────────────
  {
    id: 'f-knight-fork-king-rook', band: 2, theme: 'fork',
    fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1',
    answer: 'b5c7', teaching: 'A knight on c7 checks the king and hits the rook — fork with tempo and you win the exchange.',
  },
  {
    id: 'p-rook-pin', band: 2, theme: 'pin',
    fen: '3k4/8/8/3b4/8/8/8/3RK3 w - - 0 1',
    answer: 'd1d5', teaching: 'The bishop is pinned to its king on the d-file — it cannot run, so take it.',
  },
  {
    id: 'd-bishop-discovered-knight', band: 3, theme: 'discovered',
    fen: '7k/8/8/8/8/2N5/1B6/6K1 w - - 0 1',
    answer: 'c3e4', teaching: "Move the knight out of the bishop's diagonal and the bishop gives discovered check on the long diagonal.",
  },
  {
    id: 'e-rook-7th', band: 3, theme: 'endgame',
    fen: '6k1/5ppp/8/8/8/8/8/2R3K1 w - - 0 1',
    answer: 'c1c7', teaching: 'Rooks belong on the seventh rank — from c7 the rook attacks both f7 and g7.',
  },
  // ── Added set 4: corner mate, ladder mate, bishop fork, pawn fork,
  //    file skewer, king opposition ──────────────────────────────────────────
  {
    id: 'm1-corner-queen', band: 1, theme: 'mate1',
    fen: '6k1/8/6K1/8/8/8/1Q6/8 w - - 0 1',
    answer: 'b2g7', teaching: 'Queen next to the king, protected by your king: the classic corner mate in one.',
  },
  {
    id: 'm1-ladder-two-rooks', band: 1, theme: 'mate1',
    fen: '7k/R7/8/8/8/8/8/1R5K w - - 0 1',
    answer: 'b1b8', teaching: 'Ladder mate: one rook covers the seventh rank, the other delivers mate on the eighth.',
  },
  {
    id: 'f-bishop-fork-king-rook', band: 2, theme: 'fork',
    fen: '4k3/8/r7/8/2B5/8/8/4K3 w - - 0 1',
    answer: 'c4b5', teaching: 'Bb5+ checks the king and hits the rook on a6 — the bishop forks both at once.',
  },
  {
    id: 'f-pawn-fork-king-queen', band: 2, theme: 'fork',
    fen: '8/8/4k1q1/8/5P2/8/8/7K w - - 0 1',
    answer: 'f4f5', teaching: 'A pawn check can fork too: f5+ hits the king on e6 and the queen on g6.',
  },
  {
    id: 's-rook-file-skewer', band: 2, theme: 'skewer',
    fen: '3r4/8/3k4/8/8/8/8/R3K3 w - - 0 1',
    answer: 'a1d1', teaching: 'Check along the file: when the king steps aside, the rook behind it is hanging — a skewer.',
  },
  {
    id: 'e-promote', band: 3, theme: 'endgame',
    fen: '6k1/1P6/8/8/8/8/8/6K1 w - - 0 1',
    answer: 'b7b8q', teaching: 'Push the pawn to the eighth rank and promote — a new queen decides the endgame.',
  },
  {
    id: 'e-rook-behind-pawn', band: 3, theme: 'endgame',
    fen: 'R7/5k2/8/8/8/8/1p4K1/8 w - - 0 1',
    answer: 'a8b8', teaching: 'Put the rook behind the passed pawn — from behind it controls every promotion square.',
  },
];

/** All puzzles of a band, shuffled. */
export function puzzlesForBand(band: number): Puzzle[] {
  return PUZZLES.filter(p => p.band === band);
}

/** Themes covered by the set. */
export const THEMES = [...new Set(PUZZLES.map(p => p.theme))];
