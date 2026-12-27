import { navigate } from '../main';
import { applyMove, buildPgn, downloadPgn, type PgnResult } from '../board/moveGuard';
import { Chess } from 'chess.js';
import { MOVE_CLASS_LABEL, MOVE_CLASS_NAG } from '../engine/winprob';
import { StockfishClient, reviewGame, winPercentForMover } from '../engine/stockfishClient';
import { whatWentWrong, whatTheBestMoveBuys } from '../engine/explanations';
import { getKidWords } from '../board/sound';
import { dbGet, dbPut } from '../storage/db';
import { ChessBoard } from '../board/ChessBoard';

export interface ReviewParams {
  gameId: string;
}

export interface ReviewSummary {
  accuracy: number;
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  reviewedAt: number;
  /** Counts of teachable-moment reasons (tags) across the player's mistakes — feeds the blunder heatmap. */
  momentTags?: Record<string, number>;
}

export interface ArchivedGame {
  id: string;
  date: number;
  fensBefore: string[];
  uciMoves: string[];
  sanMoves: string[];
  playerColor: 'w' | 'b';
  difficulty: string;
  result: PgnResult;
  /** From imported PGN headers (optional). */
  white?: string;
  black?: string;
  event?: string;
  review?: ReviewSummary;
}

export function reviewScreen(root: HTMLElement, params: ReviewParams): () => void {
  root.innerHTML = `
    <div class="review-screen">
      <div class="review-title">Game Review</div>
      <div class="review-status" id="rev-status">Loading engine…</div>
      <div class="review-accuracy hidden" id="rev-accuracy"></div>
      <div class="session-board-area" id="rev-board-area">
        <canvas id="rev-canvas"></canvas>
      </div>
      <div class="review-caption" id="rev-caption">Tap a move or a moment below to see it on the board.</div>
      <div class="review-list scroll-y" id="rev-list"></div>
      <details class="gym-explainer">
        <summary>🤔 What is the Blunder Gym?</summary>
        <p>“Add to Blunder Gym” saves this exact position (with the engine’s best move) into your
        practice queue. It then comes back in <strong>Daily Training</strong> labelled
        “Review — your own blunder”, and spaced repetition keeps bringing it up — after 1, 3, 7,
        16, then 35 days — until you find the right move consistently.</p>
        <p>Think of it as a gym where the exercises are <strong>your own mistakes</strong>:
        the fastest way to stop making them.</p>
      </details>
      <div class="review-moments" id="rev-moments"></div>
      <div class="panel-btns">
        <button class="btn-secondary" id="rev-pgn-btn">Download annotated PGN</button>
        <button class="btn-secondary" id="rev-replay-btn" title="Open Daily Training to practise blunder positions from your games">🎯 Blunder Gym</button>
        <button class="btn-secondary" id="rev-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const statusEl = root.querySelector('#rev-status')!;
  const accuracyEl = root.querySelector('#rev-accuracy') as HTMLElement;
  const listEl = root.querySelector('#rev-list') as HTMLElement;
  const momentsEl = root.querySelector('#rev-moments') as HTMLElement;
  const captionEl = root.querySelector('#rev-caption') as HTMLElement;
  const board = new ChessBoard(root.querySelector('#rev-canvas') as HTMLCanvasElement);

  let game: ArchivedGame | undefined;
  let plies: import('../engine/stockfishClient').PlyReview[] = [];
  let sf = new StockfishClient();
  let killed = false;

  (async () => {
    game = await dbGet<ArchivedGame>('games', params.gameId);
    if (!game) {
      statusEl.textContent = 'Game not found.';
      return;
    }
    statusEl.textContent = 'Analysing with Stockfish…';

    plies = await reviewGame(
      game.fensBefore, game.uciMoves, game.sanMoves, sf, 12,
      (i, total) => { if (i % 4 === 0) statusEl.textContent = `Analysing move ${i}/${total}…`; },
    );
    if (killed) return;

    // Accuracy for the player's own moves only
    const playerPlies = plies.filter((_, i) =>
      ((game as ArchivedGame).playerColor === 'w') === (i % 2 === 0));
    const acc = playerPlies.length
      ? Math.round(playerPlies.reduce((s, p) => s + p.accuracy, 0) / playerPlies.length)
      : 100;
    accuracyEl.classList.remove('hidden');
    accuracyEl.textContent = `Your accuracy: ${acc}%`;

    statusEl.textContent = `Reviewed ${plies.length} moves — ${countClass(plies, 'blunder')} blunder(s), ${countClass(plies, 'mistake')} mistake(s), ${countClass(plies, 'inaccuracy')} inaccuracy(ies).`;

    renderList();
    renderMoments();

    // Aggregate teachable-moment reasons into a tag histogram (blunder heatmap
    // on the Progress screen). Every player mistake counts at least once.
    const momentTags: Record<string, number> = {};
    plies.forEach((p, i) => {
      const isPlayerPly = ((game as ArchivedGame).playerColor === 'w') === (i % 2 === 0);
      if (!isPlayerPly || (p.cls !== 'blunder' && p.cls !== 'mistake' && p.cls !== 'inaccuracy')) return;
      const fenBefore = (game as ArchivedGame).fensBefore[i];
      const playedUci = (game as ArchivedGame).uciMoves[i];
      const reasons = whatWentWrong(fenBefore, playedUci);
      if (reasons.length === 0) {
        momentTags['other'] = (momentTags['other'] ?? 0) + 1;
      } else {
        for (const r of reasons) momentTags[r.tag] = (momentTags[r.tag] ?? 0) + 1;
      }
    });

    // Persist the review summary on the game record (progress dashboard reads this)
    await dbPut('games', {
      ...(game as ArchivedGame),
      review: {
        accuracy: acc,
        blunders: countClass(plies, 'blunder'),
        mistakes: countClass(plies, 'mistake'),
        inaccuracies: countClass(plies, 'inaccuracy'),
        reviewedAt: Date.now(),
        momentTags,
      },
    });
  })().catch(e => { statusEl.textContent = 'Review failed: ' + e.message; });

  function countClass(ps: typeof plies, cls: string): number {
    return ps.filter(p => p.cls === cls).length;
  }

  const CLASS_SYMBOL: Record<string, string> = { inaccuracy: '?!', mistake: '?', blunder: '??' };

  // ── "Try it yourself" mode: the player attempts the best move on the board ──
  let tryState: {
    ply: number;
    best: string;
    chess: Chess;
    orientation: 'w' | 'b';
    selected: string | null;
    targets: Set<string>;
  } | null = null;

  function renderTry(): void {
    if (!tryState) return;
    const t = tryState;
    board.render({
      fen: t.chess.fen(),
      playerColor: t.orientation,
      selectedSquare: t.selected,
      targetSquares: t.targets,
      lastMoveFrom: null, lastMoveTo: null,
      suggestedFrom: null, suggestedTo: null,
    });
  }

  function startTry(ply: number): void {
    if (!game) return;
    const fen = game.fensBefore[ply];
    const best = plies[ply]?.bestUci;
    if (!fen || !best) return;
    tryState = {
      ply,
      best: best.slice(0, 4),
      chess: new Chess(fen),
      orientation: new Chess(fen).turn() === 'w' ? 'w' : 'b',
      selected: null,
      targets: new Set(),
    };
    renderTry();
    captionEl.innerHTML = `🎯 <strong>Your turn</strong> — find the best move (move ${Math.floor(ply / 2) + 1}). Tap a piece, then its square.`;
    board.onSquareClick = (sq: string) => handleTryClick(sq);
  }

  function handleTryClick(sq: string): void {
    const t = tryState;
    if (!t || !game) return;
    const piece = t.chess.get(sq as never);
    if (piece && piece.color === t.chess.turn()) {
      t.selected = sq;
      t.targets = new Set(t.chess.moves({ verbose: true, square: sq as never }).map(m => m.to));
      renderTry();
      return;
    }
    if (t.selected && t.targets.has(sq)) {
      const cand = t.chess.moves({ verbose: true, square: t.selected as never }).find(m => m.to === sq);
      const mv = cand ? applyMove(t.chess, { from: t.selected, to: sq, promotion: cand.promotion }) : null;
      if (mv) {
        const uci = t.selected + sq;
        if (uci === t.best) {
          captionEl.innerHTML = `✓ <strong>That's it — ${mv.san}</strong> is the best move!`;
        } else {
          captionEl.innerHTML = `✗ ${mv.san} isn't the best move here — try again (the clue is in the moment card).`;
          t.chess = new Chess(game.fensBefore[t.ply]);
        }
        t.selected = null; t.targets = new Set();
        renderTry();
      }
      return;
    }
    t.selected = null; t.targets = new Set();
    renderTry();
  }

  /** Show the position BEFORE ply i on the board: olive = played, blue = engine. */
  function showPly(i: number): void {
    board.onSquareClick = null;
    tryState = null;
    if (!game || !game.fensBefore[i]) return;
    const before = new Chess(game.fensBefore[i]);
    const mover = before.turn() === 'w' ? 'w' : 'b';
    const played = game.uciMoves[i];
    const p = plies[i];
    const best = p?.bestUci ?? null;
    board.render({
      fen: game.fensBefore[i],
      playerColor: mover,
      selectedSquare: null,
      targetSquares: new Set(),
      lastMoveFrom: played.slice(0, 2),
      lastMoveTo: played.slice(2, 4),
      suggestedFrom: best ? best.slice(0, 2) : null,
      suggestedTo: best ? best.slice(2, 4) : null,
    });
    const cls = p && CLASS_SYMBOL[p.cls] ? ` [${CLASS_SYMBOL[p.cls]}]` : '';
    captionEl.innerHTML = `<strong>${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'} ${game.sanMoves[i]}${cls}</strong>`
      + ` — <span style="color:#C6C96A">olive</span> = your move`
      + (best ? ` · <span style="color:#7FB2FF">blue</span> = engine's best` : '');
    // highlight the active move row
    listEl.querySelectorAll('.review-row').forEach((el, idx) => {
      el.classList.toggle('active', idx === i);
    });
  }

  function renderList(): void {
    listEl.innerHTML = '';
    plies.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'review-row';
      const mark = p.cls === 'best' || p.cls === 'good' ? '' : ' ' + MOVE_CLASS_NAG[p.cls];
      row.textContent = `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'} ${p.san}${mark}`;
      row.dataset.cls = p.cls;
      row.style.cursor = 'pointer';
      row.addEventListener('click', () => showPly(i));
      listEl.appendChild(row);
    });
    if (plies.length > 0) showPly(0);
  }

  function renderMoments(): void {
    if (!game) return;
    const cards: string[] = [];
    plies.forEach((p, i) => {
      const isPlayerPly = ((game as ArchivedGame).playerColor === 'w') === (i % 2 === 0);
      if (!isPlayerPly || (p.cls !== 'blunder' && p.cls !== 'mistake' && p.cls !== 'inaccuracy')) return;

      const fenBefore = (game as ArchivedGame).fensBefore[i];
      const playedUci = (game as ArchivedGame).uciMoves[i];
      const best = p.bestUci;

      // Both halves of the teachable moment:
      //  1) what went wrong with the move you played
      //  2) what the engine's move buys instead
      const kid = getKidWords();
      const pick = (r: { text: string; short?: string }): string => (kid ? (r.short ?? r.text) : r.text);
      const wrong = whatWentWrong(fenBefore, playedUci).map(pick);
      const right = best ? whatTheBestMoveBuys(fenBefore, best).map(pick) : [];
      if (wrong.length === 0 && right.length === 0) {
        wrong.push(`${MOVE_CLASS_LABEL[p.cls]} — the engine's evaluation dropped noticeably.`);
      }
      const bestSan = best
        ? (new Chess(fenBefore).moves({ verbose: true })
            .find(m => m.from + m.to === best.slice(0, 4))?.san ?? best)
        : null;

      cards.push(`
        <div class="moment-card" data-ply="${i}">
          <div class="moment-head">${MOVE_CLASS_LABEL[p.cls]}: ${p.san} <span class="moment-nag">${MOVE_CLASS_NAG[p.cls]}</span></div>
          <div class="moment-eval">win chance: ${Math.round(p.winBefore)}% → ${Math.round(p.winAfter)}%</div>
          ${wrong.length ? `<div class="moment-why"><strong>What went wrong:</strong></div>${wrong.map(t => `<div class="moment-why">• ${t}</div>`).join('')}` : ''}
          ${bestSan ? `<div class="moment-why"><strong>Better: ${bestSan}</strong></div>` : ''}
          ${right.map(t => `<div class="moment-why">• ${t}</div>`).join('')}
          ${best ? `<div class="moment-btns">
            <button class="btn-secondary moment-try" data-ply="${i}" title="Try to find the best move yourself before reading the answer">🎯 Try it</button>
            <button class="btn-secondary moment-play" data-ply="${i}" title="Start a free game from this position">▶ Play from here</button>
            <button class="btn-secondary moment-drill" data-fen="${fenBefore}" data-best="${best}" title="Saves this position as a spaced-repetition card — it comes back in Daily Training until you solve it">Add to Blunder Gym</button>
          </div>` : ''}
        </div>`);
    });
    momentsEl.innerHTML = cards.length
      ? cards.join('')
      : '<div class="moment-card">No significant mistakes found — well played!</div>';

    momentsEl.querySelectorAll('.moment-card[data-ply]').forEach(card => {
      const ply = parseInt((card as HTMLElement).dataset.ply ?? '-1', 10);
      if (ply < 0) return;
      (card as HTMLElement).style.cursor = 'pointer';
      card.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement).closest('.moment-drill, .moment-try, .moment-play')) return;
        showPly(ply);
      });
    });

    // Blunder Gym buttons → create SRS cards
    momentsEl.querySelectorAll('.moment-drill').forEach(btn => {
      btn.addEventListener('click', async () => {
        const fen = (btn as HTMLElement).dataset.fen!;
        const best = (btn as HTMLElement).dataset.best!;
        const id = 'blunder:' + params.gameId + ':' + fen.slice(0, 24);
        const { newCard } = await import('../learning/srs');
        await dbPut('cards', { ...newCard(id, 'blunder'), fen, answer: best });
        (btn as HTMLButtonElement).textContent = 'Added ✓';
        (btn as HTMLButtonElement).disabled = true;
      });
    });
    // "Try it" → attempt the position on the board before reading the answer
    momentsEl.querySelectorAll('.moment-try').forEach(btn => btn.addEventListener('click', () => {
      startTry(parseInt((btn as HTMLElement).dataset.ply ?? '0', 10));
    }));
    // "Play from here" → start a casual game from the position before the move
    momentsEl.querySelectorAll('.moment-play').forEach(btn => btn.addEventListener('click', () => {
      const ply = parseInt((btn as HTMLElement).dataset.ply ?? '0', 10);
      const fen = game?.fensBefore[ply];
      if (!fen) return;
      navigate({ to: 'game', params: { playerColor: new Chess(fen).turn(), difficulty: 'Medium', engine: 'instant', fen } });
    }));
  }

  // Annotated PGN export
  root.querySelector('#rev-pgn-btn')!.addEventListener('click', () => {
    if (!game) return;
    const nags: Record<number, string> = {};
    plies.forEach((p, i) => {
      if (MOVE_CLASS_NAG[p.cls]) nags[i] = MOVE_CLASS_NAG[p.cls];
    });
    const pgn = buildPgn(game.sanMoves, {
      white: (game as ArchivedGame).playerColor === 'w' ? 'Player' : `AI (${game.difficulty})`,
      black: game.playerColor === 'b' ? 'Player' : `AI (${game.difficulty})`,
      result: game.result,
    }, nags);
    downloadPgn(pgn, `chessy-review-${game.id}.pgn`);
  });

  root.querySelector('#rev-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  root.querySelector('#rev-replay-btn')!.addEventListener('click', () => navigate({ to: 'session' }));

  return () => {
    killed = true;
    sf.terminate();
    board.destroy();
  };
}

/** Archive a finished game (called by gameScreen on game over). */
export async function archiveGame(
  fensBefore: string[], uciMoves: string[], sanMoves: string[],
  playerColor: 'w' | 'b', difficulty: string, result: PgnResult,
): Promise<string> {
  const id = 'g' + Date.now();
  await dbPut('games', { id, date: Date.now(), fensBefore, uciMoves, sanMoves, playerColor, difficulty, result });
  return id;
}

/** Evaluate a single FEN — used by discipline mode threat-tagging. */
export async function bestMoveFor(fen: string, depth = 10): Promise<string | null> {
  const sf = new StockfishClient();
  try {
    const r = await sf.eval(fen, depth);
    return r.bestMove;
  } catch {
    return null;
  } finally {
    sf.terminate();
  }
}

// winPercentForMover is exported for screens that want to show eval bars
export { winPercentForMover };
