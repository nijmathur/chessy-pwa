import { Chess, type Move } from 'chess.js';
import { PIECE_VALUES } from './pst';
import { evaluate } from './evaluate';

export const MATE_SCORE = 99_999;
const MAX_QUIESCE_DEPTH = 2;
const MAX_TT_SIZE = 50_000;
const DELTA_MARGIN = 200;

export interface TTEntry {
  depth: number;
  score: number;
  flag: 'exact' | 'lower' | 'upper';
  bestMove?: string;
}

export interface SearchContext {
  deadline?: number;
  aborted: boolean;
  nodes: number;
  tt?: Map<string, TTEntry>;
}

function moveToUci(m: Move): string {
  return m.from + m.to + (m.promotion ?? '');
}

function fenKey(chess: Chess): string {
  // Board placement, side to move, castling rights, en passant square
  return chess.fen().split(' ', 4).join(' ');
}

function isNonStalemateDraw(chess: Chess): boolean {
  return (
    chess.isInsufficientMaterial() ||
    chess.isThreefoldRepetition() ||
    chess.isDrawByFiftyMoves()
  );
}

function checkTime(ctx?: SearchContext): boolean {
  if (!ctx) return false;
  if (ctx.aborted) return true;
  if ((++ctx.nodes & 1023) === 0 && ctx.deadline !== undefined && Date.now() >= ctx.deadline) {
    ctx.aborted = true;
    return true;
  }
  return false;
}

function tacticalScore(m: Move): number {
  let s = 0;
  if (m.captured) s += PIECE_VALUES[m.captured] * 10 - PIECE_VALUES[m.piece];
  if (m.promotion) s += PIECE_VALUES[m.promotion] * 10;
  return s;
}

/**
 * Generate moves in search order:
 *   1. Transposition-table best move (if provided)
 *   2. Captures & promotions sorted by MVV-LVA
 *   3. Quiet moves
 */
export function orderedMoves(chess: Chess, ttMove?: string): Move[] {
  const moves = chess.moves({ verbose: true });
  let ttHit: Move | null = null;
  const tactical: Move[] = [];
  const quiet: Move[] = [];

  for (const m of moves) {
    if (ttMove && !ttHit && moveToUci(m) === ttMove) {
      ttHit = m;
    } else if (m.captured || m.promotion) {
      tactical.push(m);
    } else {
      quiet.push(m);
    }
  }

  tactical.sort((a, b) => tacticalScore(b) - tacticalScore(a));

  if (ttHit) return [ttHit, ...tactical, ...quiet];
  return tactical.length ? [...tactical, ...quiet] : quiet;
}

function orderedTacticalMoves(chess: Chess): Move[] {
  const moves = chess.moves({ verbose: true });
  const tactical: Move[] = [];
  for (const m of moves) {
    if (m.captured || m.promotion) tactical.push(m);
  }
  tactical.sort((a, b) => tacticalScore(b) - tacticalScore(a));
  return tactical;
}

/**
 * Quiescence search: resolve captures/promotions (and check evasions) past
 * depth 0 so static evaluation isn't fooled by mid-exchange horizon effects.
 */
function quiesce(
  chess: Chess,
  alpha: number,
  beta: number,
  maximizing: boolean,
  qDepth: number,
  ctx?: SearchContext,
): number {
  if (checkTime(ctx)) return 0;

  const inCheck = chess.inCheck();

  if (inCheck) {
    const evasions = orderedMoves(chess);
    if (evasions.length === 0) {
      return maximizing ? -MATE_SCORE : MATE_SCORE;
    }
    if (qDepth <= 0) return evaluate(chess);

    if (maximizing) {
      let best = -999_999;
      for (const move of evasions) {
        chess.move(move);
        const val = quiesce(chess, alpha, beta, false, qDepth - 1, ctx);
        chess.undo();
        if (ctx?.aborted) return 0;
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = 999_999;
      for (const move of evasions) {
        chess.move(move);
        const val = quiesce(chess, alpha, beta, true, qDepth - 1, ctx);
        chess.undo();
        if (ctx?.aborted) return 0;
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
  }

  const standPat = evaluate(chess);
  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    if (qDepth <= 0 || standPat + 900 + DELTA_MARGIN < alpha) return standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    if (qDepth <= 0 || standPat - 900 - DELTA_MARGIN > beta) return standPat;
  }

  const tactical = orderedTacticalMoves(chess);
  if (maximizing) {
    let best = standPat;
    for (const move of tactical) {
      const gain = (move.captured ? PIECE_VALUES[move.captured] : 0) +
                   (move.promotion ? PIECE_VALUES[move.promotion] : 0);
      if (standPat + gain + DELTA_MARGIN < alpha) continue;
      chess.move(move);
      const val = quiesce(chess, alpha, beta, false, qDepth - 1, ctx);
      chess.undo();
      if (ctx?.aborted) return 0;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = standPat;
    for (const move of tactical) {
      const gain = (move.captured ? PIECE_VALUES[move.captured] : 0) +
                   (move.promotion ? PIECE_VALUES[move.promotion] : 0);
      if (standPat - gain - DELTA_MARGIN > beta) continue;
      chess.move(move);
      const val = quiesce(chess, alpha, beta, true, qDepth - 1, ctx);
      chess.undo();
      if (ctx?.aborted) return 0;
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

export function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  ctx?: SearchContext,
): number {
  if (checkTime(ctx)) return 0;
  if (isNonStalemateDraw(chess)) return 0;
  if (depth <= 0) return quiesce(chess, alpha, beta, maximizing, MAX_QUIESCE_DEPTH, ctx);

  const origAlpha = alpha;
  const origBeta  = beta;
  let ttMove: string | undefined;
  let key: string | undefined;

  if (ctx?.tt) {
    key = fenKey(chess);
    const entry = ctx.tt.get(key);
    if (entry) {
      ttMove = entry.bestMove;
      if (entry.depth >= depth && Math.abs(entry.score) < 90_000) {
        if (entry.flag === 'exact') return entry.score;
        if (entry.flag === 'lower' && entry.score >= beta) return entry.score;
        if (entry.flag === 'upper' && entry.score <= alpha) return entry.score;
      }
    }
  }

  const moves = orderedMoves(chess, ttMove);

  if (moves.length === 0) {
    // Terminal: checkmate or stalemate
    // Prefer quicker mates / longer escapes by weighting with remaining depth
    if (chess.inCheck()) return maximizing ? -MATE_SCORE - depth : MATE_SCORE + depth;
    return 0; // stalemate
  }

  let best: number;
  let bestMoveUci: string | undefined;

  if (maximizing) {
    best = -999_999;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, false, ctx);
      chess.undo();
      if (ctx?.aborted) return 0;
      if (val > best) {
        best = val;
        bestMoveUci = moveToUci(move);
      }
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
  } else {
    best = 999_999;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, true, ctx);
      chess.undo();
      if (ctx?.aborted) return 0;
      if (val < best) {
        best = val;
        bestMoveUci = moveToUci(move);
      }
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
  }

  if (ctx?.tt && key) {
    if (ctx.tt.size >= MAX_TT_SIZE) ctx.tt.clear();
    const flag: TTEntry['flag'] =
      best <= origAlpha ? 'upper' :
      best >= origBeta  ? 'lower' :
                          'exact';
    ctx.tt.set(key, { depth, score: best, flag, bestMove: bestMoveUci });
  }

  return best;
}
