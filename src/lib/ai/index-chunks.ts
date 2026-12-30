import { embed } from "@/lib/ai/provider";
import type { createClient } from "@/lib/supabase/server";

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/** Embeds up to 500 unindexed chunks and returns how many are still waiting. */
export async function indexChunks(db: Db, documentId?: string) {
  let query = db.from("document_chunks").select("id, content", { count: "exact" }).is("embedding", null).limit(500);
  if (documentId) query = query.eq("document_id", documentId);
  const { data, count, error } = await query;
  if (error) throw new Error("index read failed");
  for (let i = 0; i < data.length; i += 50) {
    const batch = data.slice(i, i + 50);
    const vectors = await embed(batch.map((c) => c.content as string));
    const saved = await Promise.all(batch.map((c, n) => db.from("document_chunks").update({ embedding: JSON.stringify(vectors[n]) }).eq("id", c.id)));
    if (saved.some((r) => r.error)) throw new Error("index write failed");
  }
  return Math.max(0, (count ?? 0) - data.length);
}
