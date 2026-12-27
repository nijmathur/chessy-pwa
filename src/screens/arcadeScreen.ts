import { navigate } from '../main';
import { dbAll } from '../storage/db';

/**
 * Arcade — small offline mini-games for kids, unlocked by training milestones.
 * Progress unlocks them (puzzles practised); scores live in localStorage only.
 */

const SCORE_KEY = 'chessy-arcade-scores';

function loadScores(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(SCORE_KEY) ?? '{}') as Record<string, number>; }
  catch { return {}; }
}
function saveScore(id: string, value: number, lowerIsBetter: boolean): void {
  const s = loadScores();
  const cur = s[id];
  if (cur === undefined || (lowerIsBetter ? value < cur : value > cur)) {
    s[id] = value;
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
  }
}

const GAMES = [
  {
    id: 'memory', title: '🃏 Piece Memory', need: 3, lowerIsBetter: true,
    desc: 'Find the matching chess piece pairs.',
    scoreLabel: (s: number) => `${s} moves`,
  },
  {
    id: 'knighthop', title: '🐴 Knight Hop', need: 10, lowerIsBetter: false,
    desc: 'Hop the knight to the target square — 30 seconds.',
    scoreLabel: (s: number) => `${s} hops`,
  },
] as const;

export function arcadeScreen(root: HTMLElement): () => void {
  let killed = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  root.innerHTML = `
    <div class="lessons-screen">
      <div class="lessons-title">🕹 Arcade</div>
      <button class="lessons-back" id="arc-back-btn">← Main Menu</button>
      <div class="review-status" id="arc-status" style="padding:0 12px">Mini-games — unlocked by solving puzzles. Scores stay on this device.</div>
      <div id="arc-list" style="padding:0 12px"></div>
      <div id="arc-stage" style="display:none;padding:0 12px"></div>
    </div>
  `;

  const listEl = root.querySelector('#arc-list') as HTMLElement;
  const stageEl = root.querySelector('#arc-stage') as HTMLElement;
  const statusEl = root.querySelector('#arc-status') as HTMLElement;

  function cleanupGame(): void {
    if (timer) { clearInterval(timer); timer = null; }
  }

  async function renderList(): Promise<void> {
    cleanupGame();
    stageEl.style.display = 'none';
    listEl.style.display = 'block';
    let solved = 0;
    try {
      const cards = await dbAll<{ id: string }>('cards');
      solved = cards.filter(c => c.id.startsWith('puzzle:')).length;
    } catch { /* storage blocked */ }
    const scores = loadScores();
    statusEl.textContent = `You have solved ${solved} puzzle${solved === 1 ? '' : 's'} — that unlocks the games below.`;
    listEl.innerHTML = GAMES.map(g => {
      const unlocked = solved >= g.need;
      const best = scores[g.id];
      const progress = unlocked ? '' : ` · ${g.need - solved} more puzzle${g.need - solved === 1 ? '' : 's'} to unlock`;
      return `
        <div class="step-row ${unlocked ? '' : 'locked'}">
          <span class="step-badge">${unlocked ? '▶' : '🔒'}</span>
          <span class="step-main">
            <span class="step-title">${g.title}</span>
            <span class="step-desc">${g.desc}${best !== undefined ? ` · best: ${g.scoreLabel(best)}` : ''}${progress}</span>
          </span>
          <button class="btn-secondary arc-play" data-game="${g.id}" ${unlocked ? '' : 'disabled'}>Play</button>
        </div>`;
    }).join('');
    listEl.querySelectorAll('.arc-play').forEach(btn => btn.addEventListener('click', () => {
      const id = (btn as HTMLElement).dataset.game;
      if (id === 'memory') startMemory();
      if (id === 'knighthop') startKnightHop();
    }));
  }

  // ── 1. Piece Memory ──────────────────────────────────────────────────────────
  function startMemory(): void {
    cleanupGame();
    listEl.style.display = 'none';
    stageEl.style.display = 'block';
    const glyphs = ['♞', '♜', '♝', '♛', '♚', '♟'];
    const deck = [...glyphs, ...glyphs].sort(() => Math.random() - 0.5);
    let open: number[] = [];
    let matched = 0;
    let moves = 0;
    let lock = false;
    let over = false;

    stageEl.innerHTML = `
      <div class="review-status" id="mem-status" style="text-align:center;font-size:13px">Find the pairs — moves: 0</div>
      <div class="arc-grid" id="mem-grid">
        ${deck.map((_, i) => `<button class="arc-card" data-i="${i}"></button>`).join('')}
      </div>
      <div class="panel-btns" id="mem-btns"><button class="btn-secondary" id="mem-back">← Arcade</button></div>
    `;
    const cardsEls = Array.from(stageEl.querySelectorAll<HTMLButtonElement>('.arc-card'));
    const status = stageEl.querySelector('#mem-status') as HTMLElement;
    stageEl.querySelector('#mem-back')!.addEventListener('click', () => void renderList());

    cardsEls.forEach(el => el.addEventListener('click', () => {
      const i = Number(el.dataset.i);
      if (lock || over || el.classList.contains('open') || el.classList.contains('done')) return;
      el.textContent = deck[i];
      el.classList.add('open');
      open.push(i);
      if (open.length < 2) return;
      moves++;
      status.textContent = `Find the pairs — moves: ${moves}`;
      const [a, b] = open;
      if (deck[a] === deck[b]) {
        for (const k of [a, b]) {
          cardsEls[k].classList.add('done');
          cardsEls[k].classList.remove('open');
          cardsEls[k].disabled = true;
        }
        matched++;
        open = [];
        if (matched === glyphs.length) {
          over = true;
          saveScore('memory', moves, true);
          const best = loadScores()['memory'];
          status.innerHTML = `🎉 You found all pairs in <strong>${moves}</strong> moves!${best !== undefined ? ` Best: ${best}.` : ''}`;
          (stageEl.querySelector('#mem-btns') as HTMLElement).innerHTML =
            `<button class="btn-secondary" id="mem-again">Play again</button><button class="btn-secondary" id="mem-back2">← Arcade</button>`;
          stageEl.querySelector('#mem-again')!.addEventListener('click', () => startMemory());
          stageEl.querySelector('#mem-back2')!.addEventListener('click', () => void renderList());
        }
      } else {
        lock = true;
        setTimeout(() => {
          if (killed) return;
          for (const k of [a, b]) {
            cardsEls[k].textContent = '';
            cardsEls[k].classList.remove('open');
          }
          open = [];
          lock = false;
        }, 650);
      }
    }));
  }

  // ── 2. Knight Hop ────────────────────────────────────────────────────────────
  function startKnightHop(): void {
    cleanupGame();
    listEl.style.display = 'none';
    stageEl.style.display = 'block';
    let pos = { f: 0, r: 0 };       // a1
    let target = { f: 2, r: 2 };
    let score = 0;
    let timeLeft = 30;
    let over = false;

    const deltas = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
    const knightMoves = (p: { f: number; r: number }): { f: number; r: number }[] => {
      const out: { f: number; r: number }[] = [];
      for (const [df, dr] of deltas) {
        const f = p.f + df, r = p.r + dr;
        if (f >= 0 && f < 8 && r >= 0 && r < 8) out.push({ f, r });
      }
      return out;
    };
    const pickTarget = (): void => {
      const moves = knightMoves(pos);
      target = moves[Math.floor(Math.random() * moves.length)];
    };
    pickTarget();

    let cells: HTMLButtonElement[] = [];
    stageEl.innerHTML = `
      <div class="review-status" id="hop-status" style="text-align:center;font-size:13px"></div>
      <div class="arc-board" id="hop-board"></div>
      <div class="panel-btns" id="hop-btns"><button class="btn-secondary" id="hop-back">← Arcade</button></div>
    `;
    const boardEl = stageEl.querySelector('#hop-board') as HTMLElement;
    const status = stageEl.querySelector('#hop-status') as HTMLElement;

    for (let r = 7; r >= 0; r--) {
      for (let f = 0; f < 8; f++) {
        const b = document.createElement('button');
        b.className = `arc-sq ${(f + r) % 2 === 0 ? 'dark' : 'light'}`;
        b.dataset.f = String(f);
        b.dataset.r = String(r);
        boardEl.appendChild(b);
        cells.push(b);
      }
    }

    const refresh = (): void => {
      for (const c of cells) {
        const f = Number(c.dataset.f), r = Number(c.dataset.r);
        const isKnight = f === pos.f && r === pos.r;
        const isTarget = !isKnight && f === target.f && r === target.r;
        c.textContent = isKnight ? '♞' : (isTarget ? '🎯' : '');
        c.classList.toggle('knight', isKnight);
        c.classList.toggle('target', isTarget);
      }
      status.textContent = `🎯 Hop to the target! Hops: ${score} · ⏱ ${timeLeft}s`;
    };

    boardEl.addEventListener('click', (ev) => {
      if (over) return;
      const btn = (ev.target as HTMLElement).closest('.arc-sq') as HTMLElement | null;
      if (!btn) return;
      const f = Number(btn.dataset.f), r = Number(btn.dataset.r);
      if (!knightMoves(pos).some(m => m.f === f && m.r === r)) return; // not a knight move
      pos = { f, r };
      if (f === target.f && r === target.r) {
        score++;
        pickTarget();
      }
      refresh();
    });

    stageEl.querySelector('#hop-back')!.addEventListener('click', () => void renderList());

    refresh();
    timer = setInterval(() => {
      if (killed || over) { if (timer) { clearInterval(timer); timer = null; } return; }
      timeLeft = Math.max(0, timeLeft - 0.25);
      refresh();
      if (timeLeft <= 0) {
        over = true;
        cleanupGame();
        saveScore('knighthop', score, false);
        const best = loadScores()['knighthop'];
        status.innerHTML = `⏱ Time! You hopped <strong>${score}</strong> target${score === 1 ? '' : 's'}${best !== undefined ? ` · best: ${best}` : ''}`;
        (stageEl.querySelector('#hop-btns') as HTMLElement).innerHTML =
          `<button class="btn-secondary" id="hop-again">Play again</button><button class="btn-secondary" id="hop-back2">← Arcade</button>`;
        stageEl.querySelector('#hop-again')!.addEventListener('click', () => startKnightHop());
        stageEl.querySelector('#hop-back2')!.addEventListener('click', () => void renderList());
      }
    }, 250);
  }

  root.querySelector('#arc-back-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  void renderList();

  return () => { killed = true; cleanupGame(); };
}
