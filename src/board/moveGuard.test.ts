import { describe, it, expect, vi } from 'vitest';
import { Chess } from 'chess.js';
import {
  applyMove,
  buildPgn,
  assertHistoryConsistent,
  ResponseGate,
} from './moveGuard';

// ── applyMove: the single validated entry point for every move ────────────────

describe('applyMove', () => {
  it('accepts a legal move and updates the board', () => {
    const chess = new Chess();
    const result = applyMove(chess, { from: 'e2', to: 'e4' });
    expect(result).not.toBeNull();
    expect(result!.san).toBe('e4');
  });

  it('rejects illegal moves with null — never throws, board unchanged', () => {
    const chess = new Chess();
    const before = chess.fen();
    expect(applyMove(chess, { from: 'e2', to: 'e5' })).toBeNull(); // pawn too far
    expect(applyMove(chess, { from: 'e7', to: 'e5' })).toBeNull(); // wrong side to move
    expect(applyMove(chess, { from: 'a1', to: 'a8' })).toBeNull(); // blocked rook
    expect(applyMove(chess, { from: 'zz', to: '99' })).toBeNull(); // garbage
    expect(applyMove(chess, { from: '', to: '' })).toBeNull();
    expect(chess.fen()).toBe(before);
  });

  it('rejects a STALE move that is not legal in the current position', () => {
    // Regression for "moves I didn't make": a worker reply computed against an
    // old position must never be applied to the current one.
    const chess = new Chess();
    applyMove(chess, { from: 'e2', to: 'e4' });
    expect(applyMove(chess, { from: 'e2', to: 'e4' })).toBeNull(); // already played
    expect(applyMove(chess, { from: 'h1', to: 'h3' })).toBeNull(); // white reply for old position, black to move
    expect(applyMove(chess, { from: 'g1', to: 'f3' })).toBeNull(); // white piece, black's turn
    expect(applyMove(chess, { from: 'e7', to: 'e5' })).not.toBeNull(); // current-legal (black) still ok
  });

  it('handles castling by king two-square notation', () => {
    const chess = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const result = applyMove(chess, { from: 'e1', to: 'g1' });
    expect(result!.san).toBe('O-O');
  });

  it('handles en passant and removes the captured pawn', () => {
    // e4 e5 played, black just pushed d7-d5 beside the e5 pawn
    const chess = new Chess('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPP1PPPP/RNBQKBNR w KQkq f6 0 3');
    const result = applyMove(chess, { from: 'e5', to: 'f6' });
    expect(result).not.toBeNull();
    expect(result!.san).toBe('exf6');
    expect(result!.flags).toContain('e'); // en passant flag
    expect(chess.get('f6')).toMatchObject({ type: 'p', color: 'w' });
    expect(chess.get('f5')).toBeUndefined(); // f5 pawn fell to en passant
    expect(chess.get('d5')).toMatchObject({ type: 'p', color: 'b' }); // untouched
  });

  it('requires an explicit promotion piece and rejects mismatches', () => {
    const chess = new Chess('7k/4P3/8/8/8/8/8/7K w - - 0 1');
    expect(applyMove(chess, { from: 'e7', to: 'e8' })).toBeNull(); // no piece chosen
    expect(applyMove(chess, { from: 'h1', to: 'h3', promotion: 'q' })).toBeNull(); // bogus
    const result = applyMove(chess, { from: 'e7', to: 'e8', promotion: 'q' });
    expect(result!.san).toBe('e8=Q+');
  });

  it('refuses moves once the game is over (checkmate / stalemate)', () => {
    const mate = new Chess('R6k/8/7K/8/8/8/8/8 b - - 0 1');
    expect(mate.isCheckmate()).toBe(true);
    expect(applyMove(mate, { from: 'h8', to: 'g8' })).toBeNull();

    const stale = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(stale.isGameOver()).toBe(true);
    expect(applyMove(stale, { from: 'h8', to: 'h7' })).toBeNull();
  });

  it('keeps history integrity across a long randomized game (property test)', { timeout: 30_000 }, () => {
    // Play up to 300 random legal plies through applyMove ONLY. At every ply
    // the SAN history must match the board's own history — any desync is
    // exactly the "moves I didn't make" corruption.
    const chess = new Chess();
    const history: string[] = [];
    let plies = 0;
    while (!chess.isGameOver() && plies < 300) {
      const moves = chess.moves({ verbose: true });
      const m = moves[Math.floor(Math.random() * moves.length)];
      const applied = applyMove(chess, { from: m.from, to: m.to, promotion: m.promotion });
      expect(applied).not.toBeNull();
      history.push(applied!.san);
      expect(history.length).toBe(chess.history().length);
      plies++;
    }
    // Random games essentially always terminate well before 300 plies
    // (material exhaustion, 50-move rule, stalemate) — but if the cap is hit
    // the integrity assertions above still held for every ply.
    expect(chess.isGameOver() || plies === 300).toBe(true);
  });
});

