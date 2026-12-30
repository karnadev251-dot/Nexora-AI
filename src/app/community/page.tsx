import Link from "next/link";
import { redirect } from "next/navigation";
import { act } from "@/app/community/actions";
import { SUPPORT } from "@/lib/ai/prompt";
import { createClient } from "@/lib/supabase/server";

const box = "min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3 py-2";
const notes: Record<string, string> = { support: SUPPORT, blocked: "That message was not posted. Keep it respectful.", nocheck: "Posting is unavailable because the safety check is off.", code: "That join code did not work.", failed: "That did not work." };
function Act({ kind, label, data }: { kind: string; label: string; data: Record<string, string> }) {
  return <form action={act}><input type="hidden" name="do" value={kind} />{Object.entries(data).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button className="min-h-11 underline">{label}</button></form>;
}

export default async function Community({ searchParams }: { searchParams: Promise<{ g?: string; m?: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { g, m } = await searchParams;
  const groups = (await db.from("study_groups").select("id, name").order("name")).data ?? [];
  const group = groups.find((x) => x.id === g);
  const posts = group ? (await db.from("discussions").select("id, author_name, body, hidden").eq("group_id", group.id).order("created_at", { ascending: false }).limit(50)).data ?? [] : [];
  const code = group ? ((await db.rpc("group_code", { g: group.id })).data as string | null) : null;
  const progress = code && group ? ((await db.rpc("group_progress", { g: group.id })).data as { name: string; sessions: number; minutes: number; confidence: number | null }[] | null) : null;

  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Classes</h1>
      {m && notes[m] && <p role="alert" className="nx-card p-3">{notes[m]}</p>}
      <nav className="flex flex-wrap gap-3">{groups.map((x) => <Link key={x.id} className="underline" href={`/community?g=${x.id}`}>{x.name}</Link>)}</nav>
      <form action={act} className="nx-card space-y-2 p-3">
        <input type="hidden" name="do" value="join" />
        <input name="code" aria-label="Join code" placeholder="Join code from your teacher" required className={box} />
        <p className="text-sm">Joining lets that class teacher see your name, study sessions, minutes and average confidence for the last 30 days. Classmates see your first name.</p>
        <button className="nx-button-primary">Join class</button>
      </form>
      {group && (
        <>
          <h2 className="text-xl font-semibold">{group.name}</h2>
          {code ? <p className="break-all">Join code: {code}</p> : <Act kind="leave" label="Leave class" data={{ group: group.id }} />}
          {progress && <details className="nx-card p-3"><summary>Student progress (30 days)</summary>{progress.map((p, i) => <p key={i}>{p.name}: {p.sessions} sessions, {p.minutes} min, confidence {p.confidence ?? "none"}</p>)}</details>}
          <form action={act} className="space-y-2">
            <input type="hidden" name="do" value="post" /><input type="hidden" name="group" value={group.id} />
            <textarea name="body" aria-label="Message" required maxLength={2000} placeholder="Ask or share something about your studies" className={box} />
            <button className="nx-button-primary">Post</button>
          </form>
          {posts.map((p) => (
            <article key={p.id} className="nx-card p-3">
              <p className="font-semibold">{p.author_name}{p.hidden && " (hidden)"}</p>
              <p className="whitespace-pre-wrap break-words">{p.body}</p>
              <div className="flex gap-4">
                <Act kind="report" label="Report" data={{ id: p.id, group: group.id }} />
                {code && <Act kind="hide" label={p.hidden ? "Restore" : "Hide"} data={{ id: p.id, group: group.id, hidden: String(!p.hidden) }} />}
              </div>
            </article>
          ))}
        </>
      )}
    </main>
  );
}
