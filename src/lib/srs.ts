import { dayNumber } from "./stats.ts";

const DAYS = [1, 2, 4, 7, 14, 30]; // gap after reaching each box

/** Remembered moves up a box. Forgotten restarts and returns in 10 minutes. */
export function schedule(box: number, remembered: boolean, now = new Date()) {
  if (!remembered) return { box: 0, due_at: new Date(now.getTime() + 600_000).toISOString() };
  const next = Math.min(box + 1, 5);
  return { box: next, due_at: new Date(now.getTime() + DAYS[next]! * 86_400_000).toISOString() };
}

/** Cards due on each of the next 7 India-time days. Overdue counts as today. */
export function week(dueDates: string[], now = new Date()) {
  const today = dayNumber(now);
  return Array.from({ length: 7 }, (_, i) => ({
    offset: i,
    count: dueDates.filter((d) => Math.max(dayNumber(new Date(d)), today) === today + i).length,
  }));
}
