// Daily goal + streak — the local habit loop (no notifications, no accounts).
import { dbGet, dbPut } from '../storage/db';

export interface DailyLog {
  key: 'daily';
  /** YYYY-MM-DD -> answers that day */
  days: Record<string, number>;
  total: number;
}

export const DAILY_GOAL = 3;

export function todayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function emptyDaily(): DailyLog {
  return { key: 'daily', days: {}, total: 0 };
}

export function countOn(log: DailyLog, d: Date = new Date()): number {
  return log.days[todayKey(d)] ?? 0;
}

/**
 * Consecutive days with at least one answer. Today counts if done; otherwise
 * the streak is still "alive" from yesterday (you can save it today).
 */
export function streakOf(log: DailyLog, now: Date = new Date()): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!(log.days[todayKey(d)] > 0)) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (log.days[todayKey(d)] > 0) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export async function loadDaily(): Promise<DailyLog> {
  const log = await dbGet<DailyLog>('profile', 'daily');
  return log && log.days ? log : emptyDaily();
}

export async function recordDaily(n = 1): Promise<DailyLog> {
  const log = await loadDaily();
  const k = todayKey();
  log.days[k] = (log.days[k] ?? 0) + n;
  log.total = (log.total ?? 0) + n;
  await dbPut('profile', log);
  return log;
}