// ── ResponseGate: stale worker replies must be dropped ────────────────────────

describe('ResponseGate', () => {
  it('accepts the response matching the request in flight, exactly once', () => {
    const gate = new ResponseGate();
    const id = gate.issue();
    expect(gate.pending).toBe(true);
    expect(gate.accept(id)).toBe(true);
    expect(gate.pending).toBe(false); // consumed
    expect(gate.accept(id)).toBe(false); // replay of the same reply is stale too
  });

  it('drops a stale response that arrives after a newer request', () => {
    const gate = new ResponseGate();
    const first = gate.issue();
    const second = gate.issue(); // player moved again before the reply landed
    expect(gate.accept(first)).toBe(false); // THE bug: old reply must not apply
    expect(gate.accept(second)).toBe(true);
  });

  it('drops every response after invalidation (New Game / teardown)', () => {
    const gate = new ResponseGate();
    const id = gate.issue();
    gate.invalidate();
    expect(gate.accept(id)).toBe(false);
    expect(gate.pending).toBe(false);
  });

  it('drops responses when no request is outstanding or malformed', () => {
    const gate = new ResponseGate();
    expect(gate.accept(undefined)).toBe(false);
    gate.issue();
    expect(gate.accept(999)).toBe(false); // wrong id (no reqId echo)
  });
});

// ── History integrity: detect the desync the old See-Better flow caused ───────

describe('assertHistoryConsistent', () => {
  it('passes when UI history matches the board history', () => {
    const chess = new Chess();
    applyMove(chess, { from: 'e2', to: 'e4' });
    applyMove(chess, { from: 'e7', to: 'e5' });
    expect(() => assertHistoryConsistent(['e4', 'e5'], chess, 't')).not.toThrow();
  });

  it('reports a desync instead of failing silently (undo-without-trim regression)', () => {
    // The old See-Better bug: chess.undo() mutated the board while moveHistory
    // kept the move — the mismatch must surface, not vanish.
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const chess = new Chess();
      applyMove(chess, { from: 'e2', to: 'e4' });
      chess.undo(); // board rolled back, UI history forgot to
      assertHistoryConsistent(['e4'], chess, 'seeBetter');
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('desync'));
    } finally {
      warnSpy.mockRestore();
    }
  });
});

// ── PGN export: must round-trip through chess.js's own parser ─────────────────

describe('buildPgn', () => {
  it('round-trips a finished game through chess.js loadPgn', () => {
    // Scholar's mate driven entirely through applyMove, like the UI does.
    const chess = new Chess();
    const history: string[] = [];
    for (const uci of ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']) {
      const r = applyMove(chess, { from: uci.slice(0, 2), to: uci.slice(2, 4) });
      expect(r, `applyMove failed for ${uci}`).not.toBeNull();
      history.push(r!.san);
    }
    expect(chess.isCheckmate()).toBe(true);

    const pgn = buildPgn(history, {
      white: 'Player', black: 'AI (Medium)', result: '1-0',
      date: new Date(2026, 11, 25),
    });

    // Parse it back with chess.js — throws if the PGN is malformed.
    const reloaded = new Chess();
    expect(() => reloaded.loadPgn(pgn, { strict: false })).not.toThrow();
    expect(reloaded.history()).toEqual([
      'e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#',
    ]);
    expect(reloaded.isCheckmate()).toBe(true);
  });

  it('embeds NAG annotations from move review', () => {
    const pgn = buildPgn(['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'], {
      white: 'Player', black: 'AI (Medium)', result: '1-0',
    }, { 2: '?!', 5: '??', 6: '' });
    expect(pgn).toContain('2. Qh5?!');
    expect(pgn).toContain('3. Bc4 Nf6??');
    expect(pgn).toContain('Qxf7# 1-0');
  });

  it('emits headers, numbered moves, and the result token', () => {
    const pgn = buildPgn(['e4', 'e5', 'Nf3'], {
      white: 'Player', black: 'AI (Hard)', result: '*',
      date: new Date(2026, 11, 25),
      event: 'Chessy tutor — Control the Center',
    });
    expect(pgn).toContain('[Event "Chessy tutor — Control the Center"]');
    expect(pgn).toContain('[Date "2026.12.25"]');
    expect(pgn).toContain('[White "Player"]');
    expect(pgn).toContain('[Black "AI (Hard)"]');
    expect(pgn).toContain('[Result "*"]');
    expect(pgn).toContain('1. e4 e5 2. Nf3');
  });

  it('omits the result token while the game runs, appends it when decided', () => {
    const running = buildPgn(['e4'], { white: 'A', black: 'B', result: '*' });
    expect(running.split('\n\n')[1].trim()).toBe('1. e4');

    const finished = buildPgn(['f3', 'e5', 'g4', 'Qh4#'], {
      white: 'A', black: 'B', result: '0-1',
    });
    expect(finished.split('\n\n')[1].trim()).toBe('1. f3 e5 2. g4 Qh4# 0-1');
  });
});
