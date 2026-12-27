import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { applyMove } from '../board/moveGuard';
import { dbAll, dbPut, dbDelete, dbGet } from '../storage/db';
import { newCard, grade, pickDue, isDue, type Card } from '../learning/srs';
import { updateRating } from '../learning/rating';
import { puzzleDifficulty } from '../learning/skill';
import { recordDaily } from '../learning/daily';
import { PUZZLES, type Puzzle } from '../curriculum/puzzles';
import { STEPS, stepPuzzles } from '../curriculum/steps';

export interface SessionParams { stepId?: string; mode?: 'sprint' | 'free' }

/**
 * Daily session — the habit loop:
 *   due cards (blunders + puzzles) → new puzzle if none due.
 * All state local (IndexedDB); nothing leaves the device.
 */

export function sessionScreen(root: HTMLElement, params?: SessionParams): () => void {
  root.innerHTML = `
    <div class="session-screen">
      <div class="review-title">Daily Training</div>
      <div class="session-status" id="ses-status" aria-live="polite"></div>
      <details class="gym-explainer">
        <summary>🤔 What is this screen — and the Blunder Gym?</summary>
        <p><strong>Daily Training</strong> mixes new puzzles with spaced-repetition reviews of
        puzzles and <strong>your own game blunders</strong>. Every correct answer pushes the next
        review further out (1 → 3 → 7 → 16 → 35 days); a miss brings it back sooner.</p>
        <p>The <strong>Blunder Gym</strong> is the part made of your own mistakes: in a Game Review
        you tap “Add to Blunder Gym” on a moment, and that exact position reappears here as
        “Review — your own blunder” until you master it.</p>
      </details>
      <div class="session-board-area" id="ses-board-area">
        <canvas id="ses-canvas"></canvas>
      </div>
      <div class="session-info" id="ses-info"></div>
      <div class="session-feedback" id="ses-feedback" aria-live="assertive"></div>
      <button class="btn-primary" id="ses-next-btn" style="display:none">Next puzzle →</button>
      <div class="panel-btns">
        <button class="btn-secondary" id="ses-free-btn" title="Endless puzzles that do not change your schedule or rating">♾ Free practice</button>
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
    if (freeMode) { await freeNext(); return; }
    if (sprintMode) {
      if (sprintOver) { sprintOver = false; sprintRestart = true; }
      await sprintNext();
      return;
    }
    if (stepMode) {
      if (awaitingNewCycle) {
        awaitingNewCycle = false;
        stepCycle++;
        stepCycleStart = Date.now();
        stepSolved = new Set();
        stepFirstTry = 0;
        stepWrong = [];
        stepIdx = 0;
        stepQueue = [...stepAll];
      }
      await stepNext();
      return;
    }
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
  let levelRating = 1000;                // from the placement test (puzzle-rating scale)

  // ── Step / Woodpecker mode (training path) ─────────────────────────────────
  const stepMode = params?.stepId ? STEPS.find(s => s.id === params.stepId) ?? null : null;
  const stepAll: Puzzle[] = stepMode ? stepPuzzles(stepMode) : [];
  let stepQueue: Puzzle[] = [];
  let stepIdx = 0;
  let stepWrong: Puzzle[] = [];
  let stepCycle = 1;
  let stepCycleStart = 0;
  let stepSolved = new Set<string>();
  let stepFirstTry = 0;
  let awaitingNewCycle = false;

  // ── Calculation sprint (T4): 5 harder puzzles, 60s each ────────────────────
  const sprintMode = params?.mode === 'sprint';
  const SPRINT_TIME = 60;
  let sprintQueue: Puzzle[] = [];
  let sprintIdx = 0;
  let sprintCorrect = 0;
  let sprintStart = 0;
  let sprintTimer: ReturnType<typeof setInterval> | null = null;
  let sprintDeadline = 0;
  let sprintOver = false;

  // ── Free practice ("endless"): no cards, no rating, no schedule changes ────
  const freeMode = params?.mode === 'free';
  let freeCount = 0;

  (async () => {
    cards = await sanitizeCards(await dbAll<CardWithPuzzle>('cards'));
    const placement = await dbGet<{ band: number; rating?: number }>('profile', 'placement').catch(() => undefined);
    if (placement?.rating) levelRating = placement.rating;
    if (stepMode) {
      stepQueue = [...stepAll];
      stepCycleStart = Date.now();
      await stepNext();
      return;
    }
    if (freeMode) { await freeNext(); return; }
    if (sprintMode) {
      const pool = PUZZLES.filter(p => p.band >= 2);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      sprintQueue = pool.slice(0, 5);
      sprintStart = Date.now();
      await sprintNext();
      return;
    }
    await next();
  })();

  let sprintRestart = false;

  async function freeNext(): Promise<void> {
    solved = false; selected = null; targets = new Set(); boardFen = null;
    feedbackEl.textContent = ''; feedbackEl.className = 'session-feedback';
    nextBtn.style.display = 'none';
    let idx = Math.floor(Math.random() * PUZZLES.length);
    if (current && PUZZLES[idx].id === current.puzzle.id) idx = (idx + 1) % PUZZLES.length;
    const puzzle = PUZZLES[idx];
    current = { card: null, puzzle };
    statusEl.textContent = `♾ Free practice — no schedule changes · solved ${freeCount}`;
    await renderPuzzle();
  }

  async function sprintNext(): Promise<void> {
    if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; }
    if (sprintRestart) {
      sprintRestart = false;
      const pool = PUZZLES.filter(p => p.band >= 2);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      sprintQueue = pool.slice(0, 5);
      sprintIdx = 0; sprintCorrect = 0; sprintStart = Date.now();
    }
    if (sprintIdx >= sprintQueue.length) {
      sprintOver = true;
      const secs = Math.round((Date.now() - sprintStart) / 1000);
      statusEl.textContent = `🧮 Sprint complete — ${sprintCorrect}/${sprintQueue.length} solved in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      boardArea.style.display = 'none';
      infoEl.innerHTML = `<strong>Calculation sprint</strong> — ${sprintCorrect} of ${sprintQueue.length} solved. Try again to beat that.`;
      feedbackEl.textContent = '';
      feedbackEl.className = 'session-feedback';
      nextBtn.textContent = '🔁 New sprint';
      nextBtn.style.display = 'block';
      return;
    }
    const puzzle = sprintQueue[sprintIdx];
    current = { card: cards.find(c => c.id === 'puzzle:' + puzzle.id) ?? null, puzzle };
    solved = false; selected = null; targets = new Set(); boardFen = null;
    feedbackEl.textContent = '';
    feedbackEl.className = 'session-feedback';
    nextBtn.style.display = 'none';
    sprintDeadline = Date.now() + SPRINT_TIME * 1000;
    const tick = (): void => {
      const left = Math.max(0, Math.ceil((sprintDeadline - Date.now()) / 1000));
      statusEl.textContent = `🧮 Calculation sprint · ${sprintIdx + 1}/${sprintQueue.length} · ${left}s left`;
      if (left === 0 && !solved) {
        if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; }
        solved = true;
        feedbackEl.textContent = '⏱ Out of time! ';
        feedbackEl.className = 'session-feedback wrong';
        void handleAnswer(false);
      }
    };
    tick();
    sprintTimer = setInterval(tick, 250);
    await renderPuzzle();
  }

  async function stepNext(): Promise<void> {
    if (stepIdx >= stepQueue.length) {
      if (stepWrong.length > 0) {
        stepQueue = stepWrong.splice(0);
        stepIdx = 0;
      } else {
        await stepCycleComplete();
        return;
      }
    }
    const puzzle = stepQueue[stepIdx++];
    current = {
      card: cards.find(c => c.id === 'puzzle:' + puzzle.id) ?? null,
      puzzle,
    };
    solved = false; selected = null; targets = new Set(); boardFen = null;
    feedbackEl.textContent = '';
    feedbackEl.className = 'session-feedback';
    nextBtn.style.display = 'none';
    statusEl.textContent = `🎯 ${stepMode!.title} · cycle ${stepCycle} · ${stepIdx}/${stepQueue.length}`;
    await renderPuzzle();
  }

  async function stepCycleComplete(): Promise<void> {
    const secs = Math.round((Date.now() - stepCycleStart) / 1000);
    const timeStr = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const total = stepAll.length;
    let best = secs;
    try {
      const stats = ((await dbGet<Record<string, any>>('profile', 'stepStats')) ?? { key: 'stepStats' });
      const rec = stats[stepMode!.id] ?? { cycles: 0, bestTime: null, lastTime: null };
      rec.cycles = (rec.cycles ?? 0) + 1;
      rec.lastTime = secs;
      if (rec.bestTime == null || secs < rec.bestTime) rec.bestTime = secs;
      rec.firstTry = stepFirstTry; rec.totalPuzzles = total;
      stats[stepMode!.id] = rec;
      await dbPut('profile', stats);
      best = rec.bestTime ?? secs;
    } catch { /* stats are optional */ }
    const bestStr = `${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}`;
    statusEl.textContent = `✅ Cycle ${stepCycle} complete — ${timeStr} · ${stepFirstTry}/${total} on first try`;
    boardArea.style.display = 'none';
    infoEl.innerHTML = `<strong>${stepMode!.title}</strong> — Woodpecker training: repeat the whole set from memory and beat your time. Best so far: ${bestStr}.`;
    feedbackEl.textContent = '';
    feedbackEl.className = 'session-feedback';
    nextBtn.textContent = `🔁 Cycle ${stepCycle + 1} — beat ${timeStr}`;
    nextBtn.style.display = 'block';
    awaitingNewCycle = true;
  }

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

  const freeBtn = root.querySelector('#ses-free-btn') as HTMLButtonElement;
  if (freeMode) freeBtn.style.display = 'none';
  else freeBtn.addEventListener('click', () => navigate({ to: 'session', params: { mode: 'free' } }));
  const menuBtn = root.querySelector('#ses-menu-btn') as HTMLButtonElement;
  if (stepMode) menuBtn.textContent = '← Lessons';
  menuBtn.addEventListener('click', () => navigate({ to: stepMode ? 'lessons' : 'start' }));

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
      // unseen puzzles, nearest to the player's estimated rating first
      const rr = await dbGet<{ rating?: number }>('profile', 'rating').catch(() => undefined);
      const estRating = rr?.rating ?? levelRating;
      const pool = PUZZLES
        .filter(p => !mastered.has('puzzle:' + p.id))
        .sort((a, b) => Math.abs(puzzleDifficulty(a) - estRating) - Math.abs(puzzleDifficulty(b) - estRating));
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
      const nearest = pool.filter(p => Math.abs(puzzleDifficulty(p) - estRating) === Math.abs(puzzleDifficulty(pool[0]) - estRating));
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
    if (stepMode) {
      if (correct) {
        if (!stepSolved.has(current.puzzle.id)) { stepSolved.add(current.puzzle.id); stepFirstTry++; }
      } else {
        stepWrong.push(current.puzzle);
      }
    }
    if (sprintMode) {
      if (sprintTimer) { clearInterval(sprintTimer); sprintTimer = null; }
      if (correct) sprintCorrect++;
      sprintIdx++;
    }
    if (correct) {
      feedbackEl.textContent = '✓ Correct!';
      feedbackEl.className = 'session-feedback correct';
    } else {
      feedbackEl.textContent = `✗ Not quite — the answer is ${current.puzzle.answer.slice(0, 2)}→${current.puzzle.answer.slice(2, 4)}. ${current.puzzle.teaching}`;
      feedbackEl.className = 'session-feedback wrong';
    }

    if (freeMode) {
      if (correct) freeCount++;
      try { await recordDaily(1); } catch { /* best-effort */ }
    } else if (current.card) {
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

    // Local puzzle rating + per-theme accuracy (profile store, best-effort)
    if (!freeMode) try {
      const rp = await dbGet<{ rating?: number; games?: number }>('profile', 'rating');
      const rating = updateRating(rp?.rating ?? levelRating, puzzleDifficulty(current.puzzle), correct);
      await dbPut('profile', { key: 'rating', rating, games: (rp?.games ?? 0) + 1 });
      // trajectory for the Progress chart (last 300 answers)
      const hist = (await dbGet<{ key: string; points: { t: number; r: number }[] }>('profile', 'ratingHistory'))
        ?? { key: 'ratingHistory', points: [] };
      hist.points.push({ t: Date.now(), r: rating });
      if (hist.points.length > 300) hist.points = hist.points.slice(-300);
      await dbPut('profile', hist);
    } catch { /* a nicety, never blocks the flow */ }
    if (!freeMode) try {
      const ts = (await dbGet<Record<string, any>>('profile', 'themeStats')) ?? { key: 'themeStats' };
      const theme = current.puzzle.theme;
      const rec = ts[theme] ?? { attempts: 0, correct: 0 };
      rec.attempts++; if (correct) rec.correct++;
      ts[theme] = rec;
      await dbPut('profile', ts);
    } catch { /* best-effort */ }
    if (!freeMode) {
      try { await recordDaily(1); } catch { /* best-effort */ }
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate(correct ? 12 : [35, 40, 35]); } catch { /* unsupported */ }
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

  return () => { killed = true; if (sprintTimer) clearInterval(sprintTimer); board.destroy(); };
}

function themeLabel(theme: Puzzle['theme']): string {
  return {
    hanging: 'Hanging pieces', mate1: 'Mate in 1', fork: 'Fork',
    pin: 'Pin', skewer: 'Skewer', discovered: 'Discovered attack', endgame: 'Endgame',
  }[theme];
}

export { isDue };
