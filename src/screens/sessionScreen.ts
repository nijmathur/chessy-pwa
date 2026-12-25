import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { applyMove } from '../board/moveGuard';
import { dbAll, dbPut, dbDelete, dbGet } from '../storage/db';
import { newCard, grade, pickDue, isDue, type Card } from '../learning/srs';
import { PUZZLES, type Puzzle } from '../curriculum/puzzles';

/**
 * Daily session — the habit loop:
 *   due cards (blunders + puzzles) → new puzzle if none due.
 * All state local (IndexedDB); nothing leaves the device.
 */

export function sessionScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="session-screen">
      <div class="review-title">Daily Training</div>
      <div class="session-status" id="ses-status"></div>
      <div class="session-board-area" id="ses-board-area">
        <canvas id="ses-canvas"></canvas>
      </div>
      <div class="session-info" id="ses-info"></div>
      <div class="session-feedback" id="ses-feedback"></div>
      <button class="btn-primary" id="ses-next-btn" style="display:none">Next puzzle →</button>
      <div class="panel-btns">
        <button class="btn-secondary" id="ses-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const canvas = root.querySelector('#ses-canvas') as HTMLCanvasElement;
  const board = new ChessBoard(canvas);
  const boardArea = root.querySelector('#ses-board-area') as HTMLElement;
  const statusEl = root.querySelector('#ses-status')!;
  const infoEl = root.querySelector('#ses-info') as HTMLElement;
  const feedbackEl = root.querySelector('#ses-feedback') as HTMLElement;
  const nextBtn = root.querySelector('#ses-next-btn') as HTMLButtonElement;
  nextBtn.addEventListener('click', async () => {
    cards = await dbAll<CardWithPuzzle>('cards');
    await next();
  });

  interface CardWithPuzzle extends Card { fen: string; answer: string; teaching?: string; theme?: Puzzle['theme']; lastCorrect?: boolean; }
  let cards: CardWithPuzzle[] = [];
  let current: { card: CardWithPuzzle | null; puzzle: Puzzle } | null = null;
  let selected: string | null = null;
  let targets = new Set<string>();
  let solved = false;
  let killed = false;
  let done = 0;
  let boardFen: string | null = null;   // position after the attempted move
  let levelBand = 2;                     // from the placement test (default L2)

  (async () => {
    cards = await sanitizeCards(await dbAll<CardWithPuzzle>('cards'));
    const placement = await dbGet<{ band: number }>('profile', 'placement').catch(() => undefined);
    if (placement?.band) levelBand = placement.band;
    await next();
  })();

  /** Drop cards for puzzles that no longer exist; backfill metadata from
   *  the current puzzle set (heals cards saved by older app versions). */
  async function sanitizeCards(all: CardWithPuzzle[]): Promise<CardWithPuzzle[]> {
    const byId = new Map(PUZZLES.map(p => [p.id, p]));
    const out: CardWithPuzzle[] = [];
    for (const c of all) {
      if (c.id.startsWith('puzzle:')) {
        const pz = byId.get(c.id.slice(7));
        if (!pz) { await dbDelete('cards', c.id); continue; }  // removed puzzle
        const fixed: CardWithPuzzle = {
          ...c, fen: pz.fen, answer: pz.answer,
          teaching: pz.teaching, theme: pz.theme,
        };
        if (c.fen !== fixed.fen || c.answer !== fixed.answer || c.teaching !== fixed.teaching) {
          await dbPut('cards', fixed);
        }
        out.push(fixed);
      } else {
        out.push(c);
      }
    }
    return out;
  }

  root.querySelector('#ses-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));

  async function next(): Promise<void> {
    if (killed) return;
    solved = false;
    selected = null;
    targets = new Set();
    boardFen = null;
    feedbackEl.textContent = '';
    nextBtn.style.display = 'none';

    const due = pickDue(cards, 1, Date.now()) as CardWithPuzzle[];
    if (due.length > 0) {
      current = { card: due[0], puzzle: cardToPuzzle(due[0]) };
      statusEl.textContent = due[0].kind === 'blunder'
        ? `Review — your own blunder (${done} done today)`
        : due[0].lastCorrect === false
          ? `Second look — try again (${done} done today)`
          : `Review — scheduled practice (${done} done today)`;
    } else {
      // fresh puzzle — prefer one without a mastered card yet
      const mastered = new Set(cards.map(c => c.id));
      // unseen puzzles, nearest to the player's level first
      const pool = PUZZLES
        .filter(p => !mastered.has('puzzle:' + p.id))
        .sort((a, b) => Math.abs(a.band - levelBand) - Math.abs(b.band - levelBand));
      if (pool.length === 0) {
        // Everything has been practised — show when the next review is due.
        const nextDue = cards.filter(c => c.id.startsWith('puzzle:') || c.kind === 'puzzle')
          .reduce((min, c) => Math.min(min, c.due), Infinity);
        const when = Number.isFinite(nextDue)
          ? new Date(nextDue).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
          : 'soon';
        statusEl.textContent = `All ${PUZZLES.length} puzzles practised — next review is due ${when}.`;
        boardArea.style.display = 'none';
        infoEl.textContent = 'Completed puzzles never repeat as new — they only return as scheduled reviews. Blunder Gym adds your own game mistakes.';
        nextBtn.style.display = 'none';
        return;
      }
      // take from the closest band: random among the top of the sorted pool
      const nearest = pool.filter(p => Math.abs(p.band - levelBand) === Math.abs(pool[0].band - levelBand));
      const puzzle = nearest[Math.floor(Math.random() * nearest.length)];
      current = { card: null, puzzle };
      const seen = cards.filter(c => c.id.startsWith('puzzle:')).length;
      statusEl.textContent = `New puzzle (${done} done today · ${seen}/${PUZZLES.length} seen)`;
    }
    await renderPuzzle();
  }

  function cardToPuzzle(card: CardWithPuzzle): Puzzle {
    return {
      id: card.id, band: 2,
      theme: card.theme ?? 'hanging',
      fen: card.fen, answer: card.answer,
      teaching: card.teaching
        ?? (card.kind === 'blunder'
          ? 'Spot the best move — this is your own past mistake.'
          : 'Find the best move.'),
    };
  }

  async function renderPuzzle(): Promise<void> {
    if (!current) return;
    boardArea.style.display = 'block';
    const fen = current.puzzle.fen;
    const c = new Chess(fen);
    const heading = current.card
      ? (current.card.kind === 'blunder' ? 'Blunder Gym' : themeLabel(current.puzzle.theme))
      : themeLabel(current.puzzle.theme);
    infoEl.innerHTML = `<strong>${heading}</strong> — ${current.puzzle.teaching}`;
    board.render({
      fen, playerColor: c.turn() === 'w' ? 'w' : 'b',
      selectedSquare: null, targetSquares: new Set(),
      lastMoveFrom: null, lastMoveTo: null, suggestedFrom: null, suggestedTo: null,
    });

    board.onSquareClick = (sq) => {
      if (solved || !current) return;
      const chess = new Chess(fen);
      if (targets.has(sq) && selected) {
        const played = applyMove(chess, { from: selected, to: sq });
        if (played) {
          const correct = (selected + sq) === current.puzzle.answer
            || (selected + sq) === current.puzzle.answer.slice(0, 4);
          boardFen = chess.fen();
          board.render({
            fen: chess.fen(), playerColor: chess.turn() === 'w' ? 'w' : 'b',
            selectedSquare: null, targetSquares: new Set(),
            lastMoveFrom: selected, lastMoveTo: sq, suggestedFrom: null, suggestedTo: null,
          });
          solved = true;
          void handleAnswer(correct);
          return;
        }
      }
      const piece = chess.get(sq as never);
      if (piece && piece.color === chess.turn()) {
        selected = sq;
        targets = new Set(chess.moves({ verbose: true, square: sq as never }).map(m => m.to));
        board.render({
          fen, playerColor: chess.turn() === 'w' ? 'w' : 'b',
          selectedSquare: selected, targetSquares: targets,
          lastMoveFrom: null, lastMoveTo: null, suggestedFrom: null, suggestedTo: null,
        });
      } else {
        selected = null;
        targets = new Set();
      }
    };
  }

  async function handleAnswer(correct: boolean): Promise<void> {
    if (!current) return;
    done++;
    if (correct) {
      feedbackEl.textContent = '✓ Correct!';
      feedbackEl.className = 'session-feedback correct';
    } else {
      feedbackEl.textContent = `✗ Not quite — the answer is ${current.puzzle.answer.slice(0, 2)}→${current.puzzle.answer.slice(2, 4)}. ${current.puzzle.teaching}`;
      feedbackEl.className = 'session-feedback wrong';
    }

    if (current.card) {
      const updated = { ...grade(current.card, correct), lastCorrect: correct };
      await dbPut('cards', updated);
    } else {
      // start tracking this puzzle as a card — keep its metadata so the
      // review re-serve shows the real theme and teaching text
      await dbPut('cards', {
        ...grade(newCard('puzzle:' + current.puzzle.id, 'puzzle'), correct),
        fen: current.puzzle.fen,
        answer: current.puzzle.answer,
        teaching: current.puzzle.teaching,
        theme: current.puzzle.theme,
        lastCorrect: correct,
      });
    }

    // Deliberate pacing: show the result and wait for the player.
    // On a miss, draw the correct move on the board (blue suggestion).
    if (!correct && boardFen) {
      const a = current.puzzle.answer;
      // keep the puzzle's own orientation — do NOT flip the board just
      // because the position after the attempt has the other side to move
      const orientation = new Chess(current.puzzle.fen).turn() === 'w' ? 'w' : 'b';
      board.render({
        fen: boardFen,
        playerColor: orientation,
        selectedSquare: null, targetSquares: new Set(),
        lastMoveFrom: null, lastMoveTo: null,
        suggestedFrom: a.slice(0, 2), suggestedTo: a.slice(2, 4),
      });
      nextBtn.textContent = 'Try again →';
    } else {
      nextBtn.textContent = 'Next puzzle →';
    }
    nextBtn.style.display = 'block';
  }

  return () => { killed = true; board.destroy(); };
}

function themeLabel(theme: Puzzle['theme']): string {
  return {
    hanging: 'Hanging pieces', mate1: 'Mate in 1', fork: 'Fork',
    pin: 'Pin', skewer: 'Skewer', discovered: 'Discovered attack', endgame: 'Endgame',
  }[theme];
}

export { isDue };
