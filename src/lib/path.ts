import type { Link } from "./graph.ts";

export type PathTopic = { id: string; name: string; confidence: number | null; due: boolean; completed: boolean };

/** Completion is the student's own mark. Prerequisites also count if rated 4 or more. */
export function nextSteps(topics: PathTopic[], links: Link[]) {
  const known = new Set(topics.filter((t) => t.completed || (t.confidence ?? 0) >= 4).map((t) => t.id));
  const name = new Map(topics.map((t) => [t.id, t.name]));
  return topics
    .map((t) => {
      const missing = links.filter((l) => l.to === t.id && name.has(l.from) && !known.has(l.from)).map((l) => name.get(l.from)!);
      const weak = t.confidence !== null && t.confidence <= 2;
      let rank = 9;
      let reason = "";
      if (weak) [rank, reason] = [1, `You rated it ${t.confidence}/5`];
      else if (t.due) [rank, reason] = [2, "Revision is due"];
      else if (t.completed) rank = 9;
      else if (missing.length) [rank, reason] = [5, `First study: ${missing.join(", ")}`];
      else if (t.confidence !== null) [rank, reason] = [3, "In progress"];
      else [rank, reason] = [4, "Ready to start"];
      return { ...t, rank, reason, locked: rank === 5 };
    })
    .filter((t) => t.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}

export const milestone = (done: number, total: number) => (total ? Math.floor((done / total) * 4) * 25 : 0);
