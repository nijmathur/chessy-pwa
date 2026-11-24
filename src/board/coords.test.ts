import { describe, it, expect } from 'vitest';
import { colRowToPixel, pixelToSquare, squareToColRow } from './coords';

describe('board coordinate conversions', () => {
  const sqSize = 64;

  it('round-trips all 64 squares for both White and Black orientations', () => {
    for (const color of ['w', 'b'] as const) {
      for (let col = 0; col < 8; col++) {
        for (let row = 0; row < 8; row++) {
          const sq = String.fromCharCode(97 + col) + (row + 1);
          expect(squareToColRow(sq)).toEqual({ col, row });
          const { x, y } = colRowToPixel(col, row, sqSize, color);
          expect(pixelToSquare(x + sqSize / 2, y + sqSize / 2, sqSize, color)).toBe(sq);
        }
      }
    }
  });

  it('anchors rank labels to x=0 (left edge) and file labels to bottom edge for both colors', () => {
    for (const color of ['w', 'b'] as const) {
      const leftCol = color === 'w' ? 0 : 7;
      const bottomRow = color === 'w' ? 0 : 7;
      expect(colRowToPixel(leftCol, 3, sqSize, color).x).toBe(0);
      expect(colRowToPixel(3, bottomRow, sqSize, color).y).toBe(7 * sqSize);
    }
  });
});
