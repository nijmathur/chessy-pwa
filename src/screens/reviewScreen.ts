import { navigate } from '../main';
import { buildPgn, downloadPgn, type PgnResult } from '../board/moveGuard';
import { Chess } from 'chess.js';
import { MOVE_CLASS_LABEL, MOVE_CLASS_NAG } from '../engine/winprob';
import { StockfishClient, reviewGame, winPercentForMover } from '../engine/stockfishClient';
import { whatWentWrong, whatTheBestMoveBuys } from '../engine/explanations';
import { dbGet, dbPut } from '../storage/db';

export interface ReviewParams {
  gameId: string;
}

export interface ReviewSummary {
  accuracy: number;
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  reviewedAt: number;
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
  review?: ReviewSummary;
}

export function reviewScreen(root: HTMLElement, params: ReviewParams): () => void {
  root.innerHTML = `
    <div class="review-screen">
      <div class="review-title">Game Review</div>
      <div class="review-status" id="rev-status">Loading engine…</div>
      <div class="review-accuracy hidden" id="rev-accuracy"></div>
      <hr class="sep">
      <div class="review-list scroll-y" id="rev-list"></div>
      <div class="review-moments" id="rev-moments"></div>
      <div class="panel-btns">
        <button class="btn-secondary" id="rev-pgn-btn">Download annotated PGN</button>
        <button class="btn-secondary" id="rev-replay-btn">Blunder Gym</button>
        <button class="btn-secondary" id="rev-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const statusEl = root.querySelector('#rev-status')!;
  const accuracyEl = root.querySelector('#rev-accuracy') as HTMLElement;
  const listEl = root.querySelector('#rev-list') as HTMLElement;
  const momentsEl = root.querySelector('#rev-moments') as HTMLElement;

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

    // Persist the review summary on the game record (progress dashboard reads this)
    await dbPut('games', {
      ...(game as ArchivedGame),
      review: {
        accuracy: acc,
        blunders: countClass(plies, 'blunder'),
        mistakes: countClass(plies, 'mistake'),
        inaccuracies: countClass(plies, 'inaccuracy'),
        reviewedAt: Date.now(),
      },
    });
  })().catch(e => { statusEl.textContent = 'Review failed: ' + e.message; });

  function countClass(ps: typeof plies, cls: string): number {
    return ps.filter(p => p.cls === cls).length;
  }

  function renderList(): void {
    listEl.innerHTML = '';
    plies.forEach((p, i) => {
      const row = document.createElement('div');
      row.className = 'review-row';
      const mark = p.cls === 'best' || p.cls === 'good' ? '' : ' ' + MOVE_CLASS_NAG[p.cls];
      row.textContent = `${Math.floor(i / 2) + 1}${i % 2 === 0 ? '.' : '…'} ${p.san}${mark}`;
      row.dataset.cls = p.cls;
      listEl.appendChild(row);
    });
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
      const wrong = whatWentWrong(fenBefore, playedUci).map(r => r.text);
      const right = best ? whatTheBestMoveBuys(fenBefore, best).map(r => r.text) : [];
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
          ${best ? `<button class="btn-secondary moment-drill" data-fen="${fenBefore}" data-best="${best}">Add to Blunder Gym</button>` : ''}
        </div>`);
    });
    momentsEl.innerHTML = cards.length
      ? cards.join('')
      : '<div class="moment-card">No significant mistakes found — well played!</div>';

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
