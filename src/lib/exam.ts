export type Result = { prompt: string; options: string[]; answer: number; chosen: number | null; explanation: string; topic: string };

/** Accuracy per topic, weakest first. Unanswered counts as wrong. */
export function topicAccuracy(results: Result[]) {
  const map = new Map<string, { right: number; total: number }>();
  for (const r of results) {
    const t = map.get(r.topic) ?? { right: 0, total: 0 };
    map.set(r.topic, { right: t.right + (r.chosen === r.answer ? 1 : 0), total: t.total + 1 });
  }
  return [...map].map(([topic, t]) => ({ topic, ...t, percent: Math.round((t.right / t.total) * 100) })).sort((a, b) => a.percent - b.percent);
}
