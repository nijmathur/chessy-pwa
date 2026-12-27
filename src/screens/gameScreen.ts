import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard, type BoardState } from '../board/ChessBoard';
import { applyMove, buildPgn, downloadPgn, assertHistoryConsistent, ResponseGate, type PgnResult } from '../board/moveGuard';
import { PIECE_GLYPHS } from '../board/glyphs';
import { checkHint } from '../board/checkHint';
import { explainBetterMoveText } from '../engine/explain';
import { archiveGame } from './reviewScreen';
import { playMove, playCapture, playCheck, playGameEnd } from '../board/sound';
import { computeAiMove } from '../engine/ai';
import type { Difficulty } from '../engine/ai';
import { StockfishClient } from '../engine/stockfishClient';

/** Approximate Stockfish (UCI_Elo) opponent strengths per difficulty. */
const SF_ELO: Record<Difficulty, number> = {
  Beginner: 800, Easy: 1050, Medium: 1350, Hard: 1750, Expert: 2100,
};

export interface GameParams {
  playerColor: 'w' | 'b';
  difficulty: Difficulty;
  engine?: 'instant' | 'stockfish';
  /** Start from this position instead of the initial array (e.g. "play from here" in review). */
  fen?: string;
}

export function gameScreen(root: HTMLElement, params: GameParams): () => void {
  const { playerColor, difficulty, engine = 'instant' } = params;
  const aiColor: 'w' | 'b' = playerColor === 'w' ? 'b' : 'w';

  root.innerHTML = `
    <div class="game-layout">
      <div class="board-area">
        <canvas id="board-canvas"></canvas>
      </div>
      <aside class="side-panel">
        <div class="status-lbl" id="status-lbl">Your turn</div>
        <div class="ai-lbl" id="ai-lbl"></div>
        <button class="btn-warn" id="only-move-btn" style="display:none"></button>
        <hr class="sep">

        <!-- Move feedback panel (hidden initially) -->
        <div class="feedback-panel" id="feedback-panel" style="display:none">
          <div class="feedback-header">Rate your move:</div>
          <div class="rate-btns">
            <button class="rate-btn good"   data-key="good">Good</button>
            <button class="rate-btn ok"     data-key="ok">OK</button>
            <button class="rate-btn better" data-key="better">Better?</button>
          </div>
          <button class="show-better-btn" id="show-better-btn" style="display:none">
            Show Better Move
          </button>
          <div class="better-txt" id="better-txt" style="display:none"></div>
        </div>
        <hr class="sep">

        <div class="captured-lbl">Captured by White:</div>
        <div class="captured-pieces" id="cap-white"></div>
        <div class="captured-lbl">Captured by Black:</div>
        <div class="captured-pieces" id="cap-black"></div>
        <hr class="sep">

        <label class="discipline-toggle" style="display:flex;align-items:center;gap:8px;font-size:13px;margin:6px 0;">
          <input type="checkbox" id="discipline-check"> Discipline mode (tag the opponent's threat before every move)
        </label>
        <div id="discipline-area" style="display:none">
          <div class="captured-lbl">What does the opponent threaten most?</div>
          <div class="promo-options" id="discipline-options"></div>
          <div id="discipline-feedback" style="font-size:12px;color:var(--text-muted);"></div>
        </div>
        <div class="captured-lbl">Moves:</div>
        <div class="move-history scroll-y" id="move-history"></div>

        <div class="panel-btns">
          <button class="btn-secondary" id="review-btn" style="display:none">Review Game</button>
          <button class="btn-secondary" id="new-game-btn">New Game</button>
          <button class="btn-secondary" id="menu-btn">Main Menu</button>
        </div>
        <details class="pgn-details">
          <summary>Export game (PGN)</summary>
          <div class="panel-btns">
            <button class="btn-secondary" id="copy-pgn-btn">Copy PGN</button>
            <button class="btn-secondary" id="dl-pgn-btn">Download PGN</button>
          </div>
        </details>
      </aside>
    </div>

    <!-- Promotion dialog -->
    <dialog class="promo-dialog" id="promo-dialog">
      <h3>Promote pawn to:</h3>
      <div class="promo-options">
        <button data-piece="q">♛︎ Queen</button>
        <button data-piece="r">♜︎ Rook</button>
        <button data-piece="b">♝︎ Bishop</button>
        <button data-piece="n">♞︎ Knight</button>
      </div>
    </dialog>
  `;

  const canvas = root.querySelector('#board-canvas') as HTMLCanvasElement;
  const board = new ChessBoard(canvas);

  // Game state
  let chess = params.fen ? new Chess(params.fen) : new Chess();
  let selected: string | null = null;
  let targets = new Set<string>();
  let lastMoveFrom: string | null = null;
  let lastMoveTo: string | null = null;
  let suggestedFrom: string | null = null;
  let suggestedTo: string | null = null;
  let cachedBetterMove: string | null = null;
  let preMoveSnapshot: string | null = null;
  let playerLastUci: string | null = null;
  let thinking = false;
  let over = false;
  let moveHistory: string[] = [];
  let annotations: Record<number, string> = {};

  // ── Safeguards ──────────────────────────────────────────────────────────────
  // Gates drop stale worker replies (old game / old position / superseded) —
  // applying them was the "moves I didn't make" bug.
  const aiGate = new ResponseGate();
  // Optional stronger opponent: Stockfish at a difficulty-mapped UCI_Elo.
  const sfClient = engine === 'stockfish' ? new StockfishClient() : null;
  // While the promotion dialog is open the board must ignore clicks —
  // otherwise a second makePlayerMove can run concurrently and double-move.
  let promoOpen = false;
  // FEN + UCI before each ply — the archive for post-game review
  let fensBefore: string[] = [];
  let uciHistory: string[] = [];
  // Discipline mode: tag the opponent's threat before every player move
  let discipline = false;
  let disciplineAsked = false;   // have we asked for this turn already?
  let disciplineScore = { hits: 0, misses: 0 };

  const statusLbl   = root.querySelector('#status-lbl')!;
  const onlyMoveBtn = root.querySelector('#only-move-btn') as HTMLButtonElement;
  let onlyMove: { from: string; to: string } | null = null;
  const aiLbl       = root.querySelector('#ai-lbl')!;
  const feedbackPanel = root.querySelector('#feedback-panel') as HTMLElement;
  const showBetterBtn = root.querySelector('#show-better-btn') as HTMLElement;
  const betterTxt     = root.querySelector('#better-txt') as HTMLElement;
  const moveHistoryEl = root.querySelector('#move-history')!;

  // Workers
  const aiWorker   = new Worker(new URL('../workers/ai.worker.ts', import.meta.url), { type: 'module' });
  let evalWorker: Worker | null = null;

  function getBoardState(): BoardState {
    return {
      fen: chess.fen(),
      playerColor,
      selectedSquare: selected,
      targetSquares: targets,
      lastMoveFrom,
      lastMoveTo,
      suggestedFrom,
      suggestedTo,
    };
  }

  function render() {
    board.render(getBoardState());
  }

  function updateStatus() {
    onlyMoveBtn.style.display = 'none';
    onlyMove = null;
    if (over) {
      if (chess.isCheckmate()) {
        const winner = chess.turn() === playerColor ? 'AI wins' : 'You win!';
        statusLbl.textContent = `Checkmate — ${winner}`;
      } else if (chess.isDraw()) {
        statusLbl.textContent = 'Draw!';
      } else {
        statusLbl.textContent = 'Game over';
      }
      return;
    }
    if (thinking) {
      statusLbl.textContent = 'AI is thinking…';
      return;
    }
    if (chess.turn() === playerColor) {
      const hint = checkHint(chess);
      if (hint) {
        statusLbl.textContent = `⚠️ Check — ${hint.text}`;
        if (hint.from && hint.to) {
          // highlight the only way out (e.g. the en passant capture) and
          // offer a one-tap way to play it
          suggestedFrom = hint.from;
          suggestedTo = hint.to;
          onlyMove = { from: hint.from, to: hint.to };
          onlyMoveBtn.textContent = `▶ Play ${hint.san ?? hint.text}`;
          onlyMoveBtn.style.display = 'block';
        }
      } else {
        statusLbl.textContent = 'Your turn';
      }
    } else {
      statusLbl.textContent = chess.inCheck() ? "AI's turn — AI is in check" : "AI's turn";
    }
  }

  const ANNOTATION_MARK: Record<string, string> = {
    good: '✓', ok: '~', better: '?',
  };

  function updateMoveHistory() {
    const pairs: string[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const wMark = annotations[i] ? ANNOTATION_MARK[annotations[i]] ?? '' : '';
      const bMark = annotations[i + 1] ? ANNOTATION_MARK[annotations[i + 1]] ?? '' : '';
      const w = (moveHistory[i] ?? '') + wMark;
      const b = (moveHistory[i + 1] ?? '') + bMark;
      pairs.push(`${num}. ${w.padEnd(8)} ${b}`);
    }
    moveHistoryEl.textContent = pairs.join('\n');
    moveHistoryEl.scrollTop = moveHistoryEl.scrollHeight;
  }

  function updateCaptured() {
    const board2 = chess.board();
    const counts: Record<string, Record<string, number>> = {
      w: { p:8,n:2,b:2,r:2,q:1 },
      b: { p:8,n:2,b:2,r:2,q:1 },
    };
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const pc = board2[r][f];
        if (pc && pc.type !== 'k') {
          counts[pc.color][pc.type]--;
        }
      }
    }
    const wCap = root.querySelector('#cap-white')!;
    const bCap = root.querySelector('#cap-black')!;
    // White captured = black pieces missing; Black captured = white pieces missing
    // Both rows use the ONE filled-glyph family; CSS colours them.
    wCap.innerHTML = Object.entries(counts.b).flatMap(([t, n]) =>
      Array(Math.max(0, n)).fill(`<span class="cap-b">${PIECE_GLYPHS[t] ?? t}</span>`)).join('');
    bCap.innerHTML = Object.entries(counts.w).flatMap(([t, n]) =>
      Array(Math.max(0, n)).fill(`<span class="cap-w">${PIECE_GLYPHS[t] ?? t}</span>`)).join('');
  }

  function showPromoDialog(): Promise<string> {
    return new Promise((resolve) => {
      const dialog = root.querySelector('#promo-dialog') as HTMLDialogElement;
      dialog.showModal();
      const handler = (e: Event) => {
        const btn = (e.target as HTMLElement).closest('[data-piece]') as HTMLElement;
        if (!btn) return;
        dialog.removeEventListener('click', handler);
        dialog.close();
        resolve(btn.dataset.piece!);
      };
      dialog.addEventListener('click', handler);
      // Escape closes the dialog without a pick — auto-queen instead of a
      // promise that never resolves (used to soft-lock the game).
      dialog.addEventListener('cancel', () => resolve('q'), { once: true });
    });
  }

  // ── PGN export ──────────────────────────────────────────────────────────────
  function currentResult(): PgnResult {
    if (!over) return '*';
    if (chess.isCheckmate()) return chess.turn() === 'w' ? '0-1' : '1-0';
    if (chess.isDraw()) return '1/2-1/2';
    return '*';
  }

  function sideName(color: 'w' | 'b'): string {
    return color === playerColor ? 'Player' : `AI (${difficulty})`;
  }

  function pgnText(): string {
    return buildPgn(moveHistory, {
      white: sideName('w'),
      black: sideName('b'),
      result: currentResult(),
    });
  }

  function flashBtn(btn: HTMLButtonElement, text: string): void {
    const original = btn.textContent;
    btn.textContent = text;
    setTimeout(() => { btn.textContent = original; }, 1200);
  }

  root.querySelector('#copy-pgn-btn')!.addEventListener('click', (e) => {
    const pgn = pgnText();
    const btn = e.currentTarget as HTMLButtonElement;
    navigator.clipboard?.writeText(pgn)
      .then(() => flashBtn(btn, 'Copied!'))
      .catch(() => flashBtn(btn, 'Copy failed'));
  });

  root.querySelector('#dl-pgn-btn')!.addEventListener('click', () => {
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    downloadPgn(pgnText(), `chessy-${stamp}-${playerColor === 'w' ? 'white' : 'black'}-${difficulty}.pgn`);
  });

  async function makePlayerMove(from: string, to: string): Promise<void> {
    if (thinking || over || promoOpen) return;
    if (chess.turn() !== playerColor) return;

    // Check for promotion
    const moves = chess.moves({ verbose: true, square: from as any });
    const candidate = moves.find(m => m.to === to);
    if (!candidate) return;

    let promotion: string | undefined;
    if (candidate.flags.includes('p')) {
      promoOpen = true;
      promotion = await showPromoDialog();
      promoOpen = false;
    }

    // Snapshot board before move
    preMoveSnapshot = chess.fen();
    fensBefore.push(preMoveSnapshot);
    playerLastUci = from + to + (promotion ?? '');

    // Clear previous suggestion
    suggestedFrom = suggestedTo = null;
    cachedBetterMove = null;
    showingBetter = false;
    feedbackPanel.style.display = 'none';
    resetRateButtons();

    const result = applyMove(chess, { from, to, promotion });
    if (!result) return;

    if (result.captured) playCapture(); else playMove();
    if (chess.inCheck()) playCheck();

    lastMoveFrom = from;
    lastMoveTo   = to;
    moveHistory.push(result.san);
    uciHistory.push(from + to + (promotion ?? ''));
    selected = null;
    targets  = new Set();

    over = chess.isGameOver();
    assertHistoryConsistent(moveHistory, chess, 'gameScreen/player');
    await archiveIfOver();
    updateMoveHistory();
    updateCaptured();
    render();

    if (over) return;

    // Background move evaluation
    runMoveEval(preMoveSnapshot, playerLastUci, playerColor);

    // Trigger AI
    thinking = true;
    aiLbl.textContent = 'Thinking…';
    updateStatus();
    requestAiMove();
  }

  /** Ask whatever opponent engine is active for a move (gated). */
  function requestAiMove(): void {
    const reqId = aiGate.issue();
    if (sfClient) {
      sfClient.chooseMove(chess.fen(), SF_ELO[difficulty], 700)
        .then((uci) => {
          if (!aiGate.accept(reqId)) return;
          applyAiReply(uci);
        })
        .catch(() => {
          if (!aiGate.accept(reqId)) return;
          applyAiReply(null);
        });
      return;
    }
    aiWorker.postMessage({ fen: chess.fen(), difficulty, aiColor, reqId });
  }

  aiWorker.onmessage = (e) => {
    const { uciMove, reqId } = e.data;
    // Safeguard: drop stale responses — applying them was the
    // "moves I didn't make" bug.
    if (!aiGate.accept(reqId)) return;
    applyAiReply(uciMove);
  };

  function applyAiReply(uciMove: string | null): void {
    thinking = false;
    aiLbl.textContent = '';

    if (!uciMove || over) {
      updateStatus();
      return;
    }

    // Belt and braces: only apply when it is actually the AI's turn.
    if (chess.turn() !== aiColor) { updateStatus(); return; }

    fensBefore.push(chess.fen());
    const from = uciMove.slice(0, 2);
    const to   = uciMove.slice(2, 4);
    const promo = uciMove[4];
    const result = applyMove(chess, { from, to, promotion: promo });
    if (!result) { updateStatus(); return; }

    lastMoveFrom = from;
    lastMoveTo   = to;
    moveHistory.push(result.san);
    uciHistory.push(from + to + (uciMove[4] ?? ''));
    selected = null;
    targets  = new Set();

    over = chess.isGameOver();
    assertHistoryConsistent(moveHistory, chess, 'gameScreen/ai');
    void archiveIfOver();
    updateStatus();
    updateMoveHistory();
    updateCaptured();
    render();
  }

  function runMoveEval(fenBefore: string, playerUci: string, pColor: 'w' | 'b') {
    evalWorker?.terminate();
    evalWorker = new Worker(new URL('../workers/eval.worker.ts', import.meta.url), { type: 'module' });
    evalWorker.postMessage({ fenBeforeMove: fenBefore, playerUciMove: playerUci, playerColor: pColor });
    evalWorker.onmessage = (e) => {
      const { betterMove } = e.data;
      evalWorker?.terminate();
      evalWorker = null;
      showFeedbackPanel(betterMove);
    };
  }

  function showFeedbackPanel(betterMove: string | null) {
    cachedBetterMove = betterMove;
    showingBetter = false;
    resetRateButtons();
    betterTxt.style.display = 'none';
    betterTxt.textContent = '';
    if (betterMove) {
      showBetterBtn.style.display = 'block';
      showBetterBtn.textContent = 'Show Better Move';
      suggestedFrom = suggestedTo = null;
    } else {
      showBetterBtn.style.display = 'none';
    }
    feedbackPanel.style.display = 'flex';
    feedbackPanel.style.flexDirection = 'column';
    render();
  }

  function resetRateButtons() {
    root.querySelectorAll('.rate-btn').forEach(btn => btn.classList.remove('active'));
  }

  // Rate buttons
  root.querySelectorAll('.rate-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      resetRateButtons();
      btn.classList.add('active');
      const key = (btn as HTMLElement).dataset.key!;
      const ply = moveHistory.length - (chess.turn() === playerColor ? 2 : 1);
      if (ply >= 0) {
        annotations[ply] = key;
        updateMoveHistory();
      }
    });
  });

  // Show/hide better move
  let showingBetter = false;
  showBetterBtn.addEventListener('click', () => {
    if (showingBetter) {
      showingBetter = false;
      suggestedFrom = suggestedTo = null;
      betterTxt.style.display = 'none';
      showBetterBtn.textContent = 'Show Better Move';
      render();
    } else {
      if (!cachedBetterMove || !preMoveSnapshot || !playerLastUci) return;
      showingBetter = true;
      suggestedFrom = cachedBetterMove.slice(0, 2);
      suggestedTo   = cachedBetterMove.slice(2, 4);
      const explanation = explainBetterMoveText(preMoveSnapshot, playerLastUci, cachedBetterMove);
      betterTxt.textContent = explanation;
      betterTxt.style.display = 'block';
      showBetterBtn.textContent = 'Hide Suggestion';
      render();
    }
  });

  // ── Discipline mode ─────────────────────────────────────────────────────────
  root.querySelector('#discipline-check')!.addEventListener('change', (e) => {
    discipline = (e.target as HTMLInputElement).checked;
    disciplineAsked = false;
    if (!discipline) (root.querySelector('#discipline-area') as HTMLElement).style.display = 'none';
  });

  /** Before the pending move (from→to), make the player tag the AI's best reply. */
  async function askThreatTag(from: string, to: string): Promise<void> {
    disciplineAsked = true;
    const area = root.querySelector('#discipline-area') as HTMLElement;
    const optionsEl = root.querySelector('#discipline-options') as HTMLElement;
    const feedback = root.querySelector('#discipline-feedback') as HTMLElement;
    area.style.display = 'block';
    optionsEl.innerHTML = '';
    feedback.textContent = 'Pick the opponent\'s strongest reply before you move.';

    // Build candidates: engine best + 2 random legal decoys (positions AFTER player moves)
    const probe = new Chess(chess.fen());
    applyMove(probe, { from, to });
    const replies = probe.moves({ verbose: true });
    let bestReply = computeAiMove(probe.fen(), 'Medium', aiColor);
    const bestSan = replies.find(m => (m.from + m.to) === bestReply)?.san ?? bestReply ?? '';
    const decoys: string[] = [];
    const shuffled = [...replies].sort(() => Math.random() - 0.5);
    for (const m of shuffled) {
      if (decoys.length >= 2) break;
      if (m.san !== bestSan && !decoys.includes(m.san)) decoys.push(m.san);
    }
    const all = [bestSan, ...decoys].sort(() => Math.random() - 0.5);

    for (const san of all) {
      const b = document.createElement('button');
      b.textContent = san;
      b.addEventListener('click', () => {
        if (san === bestSan) {
          disciplineScore.hits++;
          feedback.textContent = `✓ Correct — ${san} was indeed the threat. Make your move.`;
        } else {
          disciplineScore.misses++;
          feedback.textContent = `✗ The real threat was ${bestSan}. Watch for it!`;
        }
        // reveal answer, let the move proceed
        setTimeout(() => {
          area.style.display = 'none';
          disciplineAsked = false;
          void makePlayerMove(from, to);
        }, 900);
      });
      optionsEl.appendChild(b);
    }
  }

  // Archive finished games for post-game review (teachable moments)
  async function archiveIfOver(): Promise<void> {
    if (!over) return;
    const playerWon = chess.isCheckmate() && chess.turn() !== playerColor;
    playGameEnd(playerWon);
    const result: PgnResult = chess.isCheckmate()
      ? (chess.turn() === 'w' ? '0-1' : '1-0')
      : chess.isDraw() ? '1/2-1/2' : '*';
    await archiveGame(
      fensBefore, uciHistory, moveHistory, playerColor, difficulty, result,
    );
    (root.querySelector('#review-btn') as HTMLElement).style.display = 'block';
  }

  // Board click handler
  board.onSquareClick = (sq: string) => {
    if (over || thinking || promoOpen || chess.turn() !== playerColor) return;

    if (targets.has(sq)) {
      if (discipline && !disciplineAsked) {
        void askThreatTag(selected!, sq);
        return;
      }
      makePlayerMove(selected!, sq);
      return;
    }

    const piece = chess.get(sq as any);
    if (piece && piece.color === playerColor) {
      selected = sq;
      const moves = chess.moves({ verbose: true, square: sq as any });
      targets = new Set(moves.map(m => m.to));
    } else {
      selected = null;
      targets  = new Set();
    }
    render();
  };

  // New Game
  onlyMoveBtn.addEventListener('click', () => {
    if (!onlyMove || thinking || promoOpen) return;
    void makePlayerMove(onlyMove.from, onlyMove.to);
  });

  root.querySelector('#new-game-btn')!.addEventListener('click', () => {
    chess = new Chess();
    selected = null;
    targets  = new Set();
    lastMoveFrom = lastMoveTo = null;
    suggestedFrom = suggestedTo = null;
    cachedBetterMove = null;
    preMoveSnapshot = playerLastUci = null;
    thinking = false;
    over = false;
    moveHistory = [];
    fensBefore = [];
    uciHistory = [];
    annotations = {};
    showingBetter = false;
    // Safeguard: invalidate any in-flight AI response from the old game
    aiGate.invalidate();
    promoOpen = false;
    (root.querySelector('#review-btn') as HTMLElement).style.display = 'none';
    feedbackPanel.style.display = 'none';
    evalWorker?.terminate();
    evalWorker = null;
    updateStatus();
    updateMoveHistory();
    updateCaptured();
    render();

    // If AI plays first (player is black)
    if (chess.turn() === aiColor) {
      thinking = true;
      aiLbl.textContent = 'Thinking…';
      updateStatus();
      requestAiMove();
    }
  });

  root.querySelector('#menu-btn')!.addEventListener('click', () => {
    navigate({ to: 'start' });
  });

  // Review button → navigates to the archived game's review screen
  root.querySelector('#review-btn')!.addEventListener('click', async () => {
    const games = await (await import('../storage/db')).dbAll<any>('games');
    const latest = games.sort((a, b) => b.date - a.date)[0];
    if (latest) navigate({ to: 'review', params: { gameId: latest.id } as import('./reviewScreen').ReviewParams });
  });

  // Initial render
  updateStatus();
  updateMoveHistory();
  updateCaptured();
  render();

  // AI goes first if player is Black
  if (chess.turn() === aiColor) {
    thinking = true;
    aiLbl.textContent = 'Thinking…';
    updateStatus();
    requestAiMove();
  }

  return () => {
    board.destroy();
    aiWorker.terminate();
    evalWorker?.terminate();
    sfClient?.terminate();
  };
}
