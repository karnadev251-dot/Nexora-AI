"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Connection({ question }: { question: string }) {
  const [language, setLanguage] = useState("English");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);

  async function explain() {
    setBusy(true); setAnswer("");
    try {
      const res = await fetch("/api/tutor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, mode: "Beginner", language, conversationId: null }) });
      const data = await res.json();
      setAnswer(res.ok ? data.reply : data.error);
    } catch {
      setAnswer("Could not reach the tutor.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <select aria-label="Explanation language" value={language} onChange={(e) => setLanguage(e.target.value)} className="min-h-11 rounded-lg border border-[var(--nx-sage)] bg-white px-3">
          {["English", "Hindi", "Hinglish"].map((l) => <option key={l}>{l}</option>)}
        </select>
        <Button variant="secondary" loading={busy} onClick={explain}>Explain how it connects</Button>
      </div>
      {answer && <p role="status" className="whitespace-pre-wrap break-words">{answer}</p>}
    </div>
  );
}
