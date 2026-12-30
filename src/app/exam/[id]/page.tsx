import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { submitTest } from "@/app/exam/actions";
import { Timer } from "@/components/exam/timer";
import { topicAccuracy, type Result } from "@/lib/exam";
import { createClient } from "@/lib/supabase/server";

export default async function Attempt({ params }: { params: Promise<{ id: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { id } = await params;
  const a = (await db.from("quiz_attempts").select("question_ids, expires_at, score, late, results").eq("id", id).maybeSingle()).data;
  if (!a) notFound();

  if (a.results) {
    const results = a.results as Result[];
    return (
      <main className="mx-auto max-w-2xl space-y-3 p-4">
        <Link className="underline" href="/exam">Exam Arena</Link>
        <h1 className="text-2xl font-bold">Score: {a.score}/{results.length}</h1>
        {a.late && <p>Submitted after the time limit.</p>}
        <section className="nx-card p-4">{topicAccuracy(results).map((t) => <p key={t.topic}>{t.topic}: {t.percent}%{t.percent < 50 ? " (needs work)" : ""}</p>)}</section>
        {results.map((r, i) => (
          <section key={i} className="nx-card p-4">
            <p className="font-semibold">{i + 1}. {r.prompt}</p>
            <p>Your answer: {r.chosen === null ? "not answered" : r.options[r.chosen]}</p>
            <p>Correct: {r.options[r.answer]}</p>
            <p className="text-sm">{r.explanation}</p>
          </section>
        ))}
      </main>
    );
  }

  const found = (await db.from("questions").select("id, prompt, options, is_pyq, source").in("id", a.question_ids)).data ?? [];
  return (
    <form action={submitTest} className="mx-auto max-w-2xl space-y-3 p-4">
      <input type="hidden" name="attempt" value={id} />
      <Timer endsAt={a.expires_at} />
      {found.map((q, i) => (
        <fieldset key={q.id} className="nx-card p-4">
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="font-semibold">{i + 1}. {q.prompt}</p>
          <p className="text-sm">{q.is_pyq ? `Past paper: ${q.source}` : "Practice question"}</p>
          {(q.options as string[]).map((o, n) => <label key={n} className="flex min-h-11 items-center gap-2"><input type="radio" name={`q_${q.id}`} value={n} />{o}</label>)}
        </fieldset>
      ))}
      <button className="nx-button-primary w-full">Submit test</button>
    </form>
  );
}
