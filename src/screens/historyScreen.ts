import { navigate } from '../main';
import { dbAll, dbDelete, dbPut } from '../storage/db';
import { parsePgnGames } from '../chess/pgnImport';
import type { ArchivedGame } from './reviewScreen';

/**
 * Game history — every archived game on this device, plus PGN import.
 * Nothing leaves the device; importing reads a pasted string or a chosen file.
 */
export function historyScreen(root: HTMLElement): () => void {
  let killed = false;
  let playerColor: 'w' | 'b' = 'w';

  root.innerHTML = `
    <div class="lessons-screen">
      <div class="lessons-title">📜 Game History</div>
      <button class="lessons-back" id="hist-back-btn">← Main Menu</button>
      <div class="review-status" id="hist-status" style="padding:0 12px">Stored only on this device.</div>

      <details class="gym-explainer" id="hist-import" style="margin:8px 12px">
        <summary>📥 Import games from PGN (paste or file)</summary>
        <div class="start-section-label" style="margin-top:6px">The moves below are played by…</div>
        <div class="option-group" id="hist-color-group">
          <button class="option-btn selected" data-color="w">White</button>
          <button class="option-btn" data-color="b">Black</button>
        </div>
        <textarea id="hist-pgn-text" rows="4" placeholder="Paste PGN here — one or several games"
          style="width:100%;margin:6px 0;padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-family:monospace;font-size:12px"></textarea>
        <div class="panel-btns">
          <input type="file" id="hist-file" accept=".pgn,text/plain" style="display:none">
          <button class="btn-secondary" id="hist-file-btn">📁 Choose .pgn file</button>
          <button class="btn-primary" id="hist-import-btn">Import</button>
        </div>
        <div class="review-status" id="hist-import-msg" style="font-size:12px"></div>
      </details>

      <div id="hist-list" style="padding:0 12px"></div>
      <div class="panel-btns" style="padding:0 12px 16px">
        <button class="btn-secondary" id="hist-menu-btn">Main Menu</button>
      </div>
    </div>
  `;

  const statusEl = root.querySelector('#hist-status') as HTMLElement;
  const listEl = root.querySelector('#hist-list') as HTMLElement;
  const msgEl = root.querySelector('#hist-import-msg') as HTMLElement;
  const textEl = root.querySelector('#hist-pgn-text') as HTMLTextAreaElement;

  function describe(g: ArchivedGame): string {
    const players = g.white || g.black
      ? `${g.white ?? '?'} — ${g.black ?? '?'}`
      : (g.playerColor === 'w' ? 'You (White)' : 'You (Black)') + ` vs ${g.difficulty === 'Imported' ? 'Imported' : 'Computer ' + g.difficulty}`;
    const resultLabel = g.result === '1-0' ? '1–0' : g.result === '0-1' ? '0–1' : g.result === '1/2-1/2' ? '½–½' : 'unfinished';
    const acc = g.review ? ` · accuracy ${g.review.accuracy}%` : '';
    const d = new Date(g.date).toLocaleDateString();
    return `${d} · ${players} · ${resultLabel}${acc} · ${g.sanMoves.length} moves`;
  }

  async function render(): Promise<void> {
    if (killed) return;
    const games = (await dbAll<ArchivedGame>('games')).sort((a, b) => b.date - a.date);
    statusEl.textContent = games.length
      ? `${games.length} game${games.length === 1 ? '' : 's'} saved on this device. Tap a game to review it.`
      : 'No games yet — play one, or import a PGN above.';
    listEl.innerHTML = games.map(g => `
      <div class="step-row" data-id="${g.id}">
        <span class="step-main">
          <span class="step-title" style="font-size:13px">${describe(g)}</span>
        </span>
        <button class="btn-secondary hist-review" data-id="${g.id}">Review</button>
        <button class="btn-secondary hist-del" data-id="${g.id}" title="Delete this game">🗑</button>
      </div>`).join('');

    listEl.querySelectorAll('.hist-review').forEach(btn => btn.addEventListener('click', () => {
      navigate({ to: 'review', params: { gameId: (btn as HTMLElement).dataset.id! } });
    }));
    listEl.querySelectorAll('.hist-del').forEach(btn => btn.addEventListener('click', async () => {
      const id = (btn as HTMLElement).dataset.id!;
      if (!confirm('Delete this game from history?')) return;
      await dbDelete('games', id);
      await render();
    }));
  }

  // Colour choice for imports
  root.querySelectorAll('#hist-color-group .option-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('#hist-color-group .option-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      playerColor = (btn as HTMLElement).dataset.color as 'w' | 'b';
    });
  });

  // File picker → fills the textarea
  const fileEl = root.querySelector('#hist-file') as HTMLInputElement;
  root.querySelector('#hist-file-btn')!.addEventListener('click', () => fileEl.click());
  fileEl.addEventListener('change', () => {
    const f = fileEl.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => { textEl.value = String(reader.result ?? ''); msgEl.textContent = `Loaded ${f.name}`; };
    reader.readAsText(f);
  });

  // Import
  root.querySelector('#hist-import-btn')!.addEventListener('click', async () => {
    const text = textEl.value;
    const { games, errors } = parsePgnGames(text, playerColor);
    for (const g of games) await dbPut('games', g);
    const parts: string[] = [];
    if (games.length) parts.push(`Imported ${games.length} game${games.length === 1 ? '' : 's'} ✓`);
    if (errors.length) parts.push(errors.slice(0, 3).join(' '));
    msgEl.textContent = parts.join(' · ') || 'Nothing to import.';
    if (games.length === 1 && errors.length === 0) {
      setTimeout(() => navigate({ to: 'review', params: { gameId: games[0].id } }), 250);
    } else {
      textEl.value = '';
      await render();
    }
  });

  root.querySelector('#hist-back-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  root.querySelector('#hist-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));

  void render();

  return () => { killed = true; };
}
