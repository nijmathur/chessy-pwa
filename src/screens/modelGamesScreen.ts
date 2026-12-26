import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { MODEL_GAMES, type ModelGame } from '../curriculum/modelGames';

/**
 * Model games — step through famous miniatures move by move with comments.
 */
export function modelGamesScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="lessons-screen">
      <div class="lessons-title">🏆 Model Games</div>
      <button class="lessons-back" id="mg-back-btn">← All Lessons</button>
      <div class="review-status" style="padding:0 12px">Step through classic games with comments on every key move.</div>
      <div id="mg-list" class="lessons-grid" style="padding:0 12px"></div>
      <div id="mg-player" style="display:none">
        <div class="session-board-area"><canvas id="mg-canvas"></canvas></div>
        <div class="session-info" id="mg-info"></div>
        <div class="session-feedback" id="mg-feedback" aria-live="polite"></div>
        <div class="panel-btns" id="mg-btns"></div>
      </div>
      <div class="panel-btns">
        <button class="btn-secondary" id="mg-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const listEl = root.querySelector('#mg-list') as HTMLElement;
  const playerEl = root.querySelector('#mg-player') as HTMLElement;
  const infoEl = root.querySelector('#mg-info') as HTMLElement;
  const feedbackEl = root.querySelector('#mg-feedback') as HTMLElement;
  const btnsEl = root.querySelector('#mg-btns') as HTMLElement;
  const board = new ChessBoard(root.querySelector('#mg-canvas') as HTMLCanvasElement);
  let killed = false;

  listEl.innerHTML = MODEL_GAMES.map(g => `
    <button class="lesson-card" data-id="${g.id}">
      <span class="lesson-card-icon">🏆</span>
      <span class="lesson-card-title">${g.title}</span>
      <span class="lesson-card-kind">${g.players.split(' vs ')[0].length ? g.players : ''} · ${g.year}</span>
      <span class="ts-short-desc">${g.intro}</span>
    </button>`).join('');

  listEl.querySelectorAll('.lesson-card').forEach(el => el.addEventListener('click', () => {
    const g = MODEL_GAMES.find(x => x.id === (el as HTMLElement).dataset.id);
    if (g) showGame(g);
  }));

  root.querySelector('#mg-back-btn')!.addEventListener('click', () => navigate({ to: 'lessons' }));
  root.querySelector('#mg-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));

  function showGame(game: ModelGame): void {
    listEl.style.display = 'none';
    playerEl.style.display = 'block';

    let step = 0; // plies shown (0 = start position)
    const positions: string[] = [new Chess().fen()];
    let lastMove: { from: string; to: string } | null = null;
    {
      const c = new Chess();
      for (const m of game.moves) {
        c.move(m.san);
        positions.push(c.fen());
      }
    }

    const draw = (): void => {
      let lmFrom: string | null = lastMove?.from ?? null;
      let lmTo: string | null = lastMove?.to ?? null;
      board.render({
        fen: positions[step],
        playerColor: 'w',
        selectedSquare: null, targetSquares: new Set(),
        lastMoveFrom: lmFrom, lastMoveTo: lmTo,
        suggestedFrom: null, suggestedTo: null,
      });
      if (step === 0) {
        infoEl.innerHTML = `<strong>${game.title}</strong> — ${game.players}, ${game.year}. ${game.intro}`;
        feedbackEl.textContent = '';
      } else {
        const mv = game.moves[step - 1];
        const num = Math.ceil(step / 2);
        const prefix = step % 2 === 1 ? `${num}. ` : `${num}… `;
        feedbackEl.className = 'session-feedback';
        feedbackEl.textContent = mv.comment ?? '';
        infoEl.innerHTML = `<strong>${prefix}${mv.san}</strong> — ${step}/${game.moves.length} moves`
          + (step === game.moves.length ? ' · <span style="color:var(--accent)">Game over!</span>' : '');
      }
      showButtons();
    };

    const showButtons = (): void => {
      btnsEl.innerHTML = '';
      const mk = (label: string, fn: () => void, disabled = false): void => {
        const b = document.createElement('button');
        b.className = 'btn-secondary';
        b.textContent = label;
        b.disabled = disabled;
        b.addEventListener('click', fn);
        btnsEl.appendChild(b);
      };
      mk('◀ Back', () => { if (step > 0) { step--; lastMove = null; draw(); } }, step === 0);
      mk(step === game.moves.length ? '↺ Restart' : '▶ Next move', () => {
        if (step < game.moves.length) {
          // compute the from/to squares of the next move for highlighting
          const probe = new Chess(positions[step]);
          const res = probe.move(game.moves[step].san);
          lastMove = res ? { from: res.from, to: res.to } : null;
          step++;
          draw();
        } else {
          step = 0; lastMove = null; draw();
        }
      });
      mk('← All Lessons', () => navigate({ to: 'lessons' }));
    };

    draw();
  }

  return () => { killed = true; board.destroy(); void killed; };
}
