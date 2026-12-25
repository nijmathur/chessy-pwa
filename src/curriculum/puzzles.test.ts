import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { PUZZLES, puzzlesForBand, THEMES } from './puzzles';
import { applyMove } from '../board/moveGuard';
import { attackersOn } from '../engine/explanations';

describe('puzzle data integrity', () => {
  it('every puzzle: FEN parses, is not game over, answer is legal via applyMove', () => {
    for (const p of PUZZLES) {
      const c = new Chess(p.fen);
      expect(c.isGameOver(), `${p.id}: position is game over`).toBe(false);
      expect(applyMove(new Chess(p.fen), {
        from: p.answer.slice(0, 2),
        to: p.answer.slice(2, 4),
        promotion: p.answer[4],
      }), `${p.id}: answer ${p.answer} must be legal`).not.toBeNull();
    }
  });

  it('mate-in-1 puzzles: the answer actually mates', () => {
    for (const p of PUZZLES.filter(x => x.theme === 'mate1')) {
      const c = new Chess(p.fen);
      const r = applyMove(c, {
        from: p.answer.slice(0, 2), to: p.answer.slice(2, 4), promotion: p.answer[4],
      });
      expect(r, `${p.id}: answer must apply`).not.toBeNull();
      expect(c.isCheckmate(), `${p.id}: answer must MATE`).toBe(true);
    }
  });

  it('theme checks: forks really fork, discoveries really discover, skewers check', () => {
    for (const p of PUZZLES) {
      if (p.theme === 'fork') {
        const c = new Chess(p.fen);
        const r = applyMove(c, { from: p.answer.slice(0, 2), to: p.answer.slice(2, 4), promotion: p.answer[4] });
        expect(r, p.id).not.toBeNull();
        expect(attackersOn(c, r!.to), `${p.id}: answer must attack 2+ pieces`).toBeGreaterThanOrEqual(2);
      }
      if (p.theme === 'discovered' || p.theme === 'skewer') {
        const c = new Chess(p.fen);
        applyMove(c, { from: p.answer.slice(0, 2), to: p.answer.slice(2, 4), promotion: p.answer[4] });
        expect(c.inCheck(), `${p.id}: answer must give check`).toBe(true);
      }
    }
  });

  it('unique ids, sensible bands, several themes', () => {
    const ids = PUZZLES.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(THEMES.length).toBeGreaterThanOrEqual(5);
    expect(puzzlesForBand(1).length).toBeGreaterThan(3);
    expect(puzzlesForBand(2).length).toBeGreaterThan(2);
    expect(puzzlesForBand(3).length).toBeGreaterThan(1);
  });
});
