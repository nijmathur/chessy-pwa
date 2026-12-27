// Import games from PGN text (paste or .pgn file) — the mirror of PGN export.
// Works fully offline: a PGN string in, ArchivedGame records out.

import { Chess } from 'chess.js';
import type { ArchivedGame } from '../screens/reviewScreen';
import type { PgnResult } from '../board/moveGuard';

export interface PgnImportResult {
  games: ArchivedGame[];
  errors: string[];
}

function headerOf(chunk: string, name: string): string {
  const m = chunk.match(new RegExp('\\[' + name + '\\s+"([^"]*)"\\]'));
  return m ? m[1] : '';
}

function parseDate(s: string): number {
  const m = s.match(/^(\d{4})\.(\d{2})\.(\d{2})/);
  if (m) {
    const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isNaN(t) && Number(m[1]) > 1000) return t;
  }
  return Date.now();
}

function normResult(s: string): PgnResult {
  if (s === '1-0' || s === '0-1' || s === '1/2-1/2') return s;
  return '*';
}

/**
 * Parse one or more games from PGN text.
 * `playerColor` decides which plies count as "yours" in the review.
 */
export function parsePgnGames(text: string, playerColor: 'w' | 'b' = 'w'): PgnImportResult {
  const errors: string[] = [];
  const games: ArchivedGame[] = [];
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return { games, errors: ['No PGN text found.'] };

  let chunks = clean.split(/(?=\[Event\s)/).map(c => c.trim()).filter(Boolean);
  if (chunks.length === 0) chunks = [clean];

  let idx = 0;
  for (const chunk of chunks) {
    idx++;
    try {
      const probe = new Chess();
      probe.loadPgn(chunk);
      const history = probe.history({ verbose: true });
      if (history.length === 0) { errors.push(`Game ${idx}: no moves found.`); continue; }

      const replay = new Chess();
      const fensBefore: string[] = [];
      const uciMoves: string[] = [];
      const sanMoves: string[] = [];
      for (const m of history) {
        fensBefore.push(replay.fen());
        const r = replay.move({ from: m.from, to: m.to, promotion: m.promotion });
        uciMoves.push(m.from + m.to + (m.promotion ?? ''));
        sanMoves.push(r.san);
      }
      const id = 'imp-' + Date.now().toString(36) + '-' + idx + '-' + Math.random().toString(36).slice(2, 6);
      const white = headerOf(chunk, 'White') || undefined;
      const black = headerOf(chunk, 'Black') || undefined;
      const event = headerOf(chunk, 'Event') || undefined;
      games.push({
        id,
        date: parseDate(headerOf(chunk, 'Date')),
        fensBefore, uciMoves, sanMoves,
        playerColor,
        difficulty: 'Imported',
        result: normResult(headerOf(chunk, 'Result')),
        white, black, event,
      });
    } catch (e) {
      errors.push(`Game ${idx}: could not parse (${(e as Error).message}).`);
    }
  }
  return { games, errors };
}
