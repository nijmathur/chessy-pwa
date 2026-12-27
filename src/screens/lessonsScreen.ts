import { navigate } from '../main';
import { LESSONS } from '../lessons';
import { dbAll, dbGet } from '../storage/db';
import { estimatePlayingElo } from '../learning/skill';
import { STEPS, TRACK_TITLES, stepStatus } from '../curriculum/steps';

export function lessonsScreen(root: HTMLElement): () => void {
  // Group lessons by category
  const categories: Map<string, number[]> = new Map();
  LESSONS.forEach((lesson, i) => {
    const arr = categories.get(lesson.category) ?? [];
    arr.push(i);
    categories.set(lesson.category, arr);
  });

  let html = `
    <div class="lessons-screen">
      <div class="lessons-title">📚 Learn Chess</div>
      <button class="lessons-back" id="back-btn">← Main Menu</button>
  `;

  html += `
    <div class="lesson-category">🎯 Your Training Path</div>
    <div id="path-wrap"><div class="review-status">Loading…</div></div>
  `;

  for (const [category, indices] of categories) {
    html += `<div class="lesson-category">${category}</div>`;
    html += `<div class="lessons-grid">`;
    for (const i of indices) {
      const lesson = LESSONS[i];
      const kindLabel = lesson.kind === 'task' ? 'Puzzle' : 'Explore';
      html += `
        <button class="lesson-card" data-index="${i}">
          <span class="lesson-card-icon">${lesson.icon}</span>
          <span class="lesson-card-title">${lesson.title}</span>
          <span class="lesson-card-kind">${kindLabel}</span>
        </button>
      `;
    }
    html += `</div>`;
  }

  // Openings & Counters + Strategy Drills — full tracks inside Learn Chess
  html += `<div class="lesson-category">Openings &amp; Counters</div>`;
  html += `<div class="lessons-grid">
        <button class="lesson-card" id="openings-card">
          <span class="lesson-card-icon">♚︎</span>
          <span class="lesson-card-title">18 Openings &amp; their Counters</span>
          <span class="lesson-card-kind">Watch → Play the counter</span>
        </button>
      </div>`;
  html += `<div class="lesson-category">Strategy Drills</div>`;
  html += `<div class="lessons-grid">
        <button class="lesson-card" id="strategies-card">
          <span class="lesson-card-icon">🎓</span>
          <span class="lesson-card-title">15 Strategy Drills</span>
          <span class="lesson-card-kind">Coach plays with you</span>
        </button>
        <button class="lesson-card" id="models-card">
          <span class="lesson-card-icon">🏆</span>
          <span class="lesson-card-title">Model Games</span>
          <span class="lesson-card-kind">The Opera Game · Legal's Mate</span>
        </button>
      </div>`;

  html += `</div>`;
  root.innerHTML = html;

  // Training path: steps with mastery gates (non-blocking — locked steps
  // are still openable, the lock is guidance from the path order)
  (async () => {
    const wrap = root.querySelector('#path-wrap');
    if (!wrap) return;
    let cards: { id: string; stage: number }[] = [];
    try { cards = await dbAll('cards'); } catch { /* storage blocked */ }
    if (!root.contains(wrap)) return;
    // Level-aware path: strong players can skip ahead past soft locks
    let estRating: number | null = null;
    try {
      const rr = await dbGet<{ rating?: number }>('profile', 'rating');
      const pl = await dbGet<{ rating?: number }>('profile', 'placement');
      estRating = rr?.rating ?? pl?.rating ?? null;
    } catch { /* storage blocked */ }
    const playElo = estRating !== null ? estimatePlayingElo(estRating) : null;
    const banner = estRating === null
      ? '🎯 Take "Find my level" (1-min test on the main menu) and this path + Daily Training will match you.'
      : estRating >= 1200
        ? `🎯 Your level ≈ ${playElo} — you can skip ahead: locked steps below are open for you.`
        : estRating < 1000
          ? `🎯 Your level ≈ ${playElo} — start with T1: mates and free pieces come before openings.`
          : `🎯 Your level ≈ ${playElo} — Daily Training picks puzzles near this level.`;
    let out = `<div class="level-banner">${banner}</div>`;
    for (const t of [1, 2, 3] as const) {
      out += `<div class="path-track">${TRACK_TITLES[t]}</div>`;
      for (const st of STEPS.filter(s => s.track === t)) {
        let status = stepStatus(st, cards);
        if (status === 'locked' && estRating !== null && estRating >= 1200) status = 'available';
        const badge = status === 'mastered' ? '✓' : status === 'locked' ? '🔒' : '▶';
        const hint = status === 'locked' ? ' · finish the earlier step first' : status === 'mastered' ? ' · mastered' : '';
        out += `
          <div class="step-row ${status}">
            <span class="step-badge">${badge}</span>
            <span class="step-main">
              <span class="step-title">${st.title}</span>
              <span class="step-desc">${st.description} (${st.puzzleIds.length} puzzles${hint})</span>
            </span>
            <button class="btn-secondary step-go" data-step="${st.id}">${status === 'mastered' ? 'Review' : 'Practise'}</button>
          </div>`;
      }
    }
    wrap.innerHTML = out;
    wrap.querySelectorAll('.step-go').forEach(btn => btn.addEventListener('click', () => {
      navigate({ to: 'session', params: { stepId: (btn as HTMLElement).dataset.step! } });
    }));
  })();

  root.querySelector('#openings-card')!.addEventListener('click', () => {
    navigate({ to: 'openings' });
  });
  root.querySelector('#strategies-card')!.addEventListener('click', () => {
    navigate({ to: 'tutor-strategy' });
  });
  root.querySelector('#models-card')!.addEventListener('click', () => {
    navigate({ to: 'models' });
  });

  root.querySelector('#back-btn')!.addEventListener('click', () => {
    navigate({ to: 'start' });
  });


  // (openings / strategies cards have their own handlers — exclude them)
  root.querySelectorAll('.lesson-card:not(#openings-card):not(#strategies-card):not(#models-card)').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt((card as HTMLElement).dataset.index ?? '0', 10);
      navigate({ to: 'lesson', params: { lessonIndex: idx } });
    });
  });

  return () => {};
}
