import { navigate } from '../main';
import { dbAll, dbGet, dbPut, dbClear } from '../storage/db';
import { pickDue, type Card } from '../learning/srs';
import { PUZZLES } from '../curriculum/puzzles';
import { buildSkillMap, weakestTheme, estimatePlayingElo } from '../learning/skill';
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
        <button class="btn-secondary" id="prog-backup-btn" title="Save games, cards and settings of this profile into one file">💾 Backup profile</button>
        <button class="btn-secondary" id="prog-restore-btn" title="Load a backup file — replaces this profile's data">📥 Restore backup</button>
        <input type="file" id="prog-restore-file" accept=".json,application/json" style="display:none">
        <button class="btn-secondary" id="prog-menu-btn">Main Menu</button>
      </div>
    </div>
  `;
  const body = root.querySelector('#prog-body') as HTMLElement;
  let killed = false;
  let exportData: any = null;

  const TAG_NAMES: Record<string, string> = {
    'misses-mate': 'Missed a forced mate',
    'hangs-piece': 'Left a piece hanging',
    'loses-piece': 'Missed a free capture',
    'fork': 'Allowed a fork',
    'missed-win-material': 'Missed winning material',
    'other': 'Other / positional',
  };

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
    const ratingHist = (await dbGet<{ points?: { t: number; r: number }[] }>('profile', 'ratingHistory').catch(() => undefined))?.points ?? [];
    const themeStatsRaw = (await dbGet<Record<string, any>>('profile', 'themeStats').catch(() => undefined)) ?? {};
    const themeStats: Record<string, { attempts: number; correct: number }> = {};
    for (const [k, v] of Object.entries(themeStatsRaw)) {
      if (k !== 'key' && v && typeof v === 'object') themeStats[k] = v as { attempts: number; correct: number };
    }

    const accs = reviewed.slice(0, 10).map(g => g.review!.accuracy);
    const avgAcc = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;

    const skillRows = buildSkillMap(cards as any, themeStats);
    const weak = weakestTheme(skillRows);
    const stat = (label: string, value: string) =>
      `<div class="prog-stat"><span class="prog-stat-label">${label}</span><span class="prog-stat-value">${value}</span></div>`;

    // ── Rating trajectory (last 60 answered puzzles) ─────────────────────────
    const pts = ratingHist.slice(-60);
    let ratingChart = '';
    if (pts.length >= 2) {
      const lo = Math.min(...pts.map(p => p.r));
      const hi = Math.max(...pts.map(p => p.r));
      const W = 300, H = 70, PAD = 10;
      const x = (i: number): number => PAD + (i / (pts.length - 1)) * (W - PAD * 2);
      const y = (r: number): number => (hi === lo ? H / 2 : PAD + (1 - (r - lo) / (hi - lo)) * (H - PAD * 2));
      const poly = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.r).toFixed(1)}`).join(' ');
      const last = pts[pts.length - 1].r;
      const first = pts[0].r;
      const delta = last - first;
      ratingChart = `
        <div class="lesson-category">Rating trajectory</div>
        <svg viewBox="0 0 ${W} ${H}" class="rating-chart" role="img" aria-label="Puzzle rating over the last ${pts.length} answers">
          <polyline points="${poly}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
          <circle cx="${x(pts.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="3" fill="var(--accent)"/>
        </svg>
        <div class="review-status" style="font-size:11px">${pts.length} answers · now ${last} · ${delta >= 0 ? '+' : ''}${delta} over the window · range ${lo}–${hi}</div>`;
    }

    // ── Blunder-type heatmap (from saved review summaries) ───────────────────
    const tagCounts: Record<string, number> = {};
    for (const g of reviewed) {
      const mt = g.review?.momentTags;
      if (!mt) continue;
      for (const [k, v] of Object.entries(mt)) tagCounts[k] = (tagCounts[k] ?? 0) + (v as number);
    }
    const tagEntries = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);
    const maxTag = tagEntries.length ? tagEntries[0][1] : 1;
    const heatRows = tagEntries.map(([tag, n]) => {
      const intensity = Math.round((n / maxTag) * 100);
      return `<tr>
        <td>${TAG_NAMES[tag] ?? tag}</td>
        <td style="width:55%"><div class="heat-bar" style="width:${Math.max(8, intensity)}%;opacity:${0.35 + 0.65 * (n / maxTag)}"></div></td>
        <td>${n}</td>
      </tr>`;
    }).join('');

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
        ${ratingRec?.rating ? stat('Estimated playing strength', `~${estimatePlayingElo(ratingRec.rating)} (rough)`) : ''}
        ${stat('Games played', `${games.length}`)}
        ${stat('Games reviewed', `${reviewed.length}`)}
        ${avgAcc !== null ? stat('Avg accuracy (last 10 games)', `${avgAcc}%`) : ''}
      </div>
      ${ratingChart}
      ${heatRows ? `
        <div class="lesson-category">Blunder types (from your game reviews)</div>
        <table class="prog-table heat-table">
          <tr><th>Mistake type</th><th></th><th>Count</th></tr>
          ${heatRows}
        </table>
        <div class="review-status" style="font-size:11px;margin-top:4px">Review a game to refresh this — it tallies the teachable moments from your own mistakes.</div>
      ` : ''}
      ${themeRows ? `
        <div class="lesson-category">Accuracy by theme</div>
        <table class="prog-table">
          <tr><th>Theme</th><th>Attempts</th><th>Solved</th><th>Accuracy</th></tr>
          ${themeRows}
        </table>
        ${weak && weak.status !== 'strong' ? `<div class="review-status" style="font-size:12px;margin-top:4px">Focus next: <strong>${THEME_NAMES[weak.theme] ?? weak.theme}</strong> — ${weak.status === 'unseen' ? 'not tried yet' : weak.accuracy + '% accuracy'}.</div>` : ''}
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

  // ── Backup / restore (one file, stays local) ────────────────────────────────
  root.querySelector('#prog-backup-btn')!.addEventListener('click', async () => {
    const stores = {
      games: await dbAll('games'),
      cards: await dbAll('cards'),
      profile: await dbAll('profile'),
    };
    const bundle = { app: 'chessy-backup', v: 1, exportedAt: new Date().toISOString(), stores };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
  const restoreFile = root.querySelector('#prog-restore-file') as HTMLInputElement;
  root.querySelector('#prog-restore-btn')!.addEventListener('click', () => restoreFile.click());
  restoreFile.addEventListener('change', async () => {
    const f = restoreFile.files?.[0];
    if (!f) return;
    try {
      const bundle = JSON.parse(await f.text());
      if (bundle?.app !== 'chessy-backup' || !bundle?.stores) { alert('That is not a Chessy backup file.'); return; }
      if (!confirm('Replace ALL data in this profile with the backup? This cannot be undone.')) return;
      for (const store of ['games', 'cards', 'profile']) {
        await dbClear(store);
        for (const rec of (bundle.stores[store] ?? [])) await dbPut(store, rec);
      }
      alert('Backup restored ✓');
      location.reload();
    } catch (e) {
      alert('Could not read that backup file: ' + (e as Error).message);
    }
  });
  root.querySelector('#prog-menu-btn')!.addEventListener('click', () => navigate({ to: 'start' }));

  return () => { killed = true; };
}
