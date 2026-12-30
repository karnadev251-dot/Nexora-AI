import Link from "next/link";
import { redirect } from "next/navigation";
import { toggleDone } from "@/app/path/actions";
import { State } from "@/components/ui/state";
import { milestone, nextSteps } from "@/lib/path";
import { summarise, type Session } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

type Topic = { id: string; name: string; subject_id: string };
type Row = { topic_id: string; minutes: number; confidence: number; created_at: string };

function Toggle({ id, done }: { id: string; done: boolean }) {
  return (
    <form action={toggleDone}>
      <input type="hidden" name="topic" value={id} />
      <input type="hidden" name="done" value={done ? "no" : "yes"} />
      <button className="min-h-11 underline">{done ? "Undo" : "Mark complete"}</button>
    </form>
  );
}

export default async function PathPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const [sub, top, rel, ses, pro] = await Promise.all([
    db.from("subjects").select("id, name").order("name"),
    db.from("topics").select("id, name, subject_id").order("name"),
    db.from("topic_relationships").select("prerequisite_id, topic_id"),
    db.from("learning_sessions").select("topic_id, minutes, confidence, created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("learning_progress").select("topic_id"),
  ]);
  if (sub.error || top.error || rel.error || ses.error || pro.error) return <main className="p-4"><State kind="error" title="Could not load your path" hint="Check that migration 0007 has run." /></main>;

  const wanted = (await searchParams).subject;
  const subject = sub.data.find((s) => s.id === wanted) ?? sub.data[0];
  if (!subject) return <main className="p-4"><State kind="empty" title="No subjects yet" /></main>;

  const sessions: Session[] = (ses.data as Row[]).map((r) => ({ topicId: r.topic_id, topic: "", subject: "", minutes: r.minutes, confidence: r.confidence, at: r.created_at }));
  const due = new Set(summarise(sessions).due.map((s) => s.topicId));
  const completed = new Set(pro.data.map((p) => p.topic_id as string));
  const topics = (top.data as Topic[]).filter((t) => t.subject_id === subject.id).map((t) => ({
    id: t.id, name: t.name, completed: completed.has(t.id), due: due.has(t.id),
    confidence: sessions.find((s) => s.topicId === t.id)?.confidence ?? null,
  }));
  const steps = nextSteps(topics, rel.data.map((r) => ({ from: r.prerequisite_id as string, to: r.topic_id as string })));
  const done = topics.filter((t) => t.completed);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Learning path</h1>
      <nav aria-label="Subjects" className="flex flex-wrap gap-2">
        {sub.data.map((s) => <Link key={s.id} href={`/path?subject=${s.id}`} aria-current={s.id === subject.id ? "page" : undefined}
          className={`rounded-lg border border-[var(--nx-sage)] px-4 py-2 ${s.id === subject.id ? "nx-sidebar" : ""}`}>{s.name}</Link>)}
      </nav>
      <section className="nx-card p-4">
        <p>{done.length} of {topics.length} topics complete. Milestone reached: {milestone(done.length, topics.length)}%.</p>
        <progress value={done.length} max={topics.length || 1} className="w-full accent-[var(--nx-emerald)]" aria-label="Subject completion" />
      </section>
      <h2 className="font-semibold">Next steps</h2>
      {steps.length === 0 && <State kind="success" title="All caught up" />}
      {steps.map((t) => (
        <div key={t.id} className={`nx-card p-4 ${t.locked ? "opacity-70" : ""}`}>
          <p className="font-semibold">{t.name}</p>
          <p className="text-sm">{t.reason}</p>
          {!t.locked && <Toggle id={t.id} done={t.completed} />}
        </div>
      ))}
      {done.length > 0 && <><h2 className="font-semibold">Completed</h2>{done.map((t) => <div key={t.id} className="flex justify-between gap-3"><span>{t.name}</span><Toggle id={t.id} done /></div>)}</>}
    </main>
  );
}
