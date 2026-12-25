import { navigate } from '../main';
import { LESSONS } from '../lessons';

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
      </div>`;

  html += `</div>`;
  root.innerHTML = html;

  root.querySelector('#openings-card')!.addEventListener('click', () => {
    navigate({ to: 'openings' });
  });
  root.querySelector('#strategies-card')!.addEventListener('click', () => {
    navigate({ to: 'tutor-strategy' });
  });

  root.querySelector('#back-btn')!.addEventListener('click', () => {
    navigate({ to: 'start' });
  });


  // (openings / strategies cards have their own handlers — exclude them)
  root.querySelectorAll('.lesson-card:not(#openings-card):not(#strategies-card)').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt((card as HTMLElement).dataset.index ?? '0', 10);
      navigate({ to: 'lesson', params: { lessonIndex: idx } });
    });
  });

  return () => {};
}
