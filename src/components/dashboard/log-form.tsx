"use client";
import { useActionState } from "react";
import { logSession } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";

const box = "min-h-11 w-full rounded-[var(--nx-radius-sm)] border border-[var(--nx-sage)] bg-white px-3";

export function LogForm({ topics }: { topics: { id: string; label: string }[] }) {
  const [state, run, pending] = useActionState(logSession, {});
  return (
    <form action={run} className="space-y-2">
      <label className="block">Topic<select name="topic_id" required className={box}>{topics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      <label className="block">Minutes<input name="minutes" type="number" min={1} max={600} required className={box} /></label>
      <label className="block">Confidence (1 low, 5 high)<select name="confidence" defaultValue="3" className={box}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
      {state.error && <p role="alert" className="text-[var(--nx-danger)]">{state.error}</p>}
      {state.message && <p role="status">{state.message}</p>}
      <Button type="submit" loading={pending} className="w-full">Save session</Button>
    </form>
  );
}
