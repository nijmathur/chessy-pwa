import { Chess } from 'chess.js';
import { navigate } from '../main';
import { ChessBoard } from '../board/ChessBoard';
import { applyMove } from '../board/moveGuard';
import { OPENINGS, type Opening } from '../curriculum/openings.data';
import { dbGet, dbPut } from '../storage/db';
import { estimatePlayingElo } from '../learning/skill';

/**
 * Openings & Counters — watch the strategy line move-by-move with teaching
 * comments, then play the COUNTER line yourself; at quizPly you must find
 * the key move unaided (the teachable moment).
 */

type Mode = 'browse' | 'watch' | 'counter';

export function openingsScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="lessons-screen">
      <button class="lessons-back" id="op-lessons-btn">← All Lessons</button>
      <div class="lessons-title">♚︎ Openings &amp; Counters</div>
      <div class="review-status" id="op-status" style="padding:0 12px"></div>
      <div class="panel-btns"><button class="btn-secondary" id="op-rep-btn">★ My repertoire</button></div>
      <div id="op-browse" class="lessons-grid" style="padding:0 12px"></div>
      <div id="op-player" style="display:none">
        <div class="session-board-area"><canvas id="op-canvas"></canvas></div>
        <div class="session-info" id="op-info"></div>
        <div class="session-feedback" id="op-feedback"></div>
        <div class="panel-btns" id="op-btns"></div>
      </div>
      <div class="panel-btns">
        <button class="btn-secondary" id="op-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const browseEl = root.querySelector('#op-browse') as HTMLElement;
  const playerEl = root.querySelector('#op-player') as HTMLElement;
  const statusEl = root.querySelector('#op-status') as HTMLElement;
  const canvas = root.querySelector('#op-canvas') as HTMLCanvasElement;
  const board = new ChessBoard(canvas);
  const infoEl = root.querySelector('#op-info') as HTMLElement;
  const feedbackEl = root.querySelector('#op-feedback') as HTMLElement;
  const btnsEl = root.querySelector('#op-btns') as HTMLElement;


  // ── Browse (+ My repertoire) ────────────────────────────────────────────────
  const sorted = [...OPENINGS].sort((a, b) => b.popularity - a.popularity);
  let repIds: string[] = [];
  let showRepOnly = false;
  const repBtn = root.querySelector('#op-rep-btn') as HTMLElement;

  function renderBrowse(): void {
    const list = showRepOnly ? sorted.filter(o => repIds.includes(o.id)) : sorted;
    if (list.length === 0) {
      browseEl.innerHTML = `<div class="review-status">No starred openings yet — tap the ☆ on an opening to add it to your repertoire.</div>`;
      return;
    }
    browseEl.innerHTML = list.map(o => {
      const starred = repIds.includes(o.id);
      return `
      <div class="lesson-card op-card" data-id="${o.id}" role="button" tabindex="0">
        <span class="op-star ${starred ? 'on' : ''}" data-id="${o.id}"
          title="${starred ? 'Remove from my repertoire' : 'Add to my repertoire'}">${starred ? '★' : '☆'}</span>
        <span class="lesson-card-icon">${o.side === 'White' ? '♚︎' : '♚︎'}</span>
        <span class="lesson-card-title">${o.name}</span>
        <span class="lesson-card-kind">${o.movesStr} · ${o.side}</span>
        <span class="ts-short-desc">${o.summary}</span>
      </div>`;
    }).join('');
    browseEl.querySelectorAll('.op-card').forEach(el => {
      el.addEventListener('click', (ev) => {
        const star = (ev.target as HTMLElement).closest('.op-star');
        if (star) {
          void toggleStar((star as HTMLElement).dataset.id!);
          return;
        }
        const o = OPENINGS.find(x => x.id === (el as HTMLElement).dataset.id)!;
        showOpen(o);
      });
    });
  }

  async function toggleStar(id: string): Promise<void> {
    repIds = repIds.includes(id) ? repIds.filter(x => x !== id) : [...repIds, id];
    try { await dbPut('profile', { key: 'repertoire', ids: repIds }); } catch { /* local best-effort */ }
    renderBrowse();
    updateRepBtn();
  }

  function updateRepBtn(): void {
    repBtn.textContent = showRepOnly
      ? `★ My repertoire (${repIds.length}) — showing only mine`
      : `★ My repertoire (${repIds.length}) — show only mine`;
  }

  repBtn.addEventListener('click', () => {
    showRepOnly = !showRepOnly;
    updateRepBtn();
    renderBrowse();
  });

  statusEl.textContent = 'Pick an opening to learn it — then counter it yourself. Tap ☆ to build your repertoire.';
  renderBrowse();
  void (async () => {
    try {
      const rr = await dbGet<{ rating?: number }>('profile', 'rating');
      const pl = await dbGet<{ rating?: number }>('profile', 'placement');
      const est = rr?.rating ?? pl?.rating ?? 1000;
      if (est < 1100) {
        statusEl.textContent = `Tip: at ≈${estimatePlayingElo(est)} tactics matter more than openings — peek anyway, pick one and counter it.`;
      }
    } catch { /* storage blocked */ }
  })();
  void (async () => {
    try {
      const rec = await dbGet<{ ids?: string[] }>('profile', 'repertoire');
      if (rec?.ids) { repIds = rec.ids; renderBrowse(); updateRepBtn(); }
    } catch { /* storage blocked */ }
  })();

  root.querySelector('#op-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  root.querySelector('#op-lessons-btn')!.addEventListener('click', () => navigate({ to: 'lessons' }));

  // ── Watch / counter player ──────────────────────────────────────────────────
  function showOpen(o: Opening): void {
    browseEl.style.display = 'none';
    playerEl.style.display = 'block';
    statusEl.textContent = o.name + ' — ' + o.movesStr;

    let chess = new Chess();
    let mode: Mode = 'watch';
    let quizActive = false;

    const showButtons = (defs: { label: string; fn: () => void }[]): void => {
      btnsEl.innerHTML = '';
      for (const d of defs) {
        const b = document.createElement('button');
        b.className = 'btn-secondary';
        b.textContent = d.label;
        b.addEventListener('click', d.fn);
        btnsEl.appendChild(b);
      }
    };

    function renderBoard(): void {
      board.render({
        fen: chess.fen(),
        playerColor: 'w',
        selectedSquare: null,
        targetSquares: new Set(),
        lastMoveFrom: null, lastMoveTo: null,
        suggestedFrom: null, suggestedTo: null,
      });
    }

    function info(): void {
      const o2 = opening!;
      infoEl.innerHTML = mode === 'watch'
        ? `<strong>${o2.name}</strong> — ${o2.strategyIntro}<br><span style="color:var(--text-muted)">${o2.coreIdea}</span>`
        : `<strong>Counter!</strong> ${o2.counterIntro}<br><span style="color:var(--accent)">Golden rule: ${o2.goldenRule}</span>`;
    }

    let opening: Opening = o;

    // Stepper: rebuild the board per ply index.
    let step = 0;
    let drilling = false;
    function drawStep(): void {
      if (!opening) return;
      const line = mode === 'watch' ? opening.strategyMoves : opening.counterMoves;
      chess = new Chess();
      for (let i = 0; i < step; i++) {
        chess.move({ from: line[i].from, to: line[i].to, promotion: (line[i] as any).promotion });
      }
      renderBoard();
      if (step > 0) {
        const prev = line[step - 1];
        infoEl.innerHTML = (mode === 'watch' ? opening.strategyIntro : opening.counterIntro)
          + `<br><strong>${prev.san}</strong> — ${prev.comment}`;
      } else {
        info();
      }
      // quiz: when watching the counter line, at quizPly the USER must find the move
      if (mode === 'counter' && step === opening.quizPly) {
        startQuiz();
      } else if (step < line.length) {
        showButtons([
          { label: step === 0 ? '▶ Start' : '▶ Next', fn: () => { step++; drawStep(); } },
          { label: '◀ Back', fn: () => { if (step > 0) { step--; drawStep(); } } },
          { label: '✓ I understand — play the counter', fn: () => switchToCounter() },
          ...(mode === 'watch' ? [{ label: '🎯 Practice the line', fn: () => startDrill() }] : []),
        ]);
      } else {
        showButtons([
          { label: '◀ Back', fn: () => { step--; drawStep(); } },
          ...(mode === 'watch' ? [{ label: '🎯 Practice the line', fn: () => startDrill() }] : []),
          { label: '▶ Next opening', fn: () => gotoOpen(1) },
          { label: '← All Lessons', fn: () => navigate({ to: 'lessons' }) },
        ]);
        if (mode === 'watch') feedbackEl.textContent = 'Traps to know: ' + opening.traps;
      }
    }

    // ── Drill: play the whole strategy line from memory ──────────────────────
    function startDrill(): void {
      drilling = true;
      chess = new Chess();
      selectedSq = null;
      targets = new Set();
      drillStep(0);
    }

    function drillStep(n: number): void {
      const line = opening!.strategyMoves;
      if (n >= line.length) {
        drilling = false;
        board.onSquareClick = null;
        renderBoard();
        infoEl.innerHTML = `<strong>Line complete ✓</strong> — you played all ${line.length} moves of ${opening!.name} from memory.`;
        feedbackEl.textContent = '';
        showButtons([
          { label: '🎯 Drill again', fn: () => startDrill() },
          { label: '▶ Watch the line', fn: () => { mode = 'watch'; step = 0; drillOff(); drawStep(); } },
          { label: '▶ Next opening', fn: () => gotoOpen(1) },
        ]);
        return;
      }
      const expect = line[n];
      infoEl.innerHTML = `<strong>${opening!.name}</strong> — play the line from memory (${n + 1}/${line.length}).`
        + (n === 0 ? `<br><span style="color:var(--text-muted)">${opening!.summary}</span>` : '');
      feedbackEl.textContent = `${chess.turn() === 'w' ? 'White' : 'Black'} to move — what was played here?`;
      showButtons([{ label: 'Show me', fn: () => { feedbackEl.textContent = `${expect.san} — ${expect.comment}`; } },
                   { label: '← Back to watching', fn: () => { drilling = false; mode = 'watch'; step = 0; drillOff(); drawStep(); } }]);
      board.onSquareClick = (sq) => {
        if (!drilling) return;
        const pc = chess.get(sq as never);
        if (pc && pc.color === chess.turn()) {
          selectedSq = sq;
          targets = new Set(chess.moves({ verbose: true, square: sq as never }).map(m => m.to));
          renderBoard();
          return;
        }
        if (selectedSq && targets.has(sq)) {
          if (selectedSq === expect.from && sq === expect.to) {
            applyMove(chess, { from: selectedSq, to: sq, promotion: (expect as any).promotion });
            selectedSq = null; targets = new Set();
            renderBoard();
            drillStep(n + 1);
            feedbackEl.textContent = `✓ ${expect.san} — ${expect.comment}`;
          } else {
            feedbackEl.textContent = `✗ Not the line — expected ${expect.san}. Try again.`;
            selectedSq = null; targets = new Set();
            renderBoard();
          }
        } else {
          selectedSq = null; targets = new Set();
        }
      };
    }

    function drillOff(): void { drilling = false; board.onSquareClick = null; }

    function startQuiz(): void {
      quizActive = true;
      feedbackEl.textContent = 'QUIZ: ' + (opening!.quizPrompt || 'Find the key move yourself!') + ' (hint: ' + (opening!.quizHint || '') + ')';
      // let the user click their own move
      board.onSquareClick = (sq) => {
        if (!quizActive) return;
        const pc = chess.get(sq as never);
        if (pc && pc.color === chess.turn()) {
          selectedSq = sq;
          targets = new Set(chess.moves({ verbose: true, square: sq as never }).map(m => m.to));
          renderBoard();
        } else if (selectedSq && targets.has(sq)) {
          const answer = selectedSq + sq;
          const expected = opening!.counterMoves[opening!.quizPly];
          const ok = answer === expected.from + expected.to;
          feedbackEl.textContent = ok
            ? '✓ Exactly! ' + (opening!.counterMoves[opening!.quizPly].comment)
            : '✗ Not the main idea — expected ' + expected.san + '. ' + (opening!.quizHint || '');
          quizActive = false;
          if (ok) { step++; drawStep(); }
          else drawStep();
        } else {
          selectedSq = null;
          targets = new Set();
        }
      };
      showButtons([
        { label: 'Show me', fn: () => { step++; quizActive = false; drawStep(); } },
        { label: '▶ Next opening', fn: () => gotoOpen(1) },
      ]);
    }

    let selectedSq: string | null = null;
    let targets: Set<string> = new Set();

    function switchToCounter(): void {
      mode = 'counter';
      step = 0;
      quizActive = false;
      feedbackEl.textContent = '';
      board.onSquareClick = null;
      drawStep();
    }

    function gotoOpen(delta: number): void {
      const i = OPENINGS.findIndex(x => x.id === opening.id);
      const nextO = OPENINGS[(i + delta + OPENINGS.length) % OPENINGS.length];
      showOpen(nextO);
    }

    opening = o;
    mode = 'watch';
    step = 0;
    quizActive = false;
    drawStep();
  }

  return () => { board.destroy(); };
}
