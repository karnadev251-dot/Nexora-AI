"use client";
import { useActionState, useState } from "react";
import { saveNote } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";

const box = "w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3 py-2";
type Props = { id?: string; documentId?: string; title?: string; content?: string; submit?: string };

export function NoteEditor({ id, documentId, title = "", content = "", submit = "Save note" }: Props) {
  const [state, run, pending] = useActionState(saveNote, {});
  const [name, setName] = useState(title);
  const [text, setText] = useState(content);

  function download() {
    const url = URL.createObjectURL(new Blob([`${name}\n\n${text}`], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${name.replace(/[^\p{L}\p{M}\p{N}]+/gu, "-") || "note"}.txt` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <form action={run} className="space-y-2">
      {id && <input type="hidden" name="id" value={id} />}
      {documentId && <input type="hidden" name="document_id" value={documentId} />}
      <input name="title" aria-label="Title" placeholder="Title" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={box} />
      <textarea name="content" aria-label="Note" required maxLength={20000} rows={10} value={text} onChange={(e) => setText(e.target.value)} className={box} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={pending}>{submit}</Button>
        <Button variant="secondary" disabled={!text} onClick={download}>Download</Button>
      </div>
      <p role="status">{state.error ?? state.message}</p>
    </form>
  );
}
