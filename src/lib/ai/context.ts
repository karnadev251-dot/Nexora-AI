export function buildContext(chunks: { page: number; content: string }[], maxChars = 40_000) {
  let text = "";
  const pages = new Set<number>();
  let truncated = false;
  for (const c of chunks) {
    const part = `[page ${c.page}] ${c.content}\n`;
    if (text.length + part.length > maxChars) { truncated = true; break; }
    text += part;
    pages.add(c.page);
  }
  return { text, pages: [...pages].sort((a, b) => a - b), truncated };
}
