import { describe, it, expect } from 'vitest';
import { Chess } from 'chess.js';
import { checkHint } from './checkHint';

describe('checkHint', () => {
  it('returns null when not in check', () => {
    expect(checkHint(new Chess())).toBeNull();
  });

  it('names and highlights the only legal reply — en passant case from a real game', () => {
    // Player's PGN: after 32...c5+ the only way out is 33. dxc6 e.p.
    const c = new Chess('rnb2k2/1p3p1p/p2p1nr1/2pP4/2PK4/7q/P3N3/8 w - c6 0 33');
    const h = checkHint(c);
    expect(h).not.toBeNull();
    expect(h!.text).toBe('1 legal move: dxc6 (en passant!)');
    expect(h!.from).toBe('d5');
    expect(h!.to).toBe('c6');
    expect(h!.enPassant).toBe(true);
  });

  it('single ordinary king move is named with its squares', () => {
    // White Kh1, pawn g2; check from Rh7 along the h-file; only Kg1 escapes.
    const c = new Chess('7k/7r/8/8/8/8/6P1/7K w - - 0 1');
    expect(c.moves()).toEqual(['Kg1']);
    const h = checkHint(c);
    expect(h).not.toBeNull();
    expect(h!.text).toBe('1 legal move: Kg1');
    expect(h!.from).toBe('h1');
    expect(h!.to).toBe('g1');
    expect(h!.enPassant).toBe(false);
  });

  it('multiple replies: counts them and lists the SANs', () => {
    const c = new Chess('k3r3/8/8/8/8/8/8/4K3 w - - 0 1');
    const h = checkHint(c);
    expect(h).not.toBeNull();
    expect(h!.text).toBe('4 legal moves (Kd2, Kf2, Kf1, Kd1)');
    expect(h!.from).toBeUndefined();
    expect(h!.to).toBeUndefined();
  });

  it('checkmate returns null (game-over UI handles it)', () => {
    const mated = new Chess('k6R/8/1K6/8/8/8/8/8 b - - 0 1');
    expect(mated.inCheck()).toBe(true);
    expect(mated.isCheckmate()).toBe(true);
    expect(checkHint(mated)).toBeNull();
  });
});
