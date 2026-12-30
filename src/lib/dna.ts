import { dayNumber, type Session } from "./stats.ts";

export const MIN_SESSIONS = 5;

export function learningDna(sessions: Session[], now = new Date()) {
  const sorted = [...sessions].sort((a, b) => a.at.localeCompare(b.at)); // oldest first
  const today = dayNumber(now);
  const recent = sorted.filter((s) => today - dayNumber(new Date(s.at)) < 14);
  const groups = new Map<string, Session[]>();
  for (const s of sorted) groups.set(s.topicId, [...(groups.get(s.topicId) ?? []), s]);

  const topics = [...groups.values()].map((list) => {
    const first = list[0]!;
    const last = list[list.length - 1]!;
    return {
      topicId: last.topicId, topic: last.topic, subject: last.subject,
      sessions: list.length,
      minutes: list.reduce((n, s) => n + s.minutes, 0),
      confidence: last.confidence,
      change: last.confidence - first.confidence,
      daysAgo: today - dayNumber(new Date(last.at)),
    };
  });

  const weak = topics.filter((t) => t.confidence <= 2);
  const strong = topics.filter((t) => t.confidence >= 4 && t.sessions >= 2);
  const stale = topics.filter((t) => t.confidence > 2 && t.daysAgo >= 14);
  const ready = sessions.length >= MIN_SESSIONS;
  const advice = ready
    ? [
        ...weak.map((t) => ({ text: `Revisit ${t.topic}`, why: `Your latest confidence is ${t.confidence}/5.` })),
        ...topics.filter((t) => t.confidence > 2 && t.change < 0).map((t) => ({ text: `Check ${t.topic} again`, why: `Confidence dropped by ${-t.change} since your first session.` })),
        ...stale.map((t) => ({ text: `Quick recall: ${t.topic}`, why: `Last studied ${t.daysAgo} days ago.` })),
      ].slice(0, 5)
    : [];

  return { ready, total: sessions.length, activeDays: new Set(recent.map((s) => dayNumber(new Date(s.at)))).size, minutes14: recent.reduce((n, s) => n + s.minutes, 0), topics, weak, strong, advice };
}
