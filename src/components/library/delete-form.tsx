"use client";
import { useActionState, useState } from "react";
import type { Result } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export function DeleteForm({ action, id, label = "Delete document" }: { label?: string; action: (s: Result, f: FormData) => Promise<Result>; id: string }) {
  const [state, run, pending] = useActionState(action, {});
  const [sure, setSure] = useState(false);
  if (!sure) return <Button variant="secondary" onClick={() => setSure(true)}>{label}</Button>;
  return (
    <form action={run} className="flex flex-wrap gap-2">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="danger" loading={pending}>Yes, delete permanently</Button>
      <Button variant="secondary" onClick={() => setSure(false)}>Keep</Button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
