import { navigate } from '../main';
import type { Difficulty } from '../engine/ai';
import { dbAll } from '../storage/db';
import { pickDue, type Card } from '../learning/srs';
import { getThemeIndex, setThemeIndex, getPieceStyle, setPieceStyle, getKidWords, setKidWords } from '../board/sound';
import { listProfiles, activeProfileId, setActiveProfile, createProfile, allDbNames } from '../storage/profiles';
import { loadDaily, countOn, streakOf, DAILY_GOAL } from '../learning/daily';

/**
 * Start screen — three clearly-separated pillars, each explained in one line:
 *   1. PLAY vs Computer (colour, difficulty, "Coach feedback" = former Tutor Mode)
 *   2. TRAIN Daily (SRS loop: puzzles + your own past mistakes)
 *   3. LEARN Chess (lessons, tactics, strategy drills, 18 openings & counters)
 */
export function startScreen(root: HTMLElement): () => void {
  let playerColor: 'w' | 'b' = 'w';
  let difficulty: Difficulty = 'Medium';
  let coach = false;
  let engine: 'instant' | 'stockfish' = 'instant';

  root.innerHTML = `
    <div class="start-screen">
      <div class="start-title">♛︎&nbsp;&nbsp;Chessy&nbsp;&nbsp;♛︎</div>
      <div class="start-subtitle">Learn, train and play chess — offline</div>
      <div class="profile-bar" id="profile-bar" aria-label="Local profiles"></div>

      <!-- ── 1. PLAY ─────────────────────────────────────────────────────── -->
      <div class="ux-card">
        <div class="ux-card-head">▶ Play vs Computer</div>
        <div class="start-section-label">Play as</div>
        <div class="option-group" id="color-group">
          <button class="option-btn selected" data-color="w"><span class="pc-w">♚︎</span> White</button>
          <button class="option-btn" data-color="b"><span class="pc-b">♚︎</span> Black</button>
        </div>
        <div class="start-section-label">Difficulty</div>
        <div class="option-group" id="diff-group">
          <button class="option-btn" data-diff="Beginner">Beginner</button>
          <button class="option-btn" data-diff="Easy">Easy</button>
          <button class="option-btn selected" data-diff="Medium">Medium</button>
          <button class="option-btn" data-diff="Hard">Hard</button>
          <button class="option-btn" data-diff="Expert">Expert</button>
        </div>
        <div class="start-section-label">Opponent engine</div>
        <div class="option-group" id="engine-group">
          <button class="option-btn selected" data-engine="instant">⚡ Instant</button>
          <button class="option-btn" data-engine="stockfish">🐟 Stockfish (strong)</button>
        </div>
        <label class="ux-check">
          <input type="checkbox" id="coach-check">
          <span><strong>Coach feedback</strong> — explains your moves and suggests better ones after each turn</span>
        </label>
        <button class="btn-primary ux-cta" id="start-btn">▶&nbsp; Start Game</button>
      </div>

      <!-- ── 2. TRAIN ────────────────────────────────────────────────────── -->
      <div class="ux-card">
        <div class="ux-card-head">🎯 Daily Training</div>
        <div class="ux-card-sub" id="train-sub">5 minutes: puzzles, plus the mistakes you made in your own games.</div>
        <div class="goal-bar" aria-hidden="true"><div class="goal-fill" id="goal-fill"></div></div>
        <button class="btn-primary ux-cta" id="daily-btn">Start Daily Training</button>
        <button class="btn-secondary ux-cta" id="placement-btn">🎯 Find my level (1 min test)</button>
        <button class="btn-secondary ux-cta" id="sprint-btn" title="Calculation training: 5 harder puzzles, 60 seconds each — think ahead, then move.">🧮 Calculation sprint (5 puzzles · 60s each)</button>
        <button class="btn-secondary ux-cta" id="hist-btn" title="Every game kept on this device, plus PGN import">📜 Game history &amp; PGN import</button>
      </div>

      <!-- ── 3. LEARN ────────────────────────────────────────────────────── -->
      <div class="ux-card">
        <div class="ux-card-head">📚 Learn Chess</div>
        <div class="ux-card-sub">Rules, tactics, strategy drills and 18 openings — each with the counter and a quiz.</div>
        <button class="btn-primary ux-cta" id="learn-btn" style="background:#27AE60;color:#000;">Open Learn Chess</button>
      </div>

      <!-- ── 4. ARCADE ───────────────────────────────────────────────────── -->
      <div class="ux-card">
        <div class="ux-card-head">🕹 Arcade</div>
        <div class="ux-card-sub">Kid mini-games — Piece Memory and Knight Hop, unlocked as you solve puzzles.</div>
        <button class="btn-secondary ux-cta" id="arcade-btn">Open Arcade</button>
      </div>

      <div id="ios-hint" style="display:none;margin-top:16px;font-size:11px;color:#888;text-align:center;max-width:260px;">
        📱 Tip: Tap Share → "Add to Home Screen" to install Chessy and play offline!
      </div>

      <details class="ux-card" id="display-details">
        <summary class="ux-card-head" style="cursor:pointer">⚙ Display</summary>
        <div class="start-section-label">Board theme</div>
        <div class="option-group" id="theme-group">
          <button class="option-btn" data-theme="0">Classic</button>
          <button class="option-btn" data-theme="1">Emerald</button>
          <button class="option-btn" data-theme="2">Slate</button>
        </div>
        <div class="start-section-label">Piece style</div>
        <div class="option-group" id="pieces-group">
          <button class="option-btn" data-pieces="glyph">♞ Classic</button>
          <button class="option-btn" data-pieces="vector">♞ Vector</button>
        </div>
        <div class="start-section-label">Explanation words</div>
        <div class="option-group" id="words-group">
          <button class="option-btn" data-words="0">Standard</button>
          <button class="option-btn" data-words="1">Kid-friendly (short)</button>
        </div>
      </details>

      <button class="privacy-link" id="progress-btn">📊 Your Progress</button>
      <button class="privacy-link" id="privacy-btn">Privacy · Terms</button>

      <dialog class="privacy-dialog" id="privacy-dialog">
        <h3>Our privacy promise</h3>
        <p>
          <strong>Chessy collects nothing.</strong> No accounts, no
          sign-ups, no analytics, no ads, no cookies, no tracking.
        </p>
        <p>
          Your games, progress and settings are stored <strong>only on
          your device</strong> and never leave it — there is no
          server to send them to. Clearing your browser data or
          uninstalling deletes everything.
        </p>
        <p class="privacy-fine">
          Full details: Privacy Promise and Terms of Use in the public
          repository (docs/PRIVACY.md, docs/TERMS.md).
        </p>
        <p class="privacy-fine" id="build-stamp">Build: ${typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 'dev'}</p>
        <div class="panel-btns">
          <button class="btn-secondary" id="privacy-close-btn">Close</button>
          <button class="btn-secondary" id="erase-data-btn" style="color:var(--danger)">Erase all my data</button>
        </div>
      </dialog>
    </div>
  `;

  // iOS install hint
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone = ('standalone' in navigator) && (navigator as any).standalone;
  if (isIos && !isStandalone) {
    (root.querySelector('#ios-hint') as HTMLElement).style.display = 'block';
  }

  // Live due count on the training card
  void (async () => {
    try {
      const cards = await dbAll<Card>('cards');
      const due = pickDue(cards, 99).length;
      const sub = root.querySelector('#train-sub') as HTMLElement | null;
      if (sub) {
        sub.textContent = due > 0
          ? `${due} review${due === 1 ? '' : 's'} due today, plus fresh puzzles. 5 minutes.`
          : '5 minutes: fresh puzzles, plus the mistakes you made in your own games.';
      }
    } catch { /* no IndexedDB — keep default subtitle */ }
  })();

  // Colour selection
  root.querySelectorAll('[data-color]').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-color]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      playerColor = (btn as HTMLElement).dataset.color as 'w' | 'b';
    });
  });

  // Difficulty selection
  root.querySelectorAll('[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-diff]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      difficulty = (btn as HTMLElement).dataset.diff as Difficulty;
    });
  });

  // Engine selection
  root.querySelectorAll('[data-engine]').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-engine]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      engine = (btn as HTMLElement).dataset.engine as 'instant' | 'stockfish';
    });
  });

  // Coach feedback checkbox (former Tutor Mode)
  root.querySelector('#coach-check')!.addEventListener('change', (e) => {
    coach = (e.target as HTMLInputElement).checked;
  });

  root.querySelector('#start-btn')!.addEventListener('click', () => {
    if (coach) {
      navigate({ to: 'tutor', params: { playerColor } });
    } else {
      navigate({ to: 'game', params: { playerColor, difficulty, engine } });
    }
  });

  root.querySelector('#daily-btn')!.addEventListener('click', () => {
    navigate({ to: 'session' });
  });
  root.querySelector('#sprint-btn')!.addEventListener('click', () => {
    navigate({ to: 'session', params: { mode: 'sprint' } });
  });
  root.querySelector('#hist-btn')!.addEventListener('click', () => {
    navigate({ to: 'history' });
  });
  root.querySelector('#arcade-btn')!.addEventListener('click', () => {
    navigate({ to: 'arcade' });
  });

  // ── Local profiles ("accounts" without accounts) ───────────────────────────
  const esc = (t: string): string => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  function renderProfileBar(): void {
    const bar = root.querySelector('#profile-bar') as HTMLElement | null;
    if (!bar) return;
    const active = activeProfileId();
    bar.innerHTML = listProfiles().map(p => `
      <button class="option-btn ${p.id === active ? 'selected' : ''}" data-pid="${p.id}"
        title="${p.id === active ? 'Current profile (stored on this device only)' : 'Switch to ' + esc(p.name)}">${p.emoji} ${esc(p.name)}</button>`).join('')
      + `<button class="option-btn" id="profile-add-btn" title="Add a profile (stays on this device)">＋ Add</button>`;
    bar.querySelectorAll('[data-pid]').forEach(btn => btn.addEventListener('click', () => {
      const pid = (btn as HTMLElement).dataset.pid!;
      if (pid === active) return;
      setActiveProfile(pid);
      location.reload();
    }));
    bar.querySelector('#profile-add-btn')!.addEventListener('click', () => {
      const name = window.prompt('Name for the new profile (kept on this device only):');
      if (!name || !name.trim()) return;
      const p = createProfile(name);
      setActiveProfile(p.id);
      location.reload();
    });
  }
  renderProfileBar();

  // Daily goal ring (bar) + streak
  void (async () => {
    try {
      const log = await loadDaily();
      const today = countOn(log);
      const streak = streakOf(log);
      const sub = root.querySelector('#train-sub');
      if (sub) {
        const donePart = today >= DAILY_GOAL ? `✅ Today done (${today}/${DAILY_GOAL})` : `Today: ${today}/${DAILY_GOAL} answers`;
        sub.textContent = `${donePart}${streak > 0 ? ` · 🔥 ${streak}-day streak` : ''} — puzzles plus the mistakes you made in your own games.`;
      }
      const fill = root.querySelector('#goal-fill') as HTMLElement | null;
      if (fill) fill.style.width = `${Math.min(100, Math.round((today / DAILY_GOAL) * 100))}%`;
      const dbtn = root.querySelector('#daily-btn') as HTMLButtonElement | null;
      if (dbtn) dbtn.textContent = today >= DAILY_GOAL ? `▶ Today's training — goal done ✓ (${today})` : `▶ Today's training (${today}/${DAILY_GOAL})`;
    } catch { /* storage blocked */ }
  })();
  root.querySelector('#placement-btn')!.addEventListener('click', () => {
    navigate({ to: 'placement' });
  });

  root.querySelector('#learn-btn')!.addEventListener('click', () => {
    navigate({ to: 'lessons' });
  });

  // Display settings: theme + piece style (persisted in localStorage)
  root.querySelectorAll('[data-theme]').forEach(btn => {
    const idx = parseInt((btn as HTMLElement).dataset.theme!);
    if (idx === getThemeIndex()) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-theme]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setThemeIndex(idx);
    });
  });
  root.querySelectorAll('[data-words]').forEach(btn => {
    const on = (btn as HTMLElement).dataset.words === '1';
    if (on === getKidWords()) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-words]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setKidWords(on);
    });
  });
  root.querySelectorAll('[data-pieces]').forEach(btn => {
    const style = (btn as HTMLElement).dataset.pieces as 'glyph' | 'vector';
    if (style === getPieceStyle()) btn.classList.add('selected');
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-pieces]').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      setPieceStyle(style);
    });
  });

  root.querySelector('#progress-btn')!.addEventListener('click', () => navigate({ to: 'progress' }));

  // Privacy / terms dialog
  const privacyDialog = root.querySelector('#privacy-dialog') as HTMLDialogElement;
  root.querySelector('#privacy-btn')!.addEventListener('click', () => privacyDialog.showModal());
  root.querySelector('#privacy-close-btn')!.addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('cancel', () => privacyDialog.close());

  // Erase every trace: IndexedDB (games, cards, profile) + localStorage.
  // Nothing exists anywhere else — this is the whole dataset.
  root.querySelector('#erase-data-btn')!.addEventListener('click', async () => {
    if (!confirm('Erase ALL local data? Your games, progress and settings on this device will be deleted.')) return;
    for (const name of allDbNames()) {
      await new Promise<void>((resolve) => {
        const req = indexedDB.deleteDatabase(name);
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      });
    }
    localStorage.clear();
    location.reload();
  });

  return () => {};
}
