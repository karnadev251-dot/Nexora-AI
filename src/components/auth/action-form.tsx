"use client";
import { useActionState, type InputHTMLAttributes } from "react";
import type { Result } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

type Props = {
  action: (state: Result, form: FormData) => Promise<Result>;
  fields: (InputHTMLAttributes<HTMLInputElement> & { label: string; name: string })[];
  submit: string;
  danger?: boolean;
};

export function ActionForm({ action, fields, submit, danger }: Props) {
  const [state, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="space-y-3">
      {fields.map((f) => <Field key={f.name} required {...f} />)}
      {state.error && <p role="alert" className="text-[var(--nx-danger)]">{state.error}</p>}
      {state.message && <p role="status" className="text-[var(--nx-forest)]">{state.message}</p>}
      <Button type="submit" variant={danger ? "danger" : "primary"} loading={pending} className="w-full">{submit}</Button>
    </form>
  );
}
