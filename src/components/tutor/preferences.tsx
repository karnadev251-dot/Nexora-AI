"use client";
import { useActionState } from "react";
import { savePreferences } from "@/app/tutor/actions";
import { Button } from "@/components/ui/button";
import { EXAMS } from "@/lib/ai/learner";
import { LANGUAGES, MODES } from "@/lib/ai/prompt";

export type Prefs = { mode: string; language: string; exam: string; personalise: boolean };

export function Preferences({ prefs }: { prefs: Prefs }) {
  const [state, run, pending] = useActionState(savePreferences, {});
  const select = (name: "mode" | "language" | "exam", label: string, options: readonly string[]) => (
    <label className="block">{label}
      <select name={name} defaultValue={prefs[name]} className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3">{options.map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  );
  return (
    <details className="nx-card p-3">
      <summary>My tutor settings</summary>
      <form action={run} className="mt-2 space-y-2">
        {select("mode", "Level", MODES)}
        {select("language", "Language", LANGUAGES)}
        {select("exam", "Preparing for", EXAMS)}
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="personalise" defaultChecked={prefs.personalise} />Use my weak and strong topics</label>
        <p className="text-sm">If ticked, topic names and your ratings are sent to the AI provider. Your name and email are not added.</p>
        <Button type="submit" loading={pending}>Save</Button>
        <p role="status">{state.error ?? state.message}</p>
      </form>
    </details>
  );
}
