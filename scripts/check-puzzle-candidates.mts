// Validate candidate puzzles before adding them to the curriculum.
import { Chess } from 'chess.js';

interface Cand { id: string; band: 1 | 2 | 3; theme: string; fen: string; answer: string; teaching: string }

const cands: Cand[] = [
  // mate in 1 (band 1)
  { id: 'm1-queen-backrank', band: 1, theme: 'mate1', fen: '6k1/5ppp/8/8/8/8/8/4Q2K w - - 0 1', answer: 'e1e8',
    teaching: 'The queen lands on the back rank — the trapped king has no escape square.' },
  { id: 'm1-rook-backrank', band: 1, theme: 'mate1', fen: '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', answer: 'a1a8',
    teaching: 'Rook to the back rank: the king is boxed in by its own pawns.' },
  { id: 'm1-queen-kiss', band: 1, theme: 'mate1', fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', answer: 'g6g7',
    teaching: 'The king protects the queen — a queen next to the enemy king is mate.' },
  // hanging (band 1)
  { id: 'h-bishop-taken', band: 1, theme: 'hanging', fen: '4k3/8/8/8/8/3b4/4P3/4K3 w - - 0 1', answer: 'e2d3',
    teaching: 'The bishop on d3 is undefended — the pawn takes it for free.' },
  { id: 'h-rook-takes-knight', band: 1, theme: 'hanging', fen: '4k3/8/8/3n4/8/8/8/3R3K w - - 0 1', answer: 'd1d5',
    teaching: 'The knight on d5 is attacked by the rook and defended by nothing.' },
  { id: 'h-pawn-takes-knight', band: 1, theme: 'hanging', fen: '4k3/8/8/8/8/4n3/3P4/4K3 w - - 0 1', answer: 'd2e3',
    teaching: 'Pawns capture diagonally — the knight on e3 is simply lost.' },
  // forks (band 2)
  { id: 'f-knight-fork-rook', band: 2, theme: 'fork', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', answer: 'd5c7',
    teaching: 'The knight jumps to c7 — it checks the king and attacks the rook at once.' },
  { id: 'f-queen-fork-king-rook', band: 2, theme: 'fork', fen: '4k3/8/8/8/8/8/8/3QK3 w - - 0 1', answer: 'd1d8',
    teaching: 'The queen attacks the king and the whole back rank — fork by check.' },
  // discovered / skewer (band 3-ish)
  { id: 'd-rook-discovered-check', band: 3, theme: 'discovered', fen: '4k3/8/8/4N3/8/8/8/4R2K w - - 0 1', answer: 'e5d3',
    teaching: 'The knight steps out of the rook’s way — discovered check from the e-file.' },
  { id: 's-bishop-skewer', band: 2, theme: 'skewer', fen: '8/8/5r2/4k3/8/8/8/2B4K w - - 0 1', answer: 'c1b2',
    teaching: 'Check the king; when it moves off the diagonal, the rook behind it falls.' },
  // endgame (band 3)
  { id: 'e-king-in-front', band: 3, theme: 'endgame', fen: '8/5k2/8/8/8/8/4P3/4K3 w - - 0 1', answer: 'e1f2',
    teaching: 'The king leads the way: stand beside the pawn, not behind it.' },
];

let bad = 0;
for (const c of cands) {
  let err = '';
  let c2: Chess;
  try { c2 = new Chess(c.fen); } catch (e: any) { err = 'bad fen: ' + e.message; }
  if (!err && c2!.isGameOver()) err = 'position is game over';
  if (!err) {
    const app = new Chess(c.fen);
    try {
      const mv = app.move({ from: c.answer.slice(0, 2), to: c.answer.slice(2, 4), promotion: (c.answer[4] as any) });
      if (!mv) err = 'answer illegal';
      if (c.theme === 'mate1' && !app.isCheckmate()) err = 'mate1 answer is not checkmate';
      if (c.theme === 'skewer' && !app.inCheck()) err = 'skewer answer gives no check';
    } catch (e: any) { err = 'answer throws: ' + e.message.slice(0, 60); }
  }
  if (err) { bad++; console.log('BAD', c.id, '-', err); } else console.log('ok ', c.id);
}
console.log(bad === 0 ? 'ALL CANDIDATES VALID' : bad + ' INVALID');
