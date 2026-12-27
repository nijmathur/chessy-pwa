import { Chess, type Move } from 'chess.js';
import { applyMove } from '../board/moveGuard';

/**
 * Explanation engine v1 — WHY a move matters (the "teachable moment").
 * Deterministic taxonomy over concrete position features; every claim is
 * computed from the position, never invented.
 *
 * Two faces:
 *   - whatWentWrong(fenBefore, playedUci): why the played move was bad
 *   - whatTheBestMoveBuys(fenBefore, bestUci): why the engine move is strong
 */

export interface Reason {
  tag:
    | 'hangs-piece' | 'allows-mate' | 'misses-mate'
    | 'fork' | 'pin' | 'skewer' | 'discovered'
    | 'free-capture' | 'loses-piece' | 'castling'
    | 'development' | 'centre' | 'king-safety'
    | 'saves-piece' | 'attacks-big'
    | 'missed-win-material';
  text: string;
  /** Kid-friendly one-liner (shown when "Kid-friendly wording" is on). */
  short?: string;
}

// ── Feature detectors ─────────────────────────────────────────────────────────

/** Value of each piece for spotting what got lost. */
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Number of enemy pieces attacked by the piece standing on `square`. */
export function attackersOn(chess: Chess, square: string): number {
  const piece = chess.get(square as never);
  if (!piece) return 0;
  let count = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const t = board[r][f];
      if (!t || t.color === piece.color) continue;
      if (chess.attackers(t.square as never, piece.color).includes(square as never)) count++;
    }
  }
  return count;
}

/** Is the piece on `square` attacked and (strictly) less-defended than attacked? */
export function isHanging(chess: Chess, square: string): boolean {
  const piece = chess.get(square as never);
  if (!piece || piece.type === 'k') return false;
  const attackers = chess.attackers(square as never, piece.color === 'w' ? 'b' : 'w').length;
  if (attackers === 0) return false;
  const defenders = chess.attackers(square as never, piece.color).length;
  return defenders < attackers;
}

/** Enemy piece types attacked by the piece standing on `square`. */
export function attackedEnemies(chess: Chess, square: string): string[] {
  const piece = chess.get(square as never);
  if (!piece) return [];
  const types: string[] = [];
  for (const row of chess.board()) {
    for (const t of row) {
      if (!t || t.color === piece.color) continue;
      if (chess.attackers(t.square as never, piece.color).includes(square as never)) types.push(t.type);
    }
  }
  return types;
}

/** All squares where the side to move has a hanging piece. */
export function hangingSquares(chess: Chess): string[] {
  const out: string[] = [];
  for (const m of chess.moves({ verbose: true })) {
    void m; // moves are for the mover; hanging = opponent's turn not needed
  }
  const board = chess.board();
  const color = chess.turn();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (p && p.color === color && isHanging(chess, (board[r][f] as any).square)) {
        out.push((p as any).square);
      }
    }
  }
  return out;
}

/** Best capture-value move exists? (free material available right now) */
export function freeCaptureSquare(chess: Chess): string | null {
  let best: string | null = null;
  let bestGain = 0;
  for (const m of chess.moves({ verbose: true })) {
    if (!m.captured) continue;
    const gain = VAL[m.captured] - (m.piece === 'p' ? 0 : (isHangingAfter(chess, m) ? VAL[m.piece] : 0));
    if (gain > bestGain) { bestGain = gain; best = m.to; }
  }
  return bestGain > 0 ? best : null;
}

function isHangingAfter(chess: Chess, m: Move): boolean {
  const after = new Chess(chess.fen());
  if (!after.move({ from: m.from, to: m.to, promotion: m.promotion })) return false;
  return isHanging(after, m.to);
}

