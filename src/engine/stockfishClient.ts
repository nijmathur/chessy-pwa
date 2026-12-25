import { Chess } from 'chess.js';
import { cpToWinPercent, type MoveClass, classifyByDrop, moveAccuracy } from './winprob';
import { applyMove } from '../board/moveGuard';

/**
 * Main-thread manager for the Stockfish WASM worker (lite single-threaded
 * build served from /engine/, classic-worker interface per stockfish.js:
 *   const w = new Worker('/engine/stockfish-19-lite-single.js');
 *   w.postMessage('uci');          // commands in
 *   w.onmessage = e => e.data;     // UCI lines out
 * All searches are queued — SF runs one at a time.
 */

export interface EvalResult {
  /** Centipawns from the side-to-move's perspective (mate = ±90_000). */
  cp: number;
  depth: number;
  bestMove: string | null;  // UCI
}

export interface PlyReview {
  san: string;
  cls: MoveClass;
  winBefore: number;   // mover's win% before the move
  winAfter: number;    // mover's win% after the move
  bestUci: string | null;
  accuracy: number;
}

export class StockfishClient {
  private worker: Worker | null = null;
  private readyResolve: (() => void) | null = null;
  private searchResolve: ((lines: string[]) => void) | null = null;
  private lines: string[] = [];
  private chain: Promise<unknown> = Promise.resolve();
  failed = false;

  /** Idempotent; resolves once the engine answers the UCI handshake. */
  ensureReady(): Promise<void> {
    if (this.worker) return Promise.resolve();
    if (this.failed) return Promise.reject(new Error('stockfish unavailable'));
    return new Promise((resolve, reject) => {
      const worker = new Worker('/engine/stockfish-19-lite-single.js');
      worker.onmessage = (e) => this.handleLine(String(e.data));
      worker.onerror = () => {
        this.failed = true;
        reject(new Error('stockfish failed to load'));
      };
      this.worker = worker;
      this.readyResolve = resolve;
      worker.postMessage('uci');
      // un-handshaked builds fall through onerror; give the handshake a guard
      setTimeout(() => {
        if (!this.worker) reject(new Error('stockfish init timeout'));
      }, 15_000);
    });
  }

  private handleLine(line: string): void {
    if (line.includes('uciok') && this.readyResolve) {
      const r = this.readyResolve;
      this.readyResolve = null;
      this.worker!.postMessage('setoption name Threads value 1');
      this.worker!.postMessage('setoption name Hash value 32');
      r();
      return;
    }
    this.lines.push(line);
    if (line.startsWith('bestmove')) {
      const snap = this.lines;
      this.lines = [];
      this.searchResolve?.(snap);
      this.searchResolve = null;
    }
  }

  /** Run one queued search: returns all UCI lines of that search. */
  private search(fen: string, depth: number): Promise<string[]> {
    return this.searchRaw(['position fen ' + fen, 'go depth ' + depth]);
  }

  private searchRaw(cmds: string[]): Promise<string[]> {
    return new Promise<string[]>((resolve) => {
      this.searchResolve = resolve;
      for (const c of cmds) this.worker!.postMessage(c);
    });
  }

  /** Serialise searches — SF runs one at a time. */
  enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.chain.then(() => job());
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Evaluate a FEN at the given depth (cp from the side-to-move's view). */
  eval(fen: string, depth = 12): Promise<EvalResult> {
    if (this.failed) return Promise.reject(new Error('stockfish unavailable'));
    return this.enqueue(async () => {
      await this.ensureReady();
      const lines = await this.search(fen, depth);
      return { ...parseBestScore(lines), bestMove: parseBestMove(lines) };
    });
  }

  /** Pick a move at approximately `elo` strength (UCI_Elo) within movetime. */
  chooseMove(fen: string, elo: number, movetimeMs = 700): Promise<string | null> {
    if (this.failed) return Promise.reject(new Error('stockfish unavailable'));
    return this.enqueue(async () => {
      await this.ensureReady();
      const lines = await this.searchRaw([
        'setoption name UCI_LimitStrength value true',
        'setoption name UCI_Elo value ' + elo,
        'position fen ' + fen,
        'go movetime ' + movetimeMs,
      ]);
      return parseBestMove(lines);
    });
  }

  terminate(): void {
    this.worker?.terminate();
    this.worker = null;
    this.failed = false;
  }
}

/** Parse the last informative score line out of a batch of UCI output. */
export function parseBestScore(lines: string[]): { cp: number; depth: number } {
  let cp = 0, depth = 0;
  for (const line of lines) {
    const m = line.match(/^info\s+.*\bdepth (\d+).*\bscore (cp|mate) (-?\d+)/);
    if (m) {
      depth = parseInt(m[1]);
      const raw = parseInt(m[3]);
      // score is relative to the side to move in the searched position
      cp = m[2] === 'mate' ? (raw > 0 ? 90_000 : -90_000) : raw;
    }
  }
  return { cp, depth };
}

/** Extract the best move from the bestmove line of a search. */
export function parseBestMove(lines: string[]): string | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(/^bestmove\s+(\S{4,5})/);
    if (m) return m[1];
  }
  return null;
}

/** Win probability (0..100) from the MOVER's perspective. */
export function winPercentForMover(cpMover: number): number {
  return cpMover >= 0
    ? cpToWinPercent(cpMover)
    : 100 - cpToWinPercent(-cpMover);
}

/**
 * Evaluate a full game. fensBefore[i] = position before ply i with the
 * mover to move; uciMoves[i]/sanMoves[i] = the played move.
 * Returns per-ply classification by win% drop + the engine's best move.
 */
export async function reviewGame(
  fensBefore: string[],
  uciMoves: string[],
  sanMoves: string[],
  sf: StockfishClient,
  depth = 12,
  onProgress?: (i: number, total: number) => void,
): Promise<PlyReview[]> {
  const plies: PlyReview[] = [];
  for (let i = 0; i < fensBefore.length; i++) {
    onProgress?.(i, fensBefore.length);

    const before = new Chess(fensBefore[i]);
    if (before.isGameOver()) break;   // terminal position — no eval

    // Score before the move: SF reports from the mover's perspective.
    const beforeEval = await sf.eval(fensBefore[i], depth).catch(() => null);
    const winBefore = beforeEval ? winPercentForMover(beforeEval.cp) : 50;
    const bestUci = beforeEval?.bestMove ?? null;

    // Play the move, then score the resulting position: SF reports from
    // the OPPONENT's view there → negate for the mover.
    // (applyMove mutates `before` in place — it IS the position after.)
    let winAfter = winBefore;
    const applied = applyMove(before, {
      from: uciMoves[i].slice(0, 2),
      to: uciMoves[i].slice(2, 4),
      promotion: uciMoves[i][4],
    });
    if (applied) {
      if (before.isGameOver()) {
        // mate/stalemate is exact: mover wins fully or it's a draw
        winAfter = before.isCheckmate() ? (applied.color === 'w' ? 100 : 0)
                  : 50;
      } else {
        const afterEval = await sf.eval(before.fen(), depth).catch(() => null);
        if (afterEval) winAfter = winPercentForMover(-afterEval.cp);
      }
    }

    plies.push({
      san: sanMoves[i],
      cls: classifyByDrop(winBefore, winAfter),
      winBefore,
      winAfter,
      bestUci,
      accuracy: moveAccuracy(winBefore, winAfter),
    });
  }
  return plies;
}
