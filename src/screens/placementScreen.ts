import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { applyMove } from '../board/moveGuard';
import { type Puzzle } from '../curriculum/puzzles';
import { dbPut } from '../storage/db';
import {
  adjustEstimate, pickQuestion, finalPlacementRating,
  levelBandFor, levelLabel, estimatePlayingElo, PLACEMENT_QUESTIONS,
} from '../learning/skill';

/**
 * Adaptive placement test: 6 puzzles whose difficulty follows your answers
 * (staircase up/down). Produces a rough puzzle-rating estimate + band, and
 * seeds the local rating so Daily Training picks puzzles near your level.
 * Everything is stored on this device only.
 */

interface PlacementResult { key: 'placement'; band: number; rating: number; date: number }

export function placementScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="session-screen">
      <div class="review-title">🎯 Find your level</div>
      <div class="session-status" id="pl-status">6 puzzles that adapt to you — they get harder or easier as you answer. No penalty for a miss.</div>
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
  let est = 1000;               // current estimate (puzzle-rating scale)
  let qIndex = 0;
  let correctCount = 0;
  const asked = new Set<string>();
  let current: Puzzle | null = null;
  let selected: string | null = null;
  let targets = new Set<string>();
  let solved = false;

  function showQuestion(): void {
    if (qIndex >= PLACEMENT_QUESTIONS) { void finish(); return; }
    const q = pickQuestion(est, asked);
    if (!q) { void finish(); return; }
    asked.add(q.id);
    current = q;
    selected = null; targets = new Set(); solved = false;
    feedbackEl.textContent = '';
    statusEl.textContent = `Question ${qIndex + 1} of ${PLACEMENT_QUESTIONS} — estimating your level…`;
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
        est = adjustEstimate(est, correct);
        if (correct) {
          correctCount++;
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
    qIndex++;
    showQuestion();
  }

  async function finish(): Promise<void> {
    if (killed) return;
    boardArea.style.display = 'none';
    const finalRating = finalPlacementRating(est);
    const band = levelBandFor(finalRating);
    const playElo = estimatePlayingElo(finalRating);
    const label = levelLabel(finalRating);
    statusEl.textContent = `Estimated playing level: ~${playElo} (${label})`;
    infoEl.innerHTML = `You solved ${correctCount} of ${qIndex} adaptive puzzles — puzzle-rating estimate <strong>${finalRating}</strong>.<br>`
      + `<span style="color:var(--text-muted)">This is a rough internal estimate (not an official rating). Daily Training now picks puzzles near your level.</span><br>`
      + (band >= 3
        ? 'You have solid tactics — Level 3 puzzles and opening counters are in reach.'
        : band === 2
          ? 'You know the core tactics — Daily Training will mix Level 2 puzzles with reviews.'
          : 'Great start! Daily Training begins with the basics: mates in 1 and free pieces.');
    feedbackEl.textContent = '';
    try {
      await dbPut('profile', { key: 'placement', band, rating: finalRating, date: Date.now() } satisfies PlacementResult);
      await dbPut('profile', { key: 'rating', rating: finalRating, games: 0 });
    } catch { /* storage blocked */ }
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
