"use client";
import { useActionState, useState } from "react";
import { addCard, review } from "@/app/revise/actions";
import { Button } from "@/components/ui/button";

const box = "min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3 py-2";

export function Practice({ cards }: { cards: { id: string; front: string; back: string }[] }) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const card = cards[0];
  if (!card) return <p className="nx-card p-4">No cards due right now.</p>;

  async function answer(remembered: boolean) {
    setBusy(true); setError("");
    try {
      if (await review(card!.id, remembered)) setShown(false);
      else setError("Could not save. Reload and try again.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="nx-card space-y-3 p-5 text-center">
      <p className="whitespace-pre-wrap text-lg font-semibold">{card.front}</p>
      {shown ? (
        <>
          <p className="whitespace-pre-wrap rounded-lg bg-[var(--nx-mint)] p-3">{card.back}</p>
          <div className="flex justify-center gap-3">
            <Button variant="secondary" disabled={busy} onClick={() => answer(false)}>I forgot</Button>
            <Button disabled={busy} onClick={() => answer(true)}>I remembered</Button>
          </div>
        </>
      ) : <Button onClick={() => setShown(true)}>Show answer</Button>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function AddCard({ topics }: { topics: { id: string; name: string }[] }) {
  const [state, run, pending] = useActionState(addCard, {});
  return (
    <form action={run} className="mt-2 space-y-2">
      <textarea name="front" aria-label="Question" placeholder="Question" required maxLength={500} className={box} />
      <textarea name="back" aria-label="Answer" placeholder="Answer" required maxLength={1000} className={box} />
      <select name="topic_id" aria-label="Topic" className={box}><option value="">No topic</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <Button type="submit" loading={pending}>Add card</Button>
      <p role="status">{state.error ?? state.message}</p>
    </form>
  );
}
