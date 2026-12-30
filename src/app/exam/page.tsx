import Link from "next/link";
import { redirect } from "next/navigation";
import { startTest } from "@/app/exam/actions";
import { EXAMS } from "@/lib/ai/learner";
import { createClient } from "@/lib/supabase/server";

const box = "min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3";
const errors: Record<string, string> = { none: "No questions match those choices yet.", failed: "Could not start. Check that migration 0010 has run.", invalid: "Check your choices." };

export default async function Exam({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const message = errors[(await searchParams).error ?? ""];
  const [subjects, topics, history] = await Promise.all([
    db.from("subjects").select("id, name").order("name"),
    db.from("topics").select("id, name").order("name"),
    db.from("quiz_attempts").select("id, started_at, score, question_ids").order("started_at", { ascending: false }).limit(10),
  ]);
  const pick = (name: string, label: string, options: { id: string; name: string }[]) => (
    <label className="block">{label}<select name={name} className={box}><option value="">Any</option>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
  );
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Exam Arena</h1>
      {message && <p role="alert" className="text-[var(--nx-danger)]">{message}</p>}
      <form action={startTest} className="nx-card space-y-2 p-4">
        {pick("subject", "Subject", subjects.data ?? [])}
        {pick("topic", "Topic", topics.data ?? [])}
        {pick("difficulty", "Difficulty", ["Easy", "Medium", "Hard"].map((x) => ({ id: x, name: x })))}
        {pick("exam", "Exam", EXAMS.map((x) => ({ id: x, name: x })))}
        <label className="block">Questions (1 minute each)<input name="count" type="number" min={1} max={30} defaultValue={5} className={box} /></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="pyq" />Past-paper questions only</label>
        <button className="nx-button-primary w-full">Start test</button>
      </form>
      <section className="nx-card p-4">
        <h2 className="font-semibold">Recent attempts</h2>
        {!history.data?.length && <p>No attempts yet.</p>}
        {history.data?.map((a) => (
          <Link key={a.id} href={`/exam/${a.id}`} className="block py-2 underline">
            {new Date(a.started_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}: {a.score === null ? "not submitted" : `${a.score}/${a.question_ids.length}`}
          </Link>
        ))}
      </section>
    </main>
  );
}
