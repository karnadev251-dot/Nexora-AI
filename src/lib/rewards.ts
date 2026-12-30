import { dayNumber } from "./stats.ts";

export type Activity = { sessions: { minutes: number; at: string }[]; reviews: string[]; tests: string[] };
type Day = { minutes: number; reviews: number; tests: number };

export function rewards(a: Activity, goals: { daily_minutes: number; weekly_days: number }, now = new Date()) {
  const days = new Map<number, Day>();
  const day = (at: string) => {
    const key = dayNumber(new Date(at));
    const d = days.get(key) ?? { minutes: 0, reviews: 0, tests: 0 };
    days.set(key, d);
    return d;
  };
  a.sessions.forEach((s) => (day(s.at).minutes += s.minutes));
  a.reviews.forEach((at) => day(at).reviews++);
  a.tests.forEach((at) => day(at).tests++);

  // Daily caps: marathon sessions earn nothing extra.
  const xp = [...days.values()].reduce((n, d) => n + Math.min(d.minutes, 90) + Math.min(d.reviews, 30) + Math.min(d.tests, 3) * 10, 0);
  const today = dayNumber(now);
  const monday = today - ((today + 3) % 7);
  const weekDays = [...days.keys()].filter((k) => k >= monday && k <= today).length;
  const total = (f: (d: Day) => number) => [...days.values()].reduce((n, d) => n + f(d), 0);

  const badges = [
    ["First step", "Log your first study session", a.sessions.length >= 1],
    ["Ten hours", "Study 600 minutes in total", total((d) => d.minutes) >= 600],
    ["Memory builder", "Complete 50 card reviews", a.reviews.length >= 50],
    ["Test ready", "Submit 5 tests", a.tests.length >= 5],
    ["Regular", "Study on 20 different days", days.size >= 20],
  ].map(([name, how, earned]) => ({ name: name as string, how: how as string, earned: earned as boolean }));

  return { xp, level: Math.floor(xp / 500) + 1, todayMinutes: days.get(today)?.minutes ?? 0, weekDays, dailyDone: (days.get(today)?.minutes ?? 0) >= goals.daily_minutes, weeklyDone: weekDays >= goals.weekly_days, badges };
}
