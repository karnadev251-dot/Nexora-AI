"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LANGUAGES, MODES } from "@/lib/ai/prompt";

type Message = { role: string; content: string };
const box = "min-h-11 rounded-[var(--nx-radius-sm)] border border-[var(--nx-sage)] bg-white px-3";

export function TutorChat({ initial, conversationId, draft = "", level = "Beginner", tongue = "English" }: { initial: Message[]; conversationId: string | null; draft?: string; level?: string; tongue?: string }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState(draft);
  const [mode, setMode] = useState<string>(level);
  const [language, setLanguage] = useState<string>(tongue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(question: string) {
    if (busy || question.trim().length < 2) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/tutor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, mode, language, conversationId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages((m) => [...m, { role: "user", content: question }, { role: "assistant", content: data.reply }]);
      setText("");
      if (data.conversationId && data.conversationId !== conversationId) router.replace(`/tutor?c=${data.conversationId}`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select aria-label="Level" value={mode} onChange={(e) => setMode(e.target.value)} className={box}>{MODES.map((m) => <option key={m}>{m}</option>)}</select>
        <select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} className={box}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
      </div>
      <div className="space-y-3" aria-live="polite">
        {messages.length === 0 && <p>Ask any study question.</p>}
        {messages.map((m, i) => (
          <div key={i} className={`whitespace-pre-wrap break-words p-3 ${m.role === "user" ? "nx-sidebar ml-8 rounded-[var(--nx-radius-md)]" : "nx-card mr-4"}`}>{m.content}</div>
        ))}
        {busy && <p role="status">Thinking…</p>}
      </div>
      {messages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {["Explain that more simply", "Give another example", "Give me 3 practice questions"].map((q) => <Button key={q} variant="secondary" disabled={busy} onClick={() => send(q)}>{q}</Button>)}
        </div>
      )}
      {error && <p role="alert" className="text-[var(--nx-danger)]">{error}</p>}
      <textarea aria-label="Your question" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={3} className={`${box} w-full py-2`} />
      <Button className="w-full" loading={busy} onClick={() => send(text)}>Ask</Button>
      <p className="text-sm">AI can be wrong. Check important facts with your book or teacher.</p>
    </div>
  );
}
