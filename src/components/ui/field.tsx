import { useId, type InputHTMLAttributes } from "react";

export function Field({ label, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
        className="min-h-11 w-full rounded-[var(--nx-radius-sm)] border border-[var(--nx-sage)] bg-white px-3" {...rest} />
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-[var(--nx-danger)]">{error}</p>}
    </div>
  );
}
