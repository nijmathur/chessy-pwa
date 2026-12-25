// Build a review-test archive from the tutor PGN.
import { Chess } from 'chess.js';
import { writeFileSync } from 'node:fs';

const san = 'd4 Nc6 Nf3 Nf6 Nc3 d5 e4 Nxe4 Nxe4 dxe4 Ne5 Bf5 Nxc6 bxc6 h4 e6 Be2 Bb4+ c3 Bd6 f3 O-O Bg5 Bg3+ Kd2 Qd5 Rh3 Bxh3 fxe4 Qxe4 Bf3 Bf4+'.split(' ');
const c = new Chess();
const fensBefore: string[] = [], uciMoves: string[] = [], sanMoves: string[] = [];
for (const m of san) {
  fensBefore.push(c.fen());
  const mv = c.move(m);
  uciMoves.push(mv.from + mv.to + (mv.promotion ?? ''));
  sanMoves.push(mv.san);
}
const game = { id: 'test-review-1', date: Date.now(), fensBefore, uciMoves, sanMoves, playerColor: 'w', difficulty: 'Medium', result: '*' };
writeFileSync('/opt/data/cache/scratch/review-test-game.json', JSON.stringify(game));
console.log('archive written:', fensBefore.length, 'plies');
