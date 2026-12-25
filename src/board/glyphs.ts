/**
 * Piece glyphs for DOM (side panels, dialogs, titles).
 *
 * ONE filled-glyph family for both colours — the outlined set (♙♖…) and the
 * filled set (♟♜…) render in different visual styles, and on platforms whose
 * emoji font covers the filled code points (esp. ♟ U+265F) some pieces show
 * up as colour emoji. Every glyph here is followed by U+FE0E (text
 * presentation selector) and CSS colours the pieces instead of the code
 * point deciding the look.
 */
export const PIECE_GLYPHS: Record<string, string> = {
  p: '\u265F\uFE0E',
  n: '\u265E\uFE0E',
  b: '\u265D\uFE0E',
  r: '\u265C\uFE0E',
  q: '\u265B\uFE0E',
  k: '\u265A\uFE0E',
};

/** Glyph string for a list of piece types (e.g. captured pieces). */
export function pieceGlyphRow(types: string[]): string {
  return types.map(t => PIECE_GLYPHS[t] ?? t).join('');
}
