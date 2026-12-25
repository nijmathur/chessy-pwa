import { navigate } from '../main';
import type { Difficulty } from '../engine/ai';

export function startScreen(root: HTMLElement): () => void {
  let playerColor: 'w' | 'b' = 'w';
  let difficulty: Difficulty = 'Medium';

  root.innerHTML = `
    <div class="start-screen">
      <div class="start-title">♛︎&nbsp;&nbsp;Chessy&nbsp;&nbsp;♛︎</div>
      <div class="start-subtitle">Play chess against the computer</div>

      <div class="start-section-label">Play as:</div>
      <div class="option-group" id="color-group">
        <button class="option-btn selected" data-color="w"><span class="pc-w">♚︎</span> White</button>
        <button class="option-btn" data-color="b"><span class="pc-b">♚︎</span> Black</button>
      </div>

      <div class="start-section-label">Difficulty:</div>
      <div class="option-group" id="diff-group">
        <button class="option-btn" data-diff="Beginner">Beginner</button>
        <button class="option-btn" data-diff="Easy">Easy</button>
        <button class="option-btn selected" data-diff="Medium">Medium</button>
        <button class="option-btn" data-diff="Hard">Hard</button>
        <button class="option-btn" data-diff="Expert">Expert</button>
      </div>

      <div class="start-actions">
        <button class="btn-primary" id="start-btn">▶&nbsp; Start Game</button>
        <button class="btn-secondary" id="daily-btn" style="background:#6A1B9A;color:#fff;">
          💥&nbsp; Daily Training
        </button>
        <button class="btn-secondary" id="tutor-btn" style="background:#1565C0;color:#fff;">
          🎓&nbsp; Tutor Mode
        </button>
        <button class="btn-secondary" id="learn-btn" style="background:#27AE60;color:#000;">
          📚&nbsp; Learn Chess
        </button>
        <button class="btn-secondary" id="openings-btn" style="background:#8D6E63;color:#fff;">
          📖&nbsp; Openings &amp; Counters
        </button>
      </div>

      <div id="ios-hint" style="display:none;margin-top:20px;font-size:11px;color:#888;text-align:center;max-width:260px;">
        📱 Tip: Tap Share → "Add to Home Screen" to install Chessy and play offline!
      </div>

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
        <div class="panel-btns">
          <button class="btn-secondary" id="privacy-close-btn">Close</button>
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

  // Color selection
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

  root.querySelector('#start-btn')!.addEventListener('click', () => {
    navigate({ to: 'game', params: { playerColor, difficulty } });
  });

  root.querySelector('#tutor-btn')!.addEventListener('click', () => {
    navigate({ to: 'tutor-strategy' });
  });

  root.querySelector('#learn-btn')!.addEventListener('click', () => {
    navigate({ to: 'lessons' });
  });

  root.querySelector('#daily-btn')!.addEventListener('click', () => {
    navigate({ to: 'session' });
  });

  root.querySelector('#openings-btn')!.addEventListener('click', () => {
    navigate({ to: 'openings' });
  });

  // Privacy / terms dialog
  const privacyDialog = root.querySelector('#privacy-dialog') as HTMLDialogElement;
  root.querySelector('#privacy-btn')!.addEventListener('click', () => privacyDialog.showModal());
  root.querySelector('#privacy-close-btn')!.addEventListener('click', () => privacyDialog.close());
  privacyDialog.addEventListener('cancel', () => privacyDialog.close());

  return () => {}; // no cleanup needed
}
