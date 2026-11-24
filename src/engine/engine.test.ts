import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { evaluate } from './evaluate';
import { minimax, MATE_SCORE, type SearchContext, type TTEntry } from './minimax';
import { computeAiMove } from './ai';

describe('evaluate', () => {
  it('scores the starting position as symmetric (0)', () => {
    expect(evaluate(new Chess())).toBe(0);
  });

  it('gives a positive score when White is up material and negative when Black is up', () => {
    const whiteUp = new Chess('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const blackUp = new Chess('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1');
    expect(evaluate(whiteUp)).toBeGreaterThan(700);
    expect(evaluate(blackUp)).toBeLessThan(-700);
  });
});

describe('minimax & quiescence', () => {
  it('detects checkmate reached at depth 0 via quiescence check handling', () => {
    // Black is checkmated on a8 (h8 king, a8 rook, h6 king)
    const mated = new Chess('R6k/8/7K/8/8/8/8/8 b - - 0 1');
    expect(minimax(mated, 0, -999_999, 999_999, false)).toBe(MATE_SCORE);
  });

  it('scores stalemate and insufficient material as 0', () => {
    const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(minimax(stalemate, 2, -999_999, 999_999, false)).toBe(0);

    const kvk = new Chess('8/8/4k3/8/8/4K3/8/8 w - - 0 1');
    expect(minimax(kvk, 2, -999_999, 999_999, true)).toBe(0);
  });

  it('avoids the horizon effect on recaptures via quiescence search', () => {
    // White queen on d1 just took a pawn on d5, which is defended by Black's queen on d8.
    // Static eval alone would think White is up a pawn; quiescence sees Qxd5 winning the queen.
    const chess = new Chess('3qk3/8/8/3Q4/8/8/8/4K3 b - - 0 1');
    const score = minimax(chess, 0, -999_999, 999_999, false);
    expect(score).toBeLessThan(-700);
  });

  it('aborts search promptly when deadline has passed', () => {
    const chess = new Chess();
    const ctx: SearchContext = {
      deadline: Date.now() - 1,
      aborted: false,
      nodes: 1023, // trigger check on first call
      tt: new Map<string, TTEntry>(),
    };
    minimax(chess, 4, -999_999, 999_999, true, ctx);
    expect(ctx.aborted).toBe(true);
  });

  it('populates the transposition table and matches uncached search', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';
    const noTt = minimax(new Chess(fen), 2, -999_999, 999_999, false);
    const ctx: SearchContext = { aborted: false, nodes: 0, tt: new Map() };
    const withTt = minimax(new Chess(fen), 2, -999_999, 999_999, false, ctx);
    expect(withTt).toBe(noTt);
    expect(ctx.tt!.size).toBeGreaterThan(0);
  });
});

describe('computeAiMove', () => {
  it('finds checkmate in 1 reliably', () => {
    const fen = '7k/R7/7K/8/8/8/8/8 w - - 0 1';
    expect(computeAiMove(fen, 'Medium', 'w')).toBe('a7a8');
  });

  it('returns null when no legal moves exist', () => {
    const mated = 'R6k/8/7K/8/8/8/8/8 b - - 0 1';
    expect(computeAiMove(mated, 'Medium', 'b')).toBeNull();
  });

  it('stays within a reasonable bound of the time budget', () => {
    const start = Date.now();
    const move = computeAiMove(
      'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7',
      'Medium',
      'w',
    );
    const elapsed = Date.now() - start;
    expect(move).toBeTruthy();
    // Medium budget is 700ms; internal deadline checks prevent huge overruns
    expect(elapsed).toBeLessThan(1200);
  });
});
