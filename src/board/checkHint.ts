import type { Chess } from 'chess.js';

export interface CheckHint {
  /** Short human sentence for the status line, e.g. "1 legal move: dxc6 (en passant!)" */
  text: string;
  /** When there is exactly one legal reply: its squares, so the board can highlight it. */
  from?: string;
  to?: string;
  /** True when the only reply is an en passant capture. */
  enPassant?: boolean;
  /** SAN of the only legal reply (when there is exactly one). */
  san?: string;
}

/**
 * Describe the ways out of check for the side to move.
 * Returns null when the side to move is not in check.
 *
 * Designed for the "hanging on 'you are in check'" case: if there is exactly
 * one legal move (very often en passant or a single king step), the player
 * should see it named and highlighted, not left to hunt for it.
 */
export function checkHint(chess: Chess): CheckHint | null {
  if (!chess.inCheck()) return null;
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) return null; // checkmate — handled elsewhere
  if (legal.length === 1) {
    const only = legal[0];
    const enPassant = only.flags.includes('e');
    return {
      text: `1 legal move: ${only.san}${enPassant ? ' (en passant!)' : ''}`,
      from: only.from,
      to: only.to,
      enPassant,
      san: only.san,
    };
  }
  const names = legal.length <= 4 ? ` (${legal.map(m => m.san).join(', ')})` : '';
  return { text: `${legal.length} legal moves${names}` };
}
