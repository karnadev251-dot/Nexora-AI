import Image from "next/image";

const tones = { empty: "bg-white", loading: "bg-[var(--nx-mint)]", error: "bg-white text-[var(--nx-danger)]", success: "bg-[var(--nx-mint)]" };

export function State({ kind, title, hint }: { kind: keyof typeof tones; title: string; hint?: string }) {
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`nx-card p-5 text-center ${tones[kind]}`} style={{ background: kind === "loading" || kind === "success" ? "var(--nx-mint)" : undefined }}>
      {kind === "empty" && <Image src="/brand/mascot.svg" alt="" width={80} height={80} className="mx-auto" />}
      <p className="font-semibold">{title}</p>
      {hint && <p className="text-sm text-[var(--nx-charcoal)]">{hint}</p>}
    </div>
  );
}
