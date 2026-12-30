import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { State } from "@/components/ui/state";

const marks = ["lettermark", "neural-symbol", "logo-full", "logo-compact", "mono-dark", "mono-light", "mascot"];
const colors = ["forest", "emerald", "gold", "ivory", "mint", "sage", "charcoal", "danger"];

export default function BrandPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 p-4">
      <h1 className="text-3xl font-bold text-[var(--nx-forest)]">NEXORA AI design system</h1>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {marks.map((m) => (
          <figure key={m} className="nx-card p-4 text-center">
            <div className={`rounded-lg p-3 ${m === "mono-light" ? "nx-sidebar" : ""}`}>
              <Image src={`/brand/${m}.svg`} alt={m} width={160} height={64} className="mx-auto h-16 w-full object-contain" />
            </div>
            <figcaption className="mt-2 text-sm">{m}</figcaption>
          </figure>
        ))}
      </section>

      <section className="grid grid-cols-4 gap-2">
        {colors.map((c) => (
          <div key={c} className="text-center text-sm">
            <div className="h-14 rounded-lg border border-[var(--nx-border)]" style={{ background: `var(--nx-${c})` }} />
            {c}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <Button>Start learning</Button>
          <Button variant="secondary">View topics</Button>
          <Button variant="danger">Delete</Button>
          <Button loading>Save</Button>
        </div>
        <Field label="Email" type="email" placeholder="you@example.com" />
        <State kind="empty" title="No topics yet" hint="Pick a subject to begin." />
        <State kind="loading" title="Loading your lessons" />
        <State kind="error" title="Could not load" hint="Check your connection and reload." />
        <State kind="success" title="Saved" />
      </section>
    </main>
  );
}
