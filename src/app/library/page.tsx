import Link from "next/link";
import { redirect } from "next/navigation";
import { AskLibrary } from "@/components/library/ask-library";
import { Retry, Upload } from "@/components/library/upload";
import { State } from "@/components/ui/state";
import { createClient } from "@/lib/supabase/server";

export default async function Library({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!db || !user) redirect("/login");
  const q = (await searchParams).q?.trim().slice(0, 100) ?? "";
  const docs = await db.from("uploaded_documents").select("id, title, folder, status").order("folder").order("created_at", { ascending: false });
  if (docs.error) return <main className="p-4"><State kind="error" title="Could not load your library" hint="Check that migration 0005 has run." /></main>;
  const hits = q.length >= 2
    ? (await db.from("document_chunks").select("id, page, content, uploaded_documents(id, title)").ilike("content", `%${q.replace(/[\\%_]/g, "\\$&")}%`).limit(20)).data ?? []
    : [];
  const snippet = (t: string) => { const i = Math.max(0, t.toLowerCase().indexOf(q.toLowerCase()) - 60); return t.slice(i, i + 160); };

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Study library</h1>
      <Upload userId={user.id} />
      <AskLibrary />
      <form className="flex gap-2">
        <input name="q" defaultValue={q} aria-label="Search inside documents" placeholder="Search inside documents" className="min-h-11 flex-1 rounded-lg border border-[var(--nx-sage)] px-3" />
        <button className="nx-button-primary">Search</button>
      </form>
      {q.length >= 2 && (
        <section className="nx-card p-4">
          <h2 className="font-semibold">Results</h2>
          {hits.length === 0 && <p>No matches.</p>}
          {(hits as unknown as { id: string; page: number; content: string; uploaded_documents: { id: string; title: string } }[]).map((h) => (
            <p key={h.id} className="mt-2"><Link className="underline" href={`/library/${h.uploaded_documents.id}`}>{h.uploaded_documents.title}, page {h.page}</Link><br />…{snippet(h.content)}…</p>
          ))}
        </section>
      )}
      {docs.data.length === 0 && <State kind="empty" title="No documents yet" hint="Upload your first PDF." />}
      {docs.data.map((d) => (
        <div key={d.id} className="nx-card p-4">
          <p className="text-sm">{d.folder}</p>
          <Link className="font-semibold underline" href={`/library/${d.id}`}>{d.title}</Link>
          {d.status === "uploaded" && <div className="mt-2"><Retry id={d.id} /></div>}
          {d.status === "no_text" && <p className="text-sm">No text found. It may be a scanned PDF.</p>}
        </div>
      ))}
    </main>
  );
}
