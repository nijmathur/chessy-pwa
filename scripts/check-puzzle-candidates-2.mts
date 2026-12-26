// Validate candidate puzzles (round 2) before adding them.
import { Chess } from 'chess.js';

interface Cand { id: string; band: 1 | 2 | 3; theme: string; fen: string; answer: string; teaching: string }

const cands: Cand[] = [
  // mate in 1
  { id: 'm1-rook-knight-help', band: 1, theme: 'mate1', fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', answer: 'h1h8',
    teaching: 'The king covers the escape squares — the rook mates on the back rank.' },
  { id: 'm1-queen-open-file', band: 1, theme: 'mate1', fen: '6k1/5ppp/8/8/8/8/5PPP/2Q3K1 w - - 0 1', answer: 'c1c8',
    teaching: 'Queen to the eighth: the back rank is the king’s prison.' },
  { id: 'm1-scholars', band: 1, theme: 'mate1', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', answer: 'h5f7',
    teaching: 'Scholar’s mate: the queen and bishop aim at f7 — the weakest square.' },
  // hanging pieces
  { id: 'h-king-takes-queen', band: 1, theme: 'hanging', fen: '4k3/8/8/8/8/8/4q3/4K3 w - - 0 1', answer: 'e1e2',
    teaching: 'The enemy queen sits right next to your king, undefended — take it.' },
  { id: 'h-bishop-takes-rook', band: 1, theme: 'hanging', fen: '4k3/8/7r/8/8/8/8/2B1K3 w - - 0 1', answer: 'c1h6',
    teaching: 'The bishop’s long diagonal leads straight to an undefended rook.' },
  // discovered attack
  { id: 'd-queen-discovered', band: 3, theme: 'discovered', fen: '4k3/8/8/8/8/8/4R3/4Q2K w - - 0 1', answer: 'e2d2',
    teaching: 'The rook steps aside and discovers the queen’s check along the e-file.' },
  // endgames
  { id: 'e-pawn-race', band: 3, theme: 'endgame', fen: '8/8/8/8/3k4/8/3P4/3K4 w - - 0 1', answer: 'd1c2',
    teaching: 'Keep your king beside the pawn — the king is the strongest piece in a pawn endgame.' },
  { id: 'e-rook-cut-4th', band: 3, theme: 'endgame', fen: '8/8/8/8/4k3/8/8/R3K3 w - - 0 1', answer: 'a1a4',
    teaching: 'The rook checks and cuts the king off on the fourth rank — box it toward the edge.' },
];

let bad = 0;
for (const c of cands) {
  let err = '';
  let p: Chess;
  try { p = new Chess(c.fen); } catch (e: any) { err = 'bad fen: ' + e.message; p = null as any; }
  if (!err && p.isGameOver()) err = 'position is game over';
  if (!err) {
    const app = new Chess(c.fen);
    try {
      const mv = app.move({ from: c.answer.slice(0, 2), to: c.answer.slice(2, 4), promotion: (c.answer[4] as any) });
      if (!mv) err = 'answer illegal';
      if (c.theme === 'mate1' && !app.isCheckmate()) err = 'mate1 answer is not checkmate';
      if ((c.theme === 'discovered' || c.theme === 'skewer') && !app.inCheck()) err = 'no check after answer';
    } catch (e: any) { err = 'answer throws: ' + e.message.slice(0, 60); }
  }
  if (err) { bad++; console.log('BAD', c.id, '-', err); } else console.log('ok ', c.id);
}
console.log(bad === 0 ? 'ALL CANDIDATES VALID' : bad + ' INVALID');
