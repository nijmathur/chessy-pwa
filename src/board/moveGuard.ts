import { Chess, type Move } from 'chess.js';

export interface MoveInput {
  from: string;
  to: string;
  promotion?: string;
}

/**
 * The ONLY sanctioned way to apply a chess move in this app.
 *
 * Safeguards over raw `chess.move()`:
 *   1. Validates the move against the CURRENT legal-move list before applying,
 *      so a malformed or stale UCI string can never corrupt the game state.
 *   2. Never throws — chess.js 1.x `move()` throws on illegal input, which
 *      crashes the screen; here any failure becomes a clean `null`.
 *   3. Requires an exact promotion match (undefined vs q/r/b/n), so a promotion
 *      square can never be filled implicitly.
 */
export function applyMove(chess: Chess, input: MoveInput): Move | null {
  if (chess.isGameOver()) return null;

  const legal = chess.moves({ verbose: true });
  const candidate = legal.find(
    m =>
      m.from === input.from &&
      m.to === input.to &&
      m.promotion === input.promotion,
  );
  if (!candidate) return null;

  try {
    return chess.move({
      from: candidate.from,
      to: candidate.to,
      promotion: candidate.promotion,
    });
  } catch {
    return null;
  }
}

// ── PGN export ────────────────────────────────────────────────────────────────

export type PgnResult = '1-0' | '0-1' | '1/2-1/2' | '*';

export interface PgnMeta {
  white: string;
  black: string;
  /** Result token; '*' while the game is still running. */
  result: PgnResult;
  date?: Date;
  event?: string;
  site?: string;
}

/**
 * Build a standards-compliant PGN string from a SAN move history.
 * moveHistory is one SAN token per ply; even indices are White's moves.
 * nags optionally maps ply index → NAG symbol ('?!', '?', '??').
 */
export function buildPgn(history: string[], meta: PgnMeta, nags?: Record<number, string>): string {
  const d = meta.date ?? new Date();
  const dateStr =
    `${d.getFullYear()}.` +
    `${String(d.getMonth() + 1).padStart(2, '0')}.` +
    `${String(d.getDate()).padStart(2, '0')}`;

  const headers = [
    `[Event "${meta.event ?? 'Chessy casual game'}"]`,
    `[Site "${meta.site ?? 'https://shatranj.nijanand-m.workers.dev'}"]`,
    `[Date "${dateStr}"]`,
    `[White "${meta.white}"]`,
    `[Black "${meta.black}"]`,
    `[Result "${meta.result}"]`,
  ];

  let body = '';
  for (let i = 0; i < history.length; i++) {
    if (i % 2 === 0) body += `${i / 2 + 1}. `;
    const nag = nags?.[i] ?? '';
    body += history[i] + (nag ? nag : '') + ' ';
  }
  body = body.trim();
  const line = meta.result === '*' ? body : `${body} ${meta.result}`.trim();

  return headers.join('\n') + '\n\n' + line + '\n';
}

/** Trigger a browser download of a PGN string. */
export function downloadPgn(pgn: string, filename: string): void {
  const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Integrity check: the SAN history the UI maintains must always match the
 * board's own history length. Desync = the "moves I didn't make" bug class.
 * Logs a warning instead of throwing so the game keeps running.
 */
export function assertHistoryConsistent(
  sanHistory: string[],
  chess: Chess,
  label: string,
): void {
  const boardLen = chess.history().length;
  if (sanHistory.length !== boardLen) {
    console.warn(
      `[chessy] move-history desync (${label}): ` +
        `uiHistory=${sanHistory.length} boardHistory=${boardLen}`,
    );
  }
}

// ── Stale-response gate ───────────────────────────────────────────────────────

/**
 * Guards against the "moves I didn't make" bug: a worker reply arriving after
 * the request it belonged to was superseded (player moved again, New Game was
 * pressed) must never be applied to the current board.
 *
 * Usage: `const reqId = gate.issue(); worker.postMessage({..., reqId});`
 * then in onmessage: `if (!gate.accept(e.data.reqId)) return;`
 */
export class ResponseGate {
  private expected: number | null = null;
  private next = 1;

  /** Issue a request id and mark it as the one response we will accept. */
  issue(): number {
    const id = this.next++;
    this.expected = id;
    return id;
  }

  /** Is this response the one currently in flight? Consumes the slot on success. */
  accept(reqId: number | undefined): boolean {
    if (this.expected === null || reqId !== this.expected) return false;
    this.expected = null;
    return true;
  }

  /** Invalidate any in-flight response (e.g. New Game, screen teardown). */
  invalidate(): void {
    this.expected = null;
  }

  /** True while a request is awaiting its response. */
  get pending(): boolean {
    return this.expected !== null;
  }
}
