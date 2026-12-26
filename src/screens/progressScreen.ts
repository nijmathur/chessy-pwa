import { navigate } from '../main';
import { dbAll, dbGet } from '../storage/db';
import { pickDue, type Card } from '../learning/srs';
import { PUZZLES } from '../curriculum/puzzles';
import type { ArchivedGame } from './reviewScreen';

/**
 * Progress — everything lives locally (IndexedDB). No sync, no accounts.
 * Shows: puzzle mastery, SRS load, puzzle rating, per-theme accuracy,
 * recent game-review accuracy, and local export (JSON / print).
 */
export function progressScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="review-screen">
      <div class="review-title">📊 Your Progress</div>
      <div class="review-status">Stored only on this device — nothing leaves it.</div>
      <div id="prog-body"><div class="review-status">Loading…</div></div>
      <div class="panel-btns">
        <button class="btn-secondary" id="prog-export-btn" title="Download all your local Chessy data as a JSON file">📤 Export my data (JSON)</button>
        <button class="btn-secondary" id="prog-print-btn" title="Print this page or save it as a PDF">🖨 Print / save PDF</button>
        <button class="btn-secondary" id="prog-menu-btn">Main Menu</button>
      </div>
    </div>
  `;
  const body = root.querySelector('#prog-body') as HTMLElement;
  let killed = false;
  let exportData: any = null;

  const THEME_NAMES: Record<string, string> = {
    hanging: 'Hanging pieces', mate1: 'Mate in 1', fork: 'Fork',
    pin: 'Pin', skewer: 'Skewer', discovered: 'Discovered attack', endgame: 'Endgame',
  };

  (async () => {
    const games = await dbAll<ArchivedGame>('games');
    const cards = await dbAll<Card & { lastCorrect?: boolean }>('cards');

    const reviewed = games
      .filter(g => g.review)
      .sort((a, b) => (b.review!.reviewedAt) - (a.review!.reviewedAt));
    const recent = reviewed.slice(0, 8);

    const puzzleCards = cards.filter(c => c.id.startsWith('puzzle:'));
    const blunderCards = cards.filter(c => c.kind === 'blunder');
    const due = pickDue(cards, 999).length;
    const mastered = puzzleCards.filter(c => c.stage >= 3).length;

    const placement = await dbGet<{ band: number }>('profile', 'placement').catch(() => undefined);
    const ratingRec = await dbGet<{ rating?: number; games?: number }>('profile', 'rating').catch(() => undefined);
    const themeStatsRaw = (await dbGet<Record<string, any>>('profile', 'themeStats').catch(() => undefined)) ?? {};
    const themeStats: Record<string, { attempts: number; correct: number }> = {};
    for (const [k, v] of Object.entries(themeStatsRaw)) {
      if (k !== 'key' && v && typeof v === 'object') themeStats[k] = v as { attempts: number; correct: number };
    }

    const accs = reviewed.slice(0, 10).map(g => g.review!.accuracy);
    const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;

    const stat = (label: string, value: string) =>
      `<div class="prog-stat"><span class="prog-stat-label">${label}</span><span class="prog-stat-value">${value}</span></div>`;

    const themeRows = Object.entries(themeStats)
      .sort((a, b) => b[1].attempts - a[1].attempts)
      .map(([theme, rec]) => {
        const pct = rec.attempts ? Math.round((rec.correct / rec.attempts) * 100) : 0;
        return `<tr>
          <td>${THEME_NAMES[theme] ?? theme}</td>
          <td>${rec.attempts}</td>
          <td>${rec.correct}</td>
          <td>${pct}%</td>
        </tr>`;
      }).join('');

    body.innerHTML = `
      <div class="prog-grid">
        ${stat('Puzzles practised', `${puzzleCards.length} / ${PUZZLES.length}`)}
        ${stat('Puzzles mastered (stage 3+)', `${mastered}`)}
        ${stat('Reviews due now', `${due}`)}
        ${stat('Blunder Gym cards', `${blunderCards.length}`)}
        ${placement ? stat('Placement level', `L${placement.band}`) : stat('Placement level', 'not tested')}
        ${ratingRec?.rating ? stat('Puzzle rating (local)', `${ratingRec.rating}`) : stat('Puzzle rating (local)', '—')}
        ${stat('Games played', `${games.length}`)}
        ${stat('Games reviewed', `${reviewed.length}`)}
        ${avgAcc !== null ? stat('Avg accuracy (last 10 games)', `${avgAcc}%`) : ''}
      </div>
      ${themeRows ? `
        <div class="lesson-category">Accuracy by theme</div>
        <table class="prog-table">
          <tr><th>Theme</th><th>Attempts</th><th>Solved</th><th>Accuracy</th></tr>
          ${themeRows}
        </table>
        <div class="review-status" style="font-size:11px;margin-top:4px">Weakest rows first? Work those in Daily Training — the queue mixes your due cards with new puzzles.</div>
      ` : ''}
      ${recent.length ? `
        <div class="lesson-category">Recent game reviews</div>
        <table class="prog-table">
          <tr><th>Date</th><th>Accuracy</th><th>Blunders</th><th>Mistakes</th></tr>
          ${recent.map(g => `
            <tr>
              <td>${new Date(g.date).toLocaleDateString()}</td>
              <td>${g.review!.accuracy}%</td>
              <td>${g.review!.blunders}</td>
              <td>${g.review!.mistakes}</td>
            </tr>`).join('')}
        </table>
      ` : '<div class="review-status" style="margin-top:12px">Play a game, then press "Review Game" — your accuracy and mistakes will appear here.</div>'}
    `;

    // Local-only export payload (no network)
    exportData = {
      exportedAt: new Date().toISOString(),
      app: 'chessy',
      note: 'All data was stored locally on this device; this export contains nothing collected from anywhere else.',
      placement: placement ?? null,
      rating: ratingRec ?? null,
      themeStats,
      cards,
      games,
    };
    void killed;
  })().catch(e => { body.innerHTML = `<div class="review-status">Could not load progress: ${e.message}</div>`; });

  root.querySelector('#prog-export-btn')!.addEventListener('click', () => {
    if (!exportData) return;
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `chessy-progress-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  root.querySelector('#prog-print-btn')!.addEventListener('click', () => window.print());
  root.querySelector('#prog-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));

  return () => { killed = true; };
}
