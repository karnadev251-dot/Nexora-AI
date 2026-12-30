import Link from "next/link";
import { redirect } from "next/navigation";
import { NoteEditor } from "@/components/notes/editor";
import { State } from "@/components/ui/state";
import { createClient } from "@/lib/supabase/server";

export default async function Notes() {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { data, error } = await db.from("study_notes").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(100);
  if (error) return <main className="p-4"><State kind="error" title="Could not load notes" hint="Check that migration 0011 has run." /></main>;
  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">My notes</h1>
      <details className="nx-card p-3"><summary>Write a new note</summary><div className="mt-2"><NoteEditor /></div></details>
      {data.length === 0 && <State kind="empty" title="No notes yet" />}
      {data.map((n) => <Link key={n.id} href={`/notes/${n.id}`} className="nx-card block p-4 font-semibold">{n.title}</Link>)}
    </main>
  );
}
