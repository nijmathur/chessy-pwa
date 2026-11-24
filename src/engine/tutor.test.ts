import { describe, it, expect } from 'vitest';
import { analyzePlayerMove, describeBetterMove, analyzeAiMove } from './tutor';

describe('tutor fork & threat detection', () => {
  it('detects when the player plays a knight fork', () => {
    // Non-check fork: White knight b4->d5 forks Black rook on c7 and queen on e7
    const fen = '7k/2r1q3/8/8/1N6/8/8/7K w - - 0 20';
    const analysis = analyzePlayerMove(fen, 'b4d5', null, 0, 'w');
    expect(analysis.detail).toMatch(/fork/i);
  });

  it('describes a fork in describeBetterMove', () => {
    const fen = '7k/2r1q3/8/8/1N6/8/8/7K w - - 0 20';
    const text = describeBetterMove(fen, 'h1g1', 'b4d5');
    expect(text).toMatch(/fork/i);
  });

  it('detects when the AI plays a check combined with a fork', () => {
    // Black knight on b5 jumps to d4, giving check to White king on e2 and attacking White queen on c2
    const fen = '4k3/8/8/1n6/8/8/2Q1K3/8 b - - 0 20';
    const narrative = analyzeAiMove(fen, 'b5d4', 'b');
    expect(narrative.headline).toMatch(/check/i);
    expect(narrative.detail).toMatch(/fork/i);
  });

  it('detects when the AI plays a quiet fork', () => {
    const fen = '7k/8/8/1n6/8/8/2R1Q3/7K b - - 0 20';
    const narrative = analyzeAiMove(fen, 'b5d4', 'b');
    expect(narrative.headline).toMatch(/fork/i);
  });
});

describe('tutor opening tips use moveNumber', () => {
  it('shows early-queen opening tip on move 2', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    const analysis = analyzePlayerMove(fen, 'd1h5', null, 0, 'w');
    expect(analysis.detail).toMatch(/queen out early/i);
  });

  it('does NOT show opening tips late in the game (move 25)', () => {
    const fen = 'r3k2r/ppp2ppp/2n5/4p3/4P3/8/PPP2PPP/RNBQK2R w KQkq - 0 25';
    const analysis = analyzePlayerMove(fen, 'd1h5', null, 0, 'w');
    expect(analysis.detail).not.toMatch(/Opening tip/i);
    expect(analysis.detail).not.toMatch(/queen out early/i);
  });

  it('does NOT claim AI is developing in the opening on move 25', () => {
    const fen = 'rnbqk2r/ppp2ppp/8/4p3/4P3/8/PPP2PPP/R1BQK2R b KQkq - 0 25';
    const narrative = analyzeAiMove(fen, 'b8c6', 'b');
    expect(narrative.headline).not.toMatch(/developed/i);
  });
});
