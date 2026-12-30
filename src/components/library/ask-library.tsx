"use client";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type Out = { text?: string; note?: string; error?: string; sources?: { n: number; id: string; label: string }[] };

export function AskLibrary() {
  const [question, setQuestion] = useState("");
  const [out, setOut] = useState<Out>({});
  const [busy, setBusy] = useState(false);

  async function ask() {
    setBusy(true); setOut({});
    try {
      const res = await fetch("/api/knowledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      setOut(await res.json());
    } catch {
      setOut({ error: "Could not reach the server." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nx-card space-y-2 p-4">
      <h2 className="font-semibold">Ask my whole library</h2>
      <input aria-label="Question for your library" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] px-3" />
      <Button loading={busy} disabled={question.trim().length < 2} onClick={ask}>Ask</Button>
      {out.error && <p role="alert" className="text-[var(--nx-danger)]">{out.error}</p>}
      {out.note && <p className="text-sm">{out.note}</p>}
      {out.text && <p role="status" className="whitespace-pre-wrap break-words">{out.text}</p>}
      {out.sources?.map((s) => <Link key={s.n} href={`/library/${s.id}`} className="block text-sm underline">[{s.n}] {s.label}</Link>)}
    </section>
  );
}
