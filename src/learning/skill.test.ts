import { describe, it, expect } from 'vitest';
import { PUZZLES } from '../curriculum/puzzles';
import {
  puzzleDifficulty, buildSkillMap, weakestTheme, estimatePlayingElo,
  levelBandFor, levelLabel, adjustEstimate, pickQuestion, finalPlacementRating,
  PLACEMENT_QUESTIONS,
} from './skill';

describe('puzzle difficulty estimate', () => {
  it('is deterministic and in a sensible rating band', () => {
    for (const p of PUZZLES) {
      const d = puzzleDifficulty(p);
      expect(d).toBe(puzzleDifficulty(p));
      expect(d).toBeGreaterThanOrEqual(500);
      expect(d).toBeLessThanOrEqual(1700);
    }
  });

  it('band-1 puzzles are on average easier than band-3', () => {
    const avg = (band: number): number => {
      const list = PUZZLES.filter(p => p.band === band).map(puzzleDifficulty);
      return list.reduce((a, b) => a + b, 0) / list.length;
    };
    expect(avg(1)).toBeLessThan(avg(2));
    expect(avg(2)).toBeLessThan(avg(3));
  });
});

describe('skill map', () => {
  it('classifies strong / weak / ok / unseen', () => {
    const rows = buildSkillMap(
      [
        { id: 'puzzle:a', stage: 3, theme: 'fork' },
        { id: 'puzzle:b', stage: 0, theme: 'fork' },
        { id: 'puzzle:c', stage: 1, theme: 'pin' },
      ],
      {
        fork: { attempts: 8, correct: 7 },   // 88% → strong
        pin: { attempts: 3, correct: 1 },    // 33% → weak
        hanging: { attempts: 3, correct: 2 },// 67% → ok
      },
    );
    const byTheme = Object.fromEntries(rows.map(r => [r.theme, r]));
    expect(byTheme.fork.status).toBe('strong');
    expect(byTheme.pin.status).toBe('weak');
    expect(byTheme.hanging.status).toBe('ok');
    expect(byTheme.mate1.status).toBe('unseen');
    expect(byTheme.fork.puzzlesSeen).toBe(2);
    expect(byTheme.fork.puzzlesMastered).toBe(1);
  });

  it('weakestTheme prefers weak themes and then least-attempted', () => {
    const rows = buildSkillMap([], {
      fork: { attempts: 6, correct: 2 },
      hanging: { attempts: 6, correct: 5 },
    });
    const w = weakestTheme(rows)!;
    expect(w.theme).toBe('fork');
    expect(w.status).toBe('weak');
  });
});

describe('rating → level helpers', () => {
  it('maps the puzzle scale to a rough playing estimate (monotonic, floored)', () => {
    expect(estimatePlayingElo(850)).toBeLessThan(estimatePlayingElo(1150));
    expect(estimatePlayingElo(400)).toBe(400);
  });

  it('bands and labels follow the thresholds', () => {
    expect(levelBandFor(900)).toBe(1);
    expect(levelBandFor(1100)).toBe(2);
    expect(levelBandFor(1400)).toBe(3);
    expect(levelLabel(800)).toBe('Just starting');
    expect(levelLabel(1150)).toBe('Improving');
  });
});

describe('adaptive placement staircase', () => {
  it('correct answers move the estimate up, wrong move it down, clamped', () => {
    expect(adjustEstimate(1000, true)).toBe(1120);
    expect(adjustEstimate(1000, false)).toBe(880);
    expect(adjustEstimate(1800, true)).toBe(1800);
    expect(adjustEstimate(550, false)).toBe(550);
  });

  it('a 3-of-6 staircase lands near the middle; all-6 goes high; 0-of-6 goes low', () => {
    let est = 1000;
    for (let i = 0; i < PLACEMENT_QUESTIONS; i++) est = adjustEstimate(est, i < 3);
    expect(finalPlacementRating(est)).toBeGreaterThan(900);
    expect(finalPlacementRating(est)).toBeLessThan(1150);
    let hi = 1000, lo = 1000;
    for (let i = 0; i < PLACEMENT_QUESTIONS; i++) { hi = adjustEstimate(hi, true); lo = adjustEstimate(lo, false); }
    expect(hi).toBeGreaterThan(1400);
    expect(lo).toBeLessThan(700);
  });

  it('pickQuestion picks unasked puzzles near the estimate', () => {
    const asked = new Set<string>();
    const q1 = pickQuestion(1000, asked)!;
    expect(q1).toBeTruthy();
    expect(Math.abs(puzzleDifficulty(q1) - 1000)).toBeLessThan(200);
    asked.add(q1.id);
    const q2 = pickQuestion(1000, asked)!;
    expect(q2.id).not.toBe(q1.id);
  });
});
