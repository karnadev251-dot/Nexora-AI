export type Session = { topicId: string; topic: string; subject: string; minutes: number; confidence: number; at: string };

const DAY = 86_400_000;
const GAP_DAYS = [1, 2, 4, 7, 14]; // next revision, by confidence 1 to 5
export const dayNumber = (d: Date) => Math.floor((d.getTime() + 5.5 * 3_600_000) / DAY); // India time

export function summarise(sessions: Session[], now = new Date()) {
  const sorted = [...sessions].sort((a, b) => b.at.localeCompare(a.at));
  const today = dayNumber(now);
  const days = new Set(sorted.map((s) => dayNumber(new Date(s.at))));
  let streak = 0;
  for (let d = days.has(today) ? today : today - 1; days.has(d); d--) streak++;

  const latest = new Map<string, Session>();
  for (const s of sorted) if (!latest.has(s.topicId)) latest.set(s.topicId, s);
  const topics = [...latest.values()];

  const bySubject = new Map<string, number[]>();
  for (const t of topics) bySubject.set(t.subject, [...(bySubject.get(t.subject) ?? []), t.confidence]);

  return {
    streak,
    totalMinutes: sorted.reduce((n, s) => n + s.minutes, 0),
    todayMinutes: sorted.filter((s) => dayNumber(new Date(s.at)) === today).reduce((n, s) => n + s.minutes, 0),
    recent: sorted.slice(0, 5),
    studied: topics.length,
    weak: topics.filter((t) => t.confidence <= 2),
    due: topics.filter((t) => dayNumber(new Date(t.at)) + (GAP_DAYS[t.confidence - 1] ?? 1) <= today),
    subjects: [...bySubject].map(([subject, c]) => ({ subject, confidence: Math.round((c.reduce((a, b) => a + b, 0) / c.length) * 20) })),
  };
}
