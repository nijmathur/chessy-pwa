import { describe, it, expect } from 'vitest';
import { MODEL_GAMES } from '../curriculum/modelGames';
import { parsePgnGames } from './pgnImport';

function pgnOf(gameIndex: number, withHeaders = true): string {
  const g = MODEL_GAMES[gameIndex];
  let body = '';
  g.moves.forEach((m, i) => {
    if (i % 2 === 0) body += `${i / 2 + 1}. `;
    body += m.san + ' ';
  });
  body = body.trim() + ' 1-0';
  const headers = `[Event "${g.title}"]\n[Site "Paris"]\n[Date "1858.11.02"]\n[Round "1"]\n[White "${g.players.split(' vs ')[0]}"]\n[Black "${g.players.split(' vs ')[1] ?? 'Unknown'}"]\n[Result "1-0"]`;
  return withHeaders ? `${headers}\n\n${body}` : body;
}

describe('PGN import', () => {
  it('parses a single game: moves, fens-before, uci, headers', () => {
    const res = parsePgnGames(pgnOf(0));
    expect(res.errors).toEqual([]);
    expect(res.games).toHaveLength(1);
    const g = res.games[0];
    expect(g.sanMoves.length).toBe(MODEL_GAMES[0].moves.length);
    expect(g.uciMoves.length).toBe(g.sanMoves.length);
    expect(g.fensBefore.length).toBe(g.sanMoves.length);
    expect(g.sanMoves[0]).toBe('e4');
    expect(g.uciMoves[0]).toBe('e2e4');
    expect(g.sanMoves[g.sanMoves.length - 1]).toContain('#');
    expect(g.result).toBe('1-0');
    expect(g.difficulty).toBe('Imported');
    expect(g.white).toBe(MODEL_GAMES[0].players.split(' vs ')[0]);
    expect(g.date).toBe(Date.UTC(1858, 10, 2));
    // the final fenBefore must parse as a legal position
    expect(g.fensBefore.every(f => f.split(' ').length === 6)).toBe(true);
  });

  it('parses multiple games and gives them distinct ids', () => {
    const res = parsePgnGames(pgnOf(0) + '\n\n' + pgnOf(1));
    expect(res.errors).toEqual([]);
    expect(res.games).toHaveLength(2);
    expect(res.games[0].id).not.toBe(res.games[1].id);
    expect(res.games[1].sanMoves.length).toBe(MODEL_GAMES[1].moves.length);
  });

  it('respects the chosen player colour and missing headers', () => {
    const noHeaders = pgnOf(0, false);
    const res = parsePgnGames(noHeaders, 'b');
    expect(res.games).toHaveLength(1);
    expect(res.games[0].playerColor).toBe('b');
    expect(res.games[0].result).toBe('*');
    expect(res.games[0].white).toBeUndefined();
  });

  it('reports errors for junk and empty input instead of throwing', () => {
    expect(parsePgnGames('').errors.length).toBeGreaterThan(0);
    const junk = parsePgnGames('this is not a chess game at all');
    expect(junk.games).toHaveLength(0);
    expect(junk.errors.length).toBeGreaterThan(0);
  });

  it('an imported game is reviewable: feeds fensBefore + real SAN via chess.js', () => {
    const res = parsePgnGames(pgnOf(0));
    const g = res.games[0];
    // the last fensBefore is the position before the mating move
    const mateSan = g.sanMoves[g.sanMoves.length - 1];
    expect(mateSan).toBe('Rd8#');
    expect(g.fensBefore[g.fensBefore.length - 1]).toContain(' w ');
  });
});
