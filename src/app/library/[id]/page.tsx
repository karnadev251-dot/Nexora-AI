import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deleteDocument } from "@/app/library/actions";
import { DocAI } from "@/components/library/doc-ai";
import { DeleteForm } from "@/components/library/delete-form";
import { createClient } from "@/lib/supabase/server";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { id } = await params;
  const doc = (await db.from("uploaded_documents").select("title, path, status").eq("id", id).maybeSingle()).data;
  if (!doc) notFound();
  const url = (await db.storage.from("documents").createSignedUrl(doc.path, 300)).data?.signedUrl;
  const chunks = (await db.from("document_chunks").select("id, page, content").eq("document_id", id).order("position").limit(500)).data ?? [];
  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <Link className="underline" href="/library">Library</Link>
      <h1 className="break-words text-2xl font-bold">{doc.title}</h1>
      {url && <a className="nx-button-primary" href={url} target="_blank" rel="noreferrer">Open PDF</a>}
      {doc.status === "ready" && <DocAI id={id} />}
      <p className="text-sm">Extracted text may contain errors and has not been verified.</p>
      {chunks.map((c) => <section key={c.id} className="nx-card p-3"><h2 className="text-sm font-semibold">Page {c.page}</h2><p className="break-words">{c.content}</p></section>)}
      <DeleteForm action={deleteDocument} id={id} />
    </main>
  );
}