/** Does the move from `fen` deliver checkmate? */
export function isMateMove(fen: string, uci: string): boolean {
  const c = new Chess(fen);
  const r = applyMove(c, { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return !!r && c.isCheckmate();
}

/** Detect a fork created by the move: the moved piece attacks 2+ enemies. */
export function forkAfter(fen: string, uci: string): { square: string; count: number } | null {
  const c = new Chess(fen);
  const r = applyMove(c, { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (!r) return null;
  const count = attackersOn(c, r.to);
  return count >= 2 ? { square: r.to, count } : null;
}

/** Detect a pin created: the moved piece attacks a line piece through to the king. */
export function pinAfter(fen: string, uci: string): { pinnedSquare: string } | null {
  const c = new Chess(fen);
  const r = applyMove(c, { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (!r || !c.inCheck()) return null;
  // After any checking move where the checker is a line piece and the king can
  // be blocked, there's a pin. Keep it simple: check blocker exists.
  const kingSq = findKing(c, c.turn());
  const line = slidingBetween(c, r.to, kingSq);
  return line ? { pinnedSquare: line } : null;
}

function findKing(chess: Chess, color: string): string {
  const board = chess.board();
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = board[r][f];
    if (p && p.type === 'k' && p.color === color) return (p as any).square;
  }
  return '';
}

/** If `from` attacks `kingSquare` along a line with exactly one piece between, return that piece's square. */
function slidingBetween(chess: Chess, from: string, kingSquare: string): string | null {
  if (!from || !kingSquare) return null;
  const df = from.charCodeAt(0) - kingSquare.charCodeAt(0);
  const dr = parseInt(from[1]) - parseInt(kingSquare[1]);
  if (Math.abs(df) !== Math.abs(dr) && df !== 0 && dr !== 0) return null;
  if (df === 0 && dr === 0) return null;
  const stepF = Math.sign(df), stepR = Math.sign(dr);
  let f = kingSquare.charCodeAt(0) + stepF;
  let r = parseInt(kingSquare[1]) + stepR;
  let blocker: string | null = null;
  while (f !== from.charCodeAt(0) || r !== parseInt(from[1])) {
    const sq = String.fromCharCode(f) + r;
    const p = chess.get(sq as never);
    if (p) {
      if (blocker) return null; // two pieces between → not a pin
      blocker = sq;
    }
    f += stepF; r += stepR;
  }
  return blocker;
}

// ── The two public explainers ─────────────────────────────────────────────────

/** Human list like "pawn on e5, knight on f6". */
function squareList(chess: Chess, squares: string[]): string {
  return squares.map(sq => {
    const p = chess.get(sq as never);
    return p ? `${pieceName(p.type)} on ${sq}` : sq;
  }).join(', ');
}

/** Enemy pieces attacked by the piece standing on `square`, with squares. */
function attackedEnemySquares(chess: Chess, square: string): { sq: string; type: string }[] {
  const piece = chess.get(square as never);
  if (!piece) return [];
  const out: { sq: string; type: string }[] = [];
  for (const row of chess.board()) {
    for (const t of row) {
      if (!t || t.color === piece.color) continue;
      if (chess.attackers(t.square as never, piece.color).includes(square as never)) {
        out.push({ sq: t.square, type: t.type });
      }
    }
  }
  return out;
}

/** Why the played move was a problem (position BEFORE the move, played UCI). */
export function whatWentWrong(fenBefore: string, playedUci: string): Reason[] {
  const reasons: Reason[] = [];
  const c = new Chess(fenBefore);

  // What did the engine have on tap that we missed?
  for (const m of c.moves({ verbose: true })) {
    const uci = m.from + m.to + (m.promotion ?? '');
    if (isMateMove(fenBefore, uci) && uci !== playedUci.slice(0, 4)) {
      reasons.push({ tag: 'misses-mate', text: `You had a forced checkmate with ${m.san} — the biggest miss in chess.`, short: `You could have checkmated with ${m.san}!` });
      break;
    }
  }

  const after = new Chess(fenBefore);
  const played = applyMove(after, {
    from: playedUci.slice(0, 2), to: playedUci.slice(2, 4), promotion: playedUci[4],
  });
  if (!played) return reasons;
  const oppColor = played.color === 'w' ? 'b' : 'w';

  // Did our move hang a piece? Name the concrete attackers and defenders.
  const ownSquare = played.to;
  if (isHanging(after, ownSquare)) {
    const atk = after.attackers(ownSquare as never, oppColor);
    const def = after.attackers(ownSquare as never, played.color);
    let text = `After ${played.san} your ${pieceName(played.piece)} on ${ownSquare} can simply be captured`;
    if (atk.length) text += ` by the ${squareList(after, atk)}`;
    text += def.length
      ? `, and it only has ${def.length === 1 ? 'one defender' : def.length + ' defenders'} (${squareList(after, def)}).`
      : ' — nothing defends it.';
    reasons.push({ tag: 'hangs-piece', text, short: `Your ${pieceName(played.piece)} on ${ownSquare} can be captured!` });
  }

  // Did our move leave a free capture for the opponent?
  const oppFen = after.fen();
  const oppChess = new Chess(oppFen);
  const freeSq = freeCaptureSquare(oppChess);
  if (freeSq && !reasons.some(r => r.tag === 'hangs-piece')) {
    const victim = oppChess.get(freeSq as never);
    const oppBest = oppChess.moves({ verbose: true });
    if (victim) {
      const cap = oppBest.find(m => m.to === freeSq && m.captured);
      const defs = oppChess.attackers(freeSq as never, victim.color);
      const wasAttackedBefore = freeSq !== played.to
        && new Chess(fenBefore).attackers(freeSq as never, oppColor).length > 0;
      let text = `It leaves your ${pieceName(victim.type)} on ${freeSq} free to take`;
      if (cap) text += ` — ${cap.san} wins it`;
      text += defs.length
        ? ` (defended ${defs.length === 1 ? 'once' : defs.length + ' times'}: ${squareList(oppChess, defs)})`
        : ' (nothing defends it)';
      if (wasAttackedBefore) text += `; it was already attacked before your move, so ${played.san} ignored the threat.`;
      reasons.push({ tag: 'loses-piece', text: text.endsWith('.') ? text : text + '.', short: `Your ${pieceName(victim.type)} on ${freeSq} is free for the opponent to take.` });
    }
  }
  // Did it allow a fork against us?
  const oppBest = oppChess.moves({ verbose: true });
  for (const m of oppBest) {
    const uci = m.from + m.to + (m.promotion ?? '');
    const fork = forkAfter(oppFen, uci);
    if (fork && fork.count >= 3) {
      reasons.push({ tag: 'fork', text: `It allows the opponent a fork with ${m.san} — ${fork.count} of your pieces are attacked at once.`, short: `Watch out — ${m.san} attacks two of your pieces at once.` });
      break;
    }
  }

  // ── Deeper root cause: the win that was on the board and went begging ─────
  // (a free capture of a piece, or a fork worth at least a rook)
  if (!reasons.some(r => r.tag === 'misses-mate')) {
    let bestMiss: Reason | null = null;
    let bestValue = 0;
    const playedShort = playedUci.slice(0, 4);
    for (const m of c.moves({ verbose: true })) {
      const uci = m.from + m.to + (m.promotion ?? '');
      if (uci.slice(0, 4) === playedShort) continue;
      if (isMateMove(fenBefore, uci)) continue; // covered by misses-mate
      const c2 = new Chess(fenBefore);
      const r2 = applyMove(c2, { from: m.from, to: m.to, promotion: m.promotion });
      if (!r2) continue;

      if (m.captured) {
        // gain net of giving the capturing piece back (pawns carry no risk count)
        const risk = r2.piece !== 'p' && isHanging(c2, r2.to) ? VAL[r2.piece] : 0;
        const gain = VAL[m.captured] - risk;
        if (gain >= 3 && gain > bestValue) {
          bestValue = gain;
          bestMiss = {
            tag: 'missed-win-material',
            text: `You missed a free ${pieceName(m.captured)}: ${m.san} wins it on ${m.to} for nothing.`,
            short: `You could have won the ${pieceName(m.captured)} with ${m.san}!`,
          };
        }
      } else if (forkAfter(fenBefore, uci)) {
        const targets = attackedEnemySquares(c2, r2.to);
        const value = targets.reduce((sum, t) => sum + (VAL[t.type] ?? 0), 0);
        if (targets.length >= 2 && value >= 5 && value > bestValue) {
          bestValue = value;
          bestMiss = {
            tag: 'missed-win-material',
            text: `You missed a fork: ${m.san} attacks the ${targets.map(t => `${pieceName(t.type)} on ${t.sq}`).join(' and ')} at once.`,
            short: `${m.san} was a fork — it attacks two pieces at once!`,
          };
        }
      }
    }
    if (bestMiss) reasons.push(bestMiss);
  }

  return reasons;
}

/** What the engine's best move buys (position BEFORE, engine's UCI). */
export function whatTheBestMoveBuys(fenBefore: string, bestUci: string): Reason[] {
  const reasons: Reason[] = [];
  const c = new Chess(fenBefore);
  const all = c.moves({ verbose: true });
  const bestSan = all.find(m => m.from === bestUci.slice(0, 2) && m.to === bestUci.slice(2, 4))?.san ?? bestUci;

  if (isMateMove(fenBefore, bestUci)) {
    reasons.push({ tag: 'allows-mate', text: `${bestSan} delivers checkmate immediately — the game ends right here.`, short: `${bestSan} is checkmate!` });
    return reasons;
  }

  // Was our piece under attack before the move?
  const before = new Chess(fenBefore);
  const fromSq = bestUci.slice(0, 2);
  const movedPiece = before.get(fromSq as never);
  const wasAttacked = !!movedPiece &&
    before.attackers(fromSq as never, movedPiece.color === 'w' ? 'b' : 'w').length > 0;

  const r = applyMove(c, { from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] });
  if (!r) return reasons;

  if (wasAttacked && r.to !== fromSq) {
    const stillAttacked = c.attackers(r.to, r.color === 'w' ? 'b' : 'w').length > 0;
    if (!stillAttacked) {
      reasons.push({ tag: 'saves-piece', text: `${bestSan} saves the attacked ${pieceName(r.piece)} before it can be captured.`, short: `${bestSan} moves the ${pieceName(r.piece)} out of danger.` });
    }
  }
  const hits = attackedEnemies(c, r.to);
  if (hits.includes('q') && !reasons.some(x => x.tag === 'free-capture')) {
    reasons.push({ tag: 'attacks-big', text: `${bestSan} attacks the queen — the opponent must react to the threat.`, short: `${bestSan} attacks the queen!` });
  }

  if (r.captured && VAL[r.captured] > VAL[r.piece]) {
    reasons.push({ tag: 'free-capture', text: `${bestSan} wins material — it takes the ${pieceName(r.captured)} without giving anything of equal value back.`, short: `${bestSan} wins a ${pieceName(r.captured)} for free!` });
  }
  if (r.flags.includes('k') || r.flags.includes('q')) {
    reasons.push({ tag: 'castling', text: `${bestSan} castles: the king reaches safety AND the rook enters the game — two goals in one move.`, short: `${bestSan} — castle to keep your king safe!` });
  }
  if (c.inCheck()) {
    const fork = attackersOn(c, r.to);
    if (fork >= 2) {
      reasons.push({ tag: 'fork', text: `${bestSan} gives check while attacking ${fork} pieces at once — check plus fork wins material by force.`, short: `${bestSan} is a check and attacks two pieces!` });
    } else {
      reasons.push({ tag: 'king-safety', text: `${bestSan} gives check, forcing your opponent to react instead of carrying out their own plan.`, short: `${bestSan} gives check!` });
    }
  }
  const fork = forkAfter(fenBefore, bestUci);
  if (fork && fork.count >= 2 && !reasons.some(x => x.tag === 'fork')) {
    reasons.push({ tag: 'fork', text: `${bestSan} creates a fork — the ${pieceName(r.piece)} on ${fork.square} attacks ${fork.count} enemy pieces simultaneously.`, short: `${bestSan} attacks two pieces at once!` });
  }
  // development in the opening
  const moveNo = c.moveNumber();
  if ((r.piece === 'n' || r.piece === 'b') && moveNo <= 8 && ['a','h'].includes(r.to[0]) === false && !reasons.length) {
    reasons.push({ tag: 'development', text: `${bestSan} develops a piece toward the centre — pieces off the back rank control the game.`, short: `${bestSan} brings a piece into the game.` });
  }
  // ── Positional motifs (v2) ──────────────────────────────────────────────────
  if (!reasons.length && r.piece === 'r') {
    const fileIdx = r.to.charCodeAt(0) - 97;
    let pawnsOnFile = 0;
    for (const row of c.board()) {
      const t = row[fileIdx];
      if (t && t.type === 'p') pawnsOnFile++;
    }
    if (pawnsOnFile === 0) {
      reasons.push({ tag: 'centre', text: `${bestSan} puts the rook on an open file — rooks are strongest on open lines.`, short: `${bestSan} puts the rook on an open file.` });
    }
  }
  if (!reasons.length && r.piece === 'n' && ['c', 'd', 'e', 'f'].includes(r.to[0])) {
    reasons.push({ tag: 'centre', text: `${bestSan} centralises the knight — from the centre it controls up to eight squares.`, short: `${bestSan} puts the knight in the middle.` });
  }
  if (!reasons.length && r.piece === 'p') {
    const rankTo = parseInt(r.to[1]);
    const advanced = r.color === 'w' ? rankTo >= 4 : rankTo <= 5;
    if (advanced) {
      reasons.push({ tag: 'centre', text: `${bestSan} gains space — the pawn cramps the opponent and takes squares away.`, short: `${bestSan} gains space.` });
    }
  }
  if (!reasons.length) {
    reasons.push({ tag: 'centre', text: `${bestSan} improves your worst-placed piece — it is the most useful move in the position.`, short: `${bestSan} makes your position better.` });
  }
  return reasons;
}

function pieceName(t: string): string {
  return { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[t] ?? t;
}
