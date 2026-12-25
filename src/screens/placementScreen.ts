import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { applyMove } from '../board/moveGuard';
import { PUZZLES, type Puzzle } from '../curriculum/puzzles';
import { dbPut } from '../storage/db';

/**
 * Placement test: 3 puzzles per band (L1 → L2 → L3). Pass a band with ≥2/3
 * to continue; the highest passed band becomes your starting level.
 * Result stored locally (profile store) — nothing leaves the device.
 */

interface PlacementResult { key: 'placement'; band: number; date: number }

const QUESTIONS_PER_BAND = 3;

export function placementScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="session-screen">
      <div class="review-title">🎯 Find your level</div>
      <div class="session-status" id="pl-status">Answer 3 puzzles per level. Do your best — there's no penalty for a miss.</div>
      <div class="session-board-area" id="pl-board-area"><canvas id="pl-canvas"></canvas></div>
      <div class="session-info" id="pl-info"></div>
      <div class="session-feedback" id="pl-feedback"></div>
      <div class="panel-btns">
        <button class="btn-secondary" id="pl-menu-btn">Main Menu</button>
      </div>
    </div>
  `;
  const board = new ChessBoard(root.querySelector('#pl-canvas') as HTMLCanvasElement);
  const statusEl = root.querySelector('#pl-status') as HTMLElement;
  const infoEl = root.querySelector('#pl-info') as HTMLElement;
  const feedbackEl = root.querySelector('#pl-feedback') as HTMLElement;
  const boardArea = root.querySelector('#pl-board-area') as HTMLElement;

  let killed = false;
  let band = 1;
  let bandIndex = 0;         // question within the band
  let bandCorrect = 0;
  let finalBand = 1;
  let queue: Puzzle[] = buildQueue();
  let current: Puzzle | null = null;
  let selected: string | null = null;
  let targets = new Set<string>();
  let solved = false;

  function buildQueue(): Puzzle[] {
    const list: Puzzle[] = [];
    for (let b = 1; b <= 3; b++) list.push(...PUZZLES.filter(p => p.band === b).slice(0, QUESTIONS_PER_BAND));
    return list;
  }

  function showQuestion(): void {
    current = queue[0] ?? null;
    if (!current) { finish(); return; }
    selected = null; targets = new Set(); solved = false;
    feedbackEl.textContent = '';
    statusEl.textContent = `Level ${band} · question ${bandIndex + 1} of ${QUESTIONS_PER_BAND}`;
    const chess = new Chess(current.fen);
    infoEl.innerHTML = `Find the best move — ${themeName(current.theme)}`;
    board.render({
      fen: current.fen,
      playerColor: chess.turn() === 'w' ? 'w' : 'b',
      selectedSquare: null, targetSquares: new Set(),
      lastMoveFrom: null, lastMoveTo: null, suggestedFrom: null, suggestedTo: null,
    });
    board.onSquareClick = (sq) => onSquare(sq);
  }

  function onSquare(sq: string): void {
    if (solved || !current) return;
    const chess = new Chess(current.fen);
    if (targets.has(sq) && selected) {
      const played = applyMove(chess, { from: selected, to: sq });
      if (played) {
        const correct = (selected + sq) === current.answer.slice(0, 4);
        solved = true;
        if (correct) {
          bandCorrect++;
          feedbackEl.textContent = '✓ Correct!';
          feedbackEl.className = 'session-feedback correct';
        } else {
          feedbackEl.textContent = `✗ The move was ${current.answer.slice(0, 2)}→${current.answer.slice(2, 4)}.`;
          feedbackEl.className = 'session-feedback wrong';
        }
        board.render({
          fen: chess.fen(),
          playerColor: new Chess(current.fen).turn() === 'w' ? 'w' : 'b',
          selectedSquare: null, targetSquares: new Set(),
          lastMoveFrom: selected, lastMoveTo: sq,
          suggestedFrom: current.answer.slice(0, 2), suggestedTo: current.answer.slice(2, 4),
        });
        setTimeout(nextQuestion, correct ? 900 : 1800);
        return;
      }
    }
    const piece = chess.get(sq as never);
    if (piece && piece.color === chess.turn()) {
      selected = sq;
      targets = new Set(chess.moves({ verbose: true, square: sq as never }).map(m => m.to));
      board.render({
        fen: current.fen, playerColor: chess.turn() === 'w' ? 'w' : 'b',
        selectedSquare: selected, targetSquares: targets,
        lastMoveFrom: null, lastMoveTo: null, suggestedFrom: null, suggestedTo: null,
      });
    } else { selected = null; targets = new Set(); }
  }

  function nextQuestion(): void {
    if (killed) return;
    queue.shift();
    bandIndex++;
    if (bandIndex >= QUESTIONS_PER_BAND) {
      const passed = bandCorrect >= 2;
      if (passed) finalBand = band;
      if (!passed || band === 3) { finish(); return; }
      band++;
      bandIndex = 0;
      bandCorrect = 0;
    }
    showQuestion();
  }

  async function finish(): Promise<void> {
    if (killed) return;
    boardArea.style.display = 'none';
    const label = finalBand >= 3 ? 'Advanced' : finalBand === 2 ? 'Intermediate' : 'Beginner';
    statusEl.textContent = `Your level: ${label} (L${finalBand})`;
    infoEl.innerHTML = finalBand >= 3
      ? 'You have solid tactics. Start with Level 3 puzzles and the opening counters.'
      : finalBand === 2
        ? 'You know the core tactics. Daily Training will mix Level 2 puzzles with reviews.'
        : 'Great start! Daily Training begins with the basics: mates in 1 and hanging pieces.';
    feedbackEl.textContent = '';
    await dbPut('profile', { key: 'placement', band: finalBand, date: Date.now() } satisfies PlacementResult);
    const btnRow = root.querySelector('.panel-btns') as HTMLElement;
    btnRow.innerHTML = `
      <button class="btn-primary" id="pl-start-train">Start Daily Training</button>
      <button class="btn-secondary" id="pl-menu-btn2">Main Menu</button>`;
    btnRow.querySelector('#pl-start-train')!.addEventListener('click', () => navigate({ to: 'session' }));
    btnRow.querySelector('#pl-menu-btn2')!.addEventListener('click', () => navigate({ to: 'start' }));
  }

  root.querySelector('#pl-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  showQuestion();

  return () => { killed = true; board.destroy(); };
}

function themeName(t: Puzzle['theme']): string {
  return { hanging: 'hanging pieces', mate1: 'mate in 1', fork: 'fork', pin: 'pin',
    skewer: 'skewer', discovered: 'discovered attack', endgame: 'endgame' }[t];
}
