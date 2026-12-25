import { describe, it, expect } from 'vitest';
import { parseBestScore, parseBestMove, winPercentForMover } from './stockfishClient';
import { cpToWinPercent } from './winprob';

describe('parseBestScore (UCI line parsing)', () => {
  it('takes the LAST info line and reads mover-relative cp', () => {
    const lines = [
      'info depth 1 score cp 12 nodes 100',
      'info depth 12 seldepth 15 multipv 1 score cp -45 nodes 50000 nps 900000',
      'bestmove e2e4',
    ];
    expect(parseBestScore(lines)).toEqual({ cp: -45, depth: 12 });
  });

  it('converts mate scores to ±90_000', () => {
    expect(parseBestScore(['info depth 8 score mate 3', 'bestmove a7a8']).cp).toBe(90_000);
    expect(parseBestScore(['info depth 8 score mate -2', 'bestmove h1h2']).cp).toBe(-90_000);
  });

  it('handles empty output', () => {
    expect(parseBestScore([])).toEqual({ cp: 0, depth: 0 });
  });
});

describe('parseBestMove', () => {
  it('returns the move on the bestmove line', () => {
    expect(parseBestMove(['info depth 5 cp 10', 'bestmove g1f3 ponder e7e5'])).toBe('g1f3');
    expect(parseBestMove(['bestmove e7e8q'])).toBe('e7e8q');
    expect(parseBestMove([])).toBeNull();
  });
});

describe('winPercentForMover (sign handling)', () => {
  it('+150 cp for the mover ≈ same as white-view conversion', () => {
    expect(winPercentForMover(150)).toBeCloseTo(cpToWinPercent(150), 5);
  });
  it('negative cp for the mover mirrors the curve', () => {
    expect(winPercentForMover(-150)).toBeCloseTo(100 - cpToWinPercent(150), 5);
  });
  it('0 cp → 50 either way', () => {
    expect(winPercentForMover(0)).toBe(50);
  });
});
