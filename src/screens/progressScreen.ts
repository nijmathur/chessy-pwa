import { navigate } from '../main';
import { dbAll, dbGet } from '../storage/db';
import { pickDue, type Card } from '../learning/srs';
import { PUZZLES } from '../curriculum/puzzles';
import type { ArchivedGame } from './reviewScreen';

/**
 * Progress — everything lives locally (IndexedDB). No sync, no accounts.
 * Shows: puzzle mastery, SRS load, recent game-review accuracy.
 */
export function progressScreen(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="review-screen">
      <div class="review-title">📊 Your Progress</div>
      <div class="review-status">Stored only on this device — nothing leaves it.</div>
      <div id="prog-body"><div class="review-status">Loading…</div></div>
      <div class="panel-btns">
        <button class="btn-secondary" id="prog-menu-btn">Main Menu</button>
      </div>
    </div>
  `;
  const body = root.querySelector('#prog-body') as HTMLElement;
  let killed = false;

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

    const accs = reviewed.slice(0, 10).map(g => g.review!.accuracy);
    const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;

    const stat = (label: string, value: string) =>
      `<div class="prog-stat"><span class="prog-stat-label">${label}</span><span class="prog-stat-value">${value}</span></div>`;

    body.innerHTML = `
      <div class="prog-grid">
        ${stat('Puzzles practised', `${puzzleCards.length} / ${PUZZLES.length}`)}
        ${stat('Puzzles mastered (stage 3+)', `${mastered}`)}
        ${stat('Reviews due now', `${due}`)}
        ${stat('Blunder Gym cards', `${blunderCards.length}`)}
        ${placement ? stat('Placement level', `L${placement.band}`) : stat('Placement level', 'not tested')}
        ${stat('Games played', `${games.length}`)}
        ${stat('Games reviewed', `${reviewed.length}`)}
        ${avgAcc !== null ? stat('Avg accuracy (last 10 games)', `${avgAcc}%`) : ''}
      </div>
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
    void killed;
  })().catch(e => { body.innerHTML = `<div class="review-status">Could not load progress: ${e.message}</div>`; });

  root.querySelector('#prog-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));
  return () => { killed = true; };
}
