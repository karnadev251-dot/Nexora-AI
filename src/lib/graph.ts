export type Link = { from: string; to: string };

/** Unfinished prerequisites first, then the target. Safe against cycles. */
export function route(target: string, links: Link[], done: Set<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    links.filter((l) => l.to === id).forEach((l) => visit(l.from));
    if (id === target || !done.has(id)) out.push(id);
  };
  visit(target);
  return out;
}

export function depth(id: string, links: Link[], seen = new Set<string>()): number {
  if (seen.has(id)) return 0;
  const next = new Set(seen).add(id);
  return Math.max(0, ...links.filter((l) => l.to === id).map((l) => 1 + depth(l.from, links, next)));
}

/** Unfinished topics ranked by how many later topics they hold back. */
export function bottlenecks(links: Link[], done: Set<string>) {
  const later = (id: string, seen = new Set<string>()): Set<string> => {
    links.filter((l) => l.from === id && !seen.has(l.to)).forEach((l) => { seen.add(l.to); later(l.to, seen); });
    return seen;
  };
  return [...new Set(links.map((l) => l.from))]
    .filter((id) => !done.has(id))
    .map((id) => ({ id, blocks: [...later(id)].filter((x) => x !== id && !done.has(x)).length }))
    .filter((x) => x.blocks > 0)
    .sort((a, b) => b.blocks - a.blocks);
}
