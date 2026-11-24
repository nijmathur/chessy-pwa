import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { LESSONS } from './lessons';
import { STRATEGIES } from './strategies';

describe('STRATEGIES integrity', () => {
  it('every strategy has a valid, playable non-terminal FEN', () => {
    for (const s of STRATEGIES) {
      const chess = new Chess(s.thematicFen);
      expect(chess.isGameOver(), `Strategy "${s.id}" starts in game-over state`).toBe(false);
      expect(chess.moves().length, `Strategy "${s.id}" has no legal moves`).toBeGreaterThan(0);
    }
  });

  it('The Opposition strategy remains playable after taking direct opposition', () => {
    const opp = STRATEGIES.find(s => s.id === 'opposition')!;
    const chess = new Chess(opp.thematicFen);
    const move = chess.move({ from: 'e4', to: 'e5' });
    expect(move).toBeTruthy();
    expect(chess.isGameOver()).toBe(false);
  });
});

describe('LESSONS integrity', () => {
  it('every lesson has valid FEN(s), valid focus square, and legal task answers', () => {
    for (const lesson of LESSONS) {
      expect(lesson.desc.toLowerCase()).not.toContain('green dot');
      expect(lesson.desc.toLowerCase()).not.toContain('green square');

      if (lesson.kind === 'explore') {
        expect(lesson.fen).toBeTruthy();
        const chess = new Chess(lesson.fen!);
        if (lesson.focus) {
          const moves = chess.moves({ verbose: true, square: lesson.focus as any });
          expect(moves.length, `Explore lesson "${lesson.title}" focus ${lesson.focus} has no moves`).toBeGreaterThan(0);
        }
      } else {
        expect(lesson.variants?.length).toBeGreaterThan(0);
        for (const v of lesson.variants!) {
          const chess = new Chess(v.fen);
          const legal = chess.moves({ verbose: true });
          const match = legal.find(
            m => m.from === v.answer.slice(0, 2) && m.to === v.answer.slice(2, 4),
          );
          expect(match, `Task "${lesson.title}" answer ${v.answer} is illegal in ${v.fen}`).toBeTruthy();
        }
      }
    }
  });
});
