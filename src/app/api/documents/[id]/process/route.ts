import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { chunkPages } from "@/lib/chunk";
import { createClient } from "@/lib/supabase/server";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) return fail("Please log in.", 401);
  const { id } = await params;
  const doc = (await db.from("uploaded_documents").select("path, status").eq("id", id).maybeSingle()).data;
  if (!doc) return fail("Document not found.", 404);
  if (doc.status !== "uploaded") return NextResponse.json({ ok: true });
  const file = await db.storage.from("documents").download(doc.path);
  if (file.error) return fail("Could not read the file.", 500);
  const bytes = new Uint8Array(await file.data.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return fail("This is not a valid PDF.", 400);
  try {
    const pdf = await getDocumentProxy(bytes);
    if (pdf.numPages > 200) return fail("Use a PDF of 200 pages or fewer.", 400);
    const { text } = await extractText(pdf, { mergePages: false });
    const chunks = chunkPages(text).map((c) => ({ ...c, document_id: id }));
    await db.from("document_chunks").delete().eq("document_id", id);
    if (chunks.length && (await db.from("document_chunks").insert(chunks)).error) return fail("Could not save the text.", 500);
    await db.from("uploaded_documents").update({ status: chunks.length ? "ready" : "no_text" }).eq("id", id);
    return NextResponse.json({ ok: true });
  } catch {
    return fail("Could not extract text. The PDF may be damaged or password protected.", 422);
  }
}
