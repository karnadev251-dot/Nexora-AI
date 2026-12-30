import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { deleteNote } from "@/app/notes/actions";
import { DeleteForm } from "@/components/library/delete-form";
import { NoteEditor } from "@/components/notes/editor";
import { createClient } from "@/lib/supabase/server";

export default async function Note({ params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { id } = await params;
  const note = (await db.from("study_notes").select("title, content, document_id").eq("id", id).maybeSingle()).data;
  if (!note) notFound();
  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <Link className="underline" href="/notes">My notes</Link>
      {note.document_id && <p><Link className="underline" href={`/library/${note.document_id}`}>Source document</Link></p>}
      <NoteEditor key={id} id={id} title={note.title} content={note.content} />
      <DeleteForm action={deleteNote} id={id} label="Delete note" />
    </main>
  );
}
