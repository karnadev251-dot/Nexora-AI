"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { browserClient } from "@/lib/supabase/browser";

async function extract(id: string) {
  const res = await fetch(`/api/documents/${id}/process`, { method: "POST" });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Extraction failed.");
}

export function Upload({ userId }: { userId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file") as File;
    if (file.type !== "application/pdf" || file.size > 10_485_760) return setStatus("Choose a PDF of 10 MB or less.");
    setBusy(true); setStatus("Uploading…");
    const db = browserClient();
    const path = `${userId}/${crypto.randomUUID()}.pdf`;
    try {
      if ((await db.storage.from("documents").upload(path, file)).error) throw new Error("Upload failed.");
      const row = await db.from("uploaded_documents")
        .insert({ path, title: file.name.slice(0, 150), folder: String(data.get("folder")).trim() || "General" }).select("id").single();
      if (row.error) {
        await db.storage.from("documents").remove([path]);
        throw new Error("Could not save. You may have reached 20 documents.");
      }
      form.reset();
      setStatus("Extracting text…");
      await extract(row.data.id);
      setStatus("Done.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false); router.refresh();
    }
  }

  return (
    <form onSubmit={submit} className="nx-card space-y-2 p-4">
      <label className="block">PDF (up to 10 MB)<input name="file" type="file" accept="application/pdf" required className="block min-h-11 w-full" /></label>
      <label className="block">Folder<input name="folder" maxLength={40} placeholder="General" className="min-h-11 w-full rounded-lg border border-[var(--nx-sage)] px-3" /></label>
      <Button type="submit" loading={busy}>Upload</Button>
      <p role="status">{status}</p>
    </form>
  );
}

export function Retry({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <Button variant="secondary" onClick={() => extract(id).then(() => router.refresh()).catch((e: Error) => setError(e.message))}>Extract text</Button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
