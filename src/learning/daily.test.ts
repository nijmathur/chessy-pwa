import { describe, it, expect } from 'vitest';
import { todayKey, emptyDaily, countOn, streakOf, type DailyLog } from './daily';

describe('daily goal + streak', () => {
  it('todayKey formats local dates as YYYY-MM-DD', () => {
    expect(todayKey(new Date(2026, 11, 26))).toBe('2026-12-26');
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('counts answers per day', () => {
    const log: DailyLog = { key: 'daily', days: { '2026-12-26': 4 }, total: 4 };
    expect(countOn(log, new Date(2026, 11, 26))).toBe(4);
    expect(countOn(log, new Date(2026, 11, 25))).toBe(0);
    expect(countOn(emptyDaily())).toBe(0);
  });

  it('streak counts consecutive days including today', () => {
    const log: DailyLog = {
      key: 'daily',
      days: { '2026-12-24': 1, '2026-12-25': 2, '2026-12-26': 1 },
      total: 4,
    };
    expect(streakOf(log, new Date(2026, 11, 26))).toBe(3);
  });

  it('streak stays alive from yesterday if today is not done yet', () => {
    const log: DailyLog = {
      key: 'daily',
      days: { '2026-12-24': 1, '2026-12-25': 3 },
      total: 4,
    };
    expect(streakOf(log, new Date(2026, 11, 26))).toBe(2);
  });

  it('a missed day breaks the streak', () => {
    const log: DailyLog = {
      key: 'daily',
      days: { '2026-12-22': 1, '2026-12-25': 1, '2026-12-26': 1 },
      total: 3,
    };
    expect(streakOf(log, new Date(2026, 11, 26))).toBe(2);
    // the day after: 25+26 still count as alive until a full day is missed
    expect(streakOf(log, new Date(2026, 11, 27))).toBe(2);
    expect(streakOf(log, new Date(2026, 11, 28))).toBe(0);
  });

  it('empty log → zero streak', () => {
    expect(streakOf(emptyDaily(), new Date(2026, 11, 26))).toBe(0);
  });
});
