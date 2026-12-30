import Link from "next/link";
import { redirect } from "next/navigation";
import { State } from "@/components/ui/state";
import { learningDna, MIN_SESSIONS } from "@/lib/dna";
import type { Session } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

type Row = { minutes: number; confidence: number; created_at: string; topics: { id: string; name: string; subjects: { name: string } } };

export default async function DnaPage() {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { data, error } = await db.from("learning_sessions").select("minutes, confidence, created_at, topics(id, name, subjects(name))").order("created_at", { ascending: false }).limit(1000);
  if (error) return <main className="p-4"><State kind="error" title="Could not load your Learning DNA" hint="Reload to try again." /></main>;

  const sessions: Session[] = (data as unknown as Row[]).map((r) => ({
    topicId: r.topics.id, topic: r.topics.name, subject: r.topics.subjects.name, minutes: r.minutes, confidence: r.confidence, at: r.created_at,
  }));
  const d = learningDna(sessions);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Learning DNA</h1>
      {d.total === 0 ? (
        <State kind="empty" title="No study records yet" hint="Log a session on your dashboard." />
      ) : (
        <>
          <section className="nx-card p-4">
            <h2 className="font-semibold">Last 14 days</h2>
            <p>Studied on {d.activeDays} of 14 days, {d.minutes14} minutes.</p>
          </section>
          <section className="nx-card p-4">
            <h2 className="font-semibold">Recommendations</h2>
            {!d.ready ? <p>Log {MIN_SESSIONS - d.total} more session(s) to get recommendations.</p>
              : d.advice.length === 0 ? <p>Nothing needs attention right now.</p>
              : <ul>{d.advice.map((a) => <li key={a.text} className="mt-2"><strong>{a.text}</strong><br />{a.why}</li>)}</ul>}
          </section>
          <section className="nx-card p-4">
            <h2 className="font-semibold">Strong topics</h2>
            <p>{d.strong.map((t) => t.topic).join(", ") || "None yet (needs 2 sessions and confidence 4 or more)."}</p>
          </section>
          <section className="nx-card overflow-x-auto p-4">
            <table className="w-full text-left">
              <thead><tr><th>Topic</th><th>Confidence</th><th>Sessions</th><th>Minutes</th></tr></thead>
              <tbody>{d.topics.map((t) => <tr key={t.topicId} className="border-t border-[var(--nx-border)]"><td>{t.topic}</td><td>{t.confidence}/5</td><td>{t.sessions}</td><td>{t.minutes}</td></tr>)}</tbody>
            </table>
          </section>
          <p className="text-sm">Based on your self-rated confidence and logged time. Quiz accuracy will be added with Exam Arena.</p>
        </>
      )}
    </main>
  );
}
