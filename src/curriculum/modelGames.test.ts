import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { MODEL_GAMES } from './modelGames';

describe('model games data integrity', () => {
  for (const game of MODEL_GAMES) {
    it(`${game.id}: every SAN move is legal from the start position`, () => {
      const c = new Chess();
      for (const m of game.moves) {
        expect(() => c.move(m.san), `${game.id}: ${m.san}`).not.toThrow();
      }
    });

    it(`${game.id}: ends in checkmate and has comments`, () => {
      const c = new Chess();
      for (const m of game.moves) c.move(m.san);
      expect(c.isCheckmate(), `${game.id} should end with mate`).toBe(true);
      expect(game.moves.filter(m => m.comment).length).toBeGreaterThan(3);
    });
  }

  it('game ids are unique', () => {
    const ids = MODEL_GAMES.map(g => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
