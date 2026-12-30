export function chunkPages(pages: string[], size = 2000) {
  const out: { page: number; position: number; content: string }[] = [];
  pages.forEach((raw, i) => {
    let text = raw.replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
    while (text) {
      let cut = text.length <= size ? text.length : text.lastIndexOf(" ", size);
      if (cut <= 0) cut = size;
      out.push({ page: i + 1, position: out.length, content: text.slice(0, cut) });
      text = text.slice(cut).trim();
    }
  });
  return out;
}
