"use client";
import { useState } from "react";
import { NoteEditor } from "@/components/notes/editor";
import { Button } from "@/components/ui/button";

type Question = { q: string; options: string[]; answer: number; page: number };
type Out = { support?: boolean; text?: string; note?: string; pages?: number[]; questions?: Question[] };

export function DocAI({ id }: { id: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [question, setQuestion] = useState("");
  const [out, setOut] = useState<Out>({});
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(kind: string) {
    setBusy(true); setError(""); setOut({}); setPicked({});
    try {
      const res = await fetch(`/api/documents/${id}/ai`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, question: kind === "ask" ? question : "", from: from || undefined, to: to || undefined }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOut(data);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nx-card space-y-3 p-4">
      <h2 className="font-semibold">Study with AI</h2>
      <div className="flex gap-2">
        <input type="number" min={1} max={200} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From page" placeholder="From page" className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] px-3" />
        <input type="number" min={1} max={200} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To page" placeholder="To page" className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] px-3" />
      </div>
      <p className="text-sm">Page range applies to summary, notes and quiz.</p>
      <div className="flex flex-wrap gap-2">
        {[["summary", "Summary"], ["notes", "Revision notes"], ["quiz", "Quiz me"]].map(([k, label]) => <Button key={k} variant="secondary" disabled={busy} onClick={() => run(k!)}>{label}</Button>)}
      </div>
      <input aria-label="Question about this document" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} placeholder="Ask about this document" className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] px-3" />
      <Button loading={busy} disabled={question.trim().length < 2} onClick={() => run("ask")}>Ask</Button>
      {error && <p role="alert" className="text-[var(--nx-danger)]">{error}</p>}
      {out.note && <p className="text-sm">{out.note}</p>}
      {out.support && <p role="status">{out.text}</p>}
      {out.text && !out.support && <NoteEditor key={out.text} documentId={id} title="AI notes" content={out.text.slice(0, 20000)} submit="Save to My notes" />}
      {out.pages && out.pages.length > 0 && <p className="text-sm">Searched pages: {out.pages.join(", ")}</p>}
      {out.questions?.map((q, i) => (
        <fieldset key={i} className="space-y-1">
          <legend className="font-medium">{i + 1}. {q.q}</legend>
          {q.options.map((o, n) => (
            <button key={n} type="button" disabled={picked[i] !== undefined} onClick={() => setPicked({ ...picked, [i]: n })}
              className={`block min-h-11 w-full rounded-lg border px-3 text-left ${picked[i] === n ? "border-[var(--nx-forest)] bg-[var(--nx-mint)]" : "border-[var(--nx-sage)]"}`}>{o}</button>
          ))}
          {picked[i] !== undefined && <p role="status">{picked[i] === q.answer ? "Correct." : `Not quite. Answer: ${q.options[q.answer]}`} (page {q.page})</p>}
        </fieldset>
      ))}
      <p className="text-sm">AI generated. Check it against your PDF.</p>
    </section>
  );
}
