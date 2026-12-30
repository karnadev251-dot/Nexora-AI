import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { act } from "@/app/community/actions";
import { createClient } from "@/lib/supabase/server";

const box = "min-h-11 w-full rounded-lg border border-[var(--nx-sage)] bg-white px-3";
function Panel({ title, kind, children }: { title: string; kind: string; children: React.ReactNode }) {
  return <details className="nx-card p-3"><summary>{title}</summary><form action={act} className="mt-2 space-y-2"><input type="hidden" name="do" value={kind} /><input type="hidden" name="back" value="/staff" />{children}<button className="nx-button-primary">Save</button></form></details>;
}
const Text = ({ name, label, required = true }: { name: string; label: string; required?: boolean }) => <input name={name} aria-label={label} placeholder={label} required={required} className={box} />;

export default async function Staff({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!db || !user) redirect("/login");
  const role = (await db.from("profiles").select("role").eq("id", user.id).maybeSingle()).data?.role;
  if (role !== "teacher" && role !== "admin") notFound();
  const subjects = (await db.from("subjects").select("id, name").order("name")).data ?? [];
  const topics = (await db.from("topics").select("id, name").order("name")).data ?? [];
  const stats = role === "admin" ? ((await db.rpc("platform_stats")).data as Record<string, number> | null) : null;
  const users = role === "admin" ? (((await db.rpc("admin_users")).data ?? []) as { id: string; name: string | null; role: string }[]) : [];
  const select = (name: string, options: { id: string; name: string }[]) => <select name={name} aria-label={name} className={box}>{options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>;

  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">{role === "admin" ? "Admin" : "Teacher"} tools</h1>
      {(await searchParams).m && <p role="alert">That did not work. Check the fields and for duplicates.</p>}
      {stats && <p className="nx-card p-3">{Object.entries(stats).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
      <p><Link className="underline" href="/community">Classes, progress and moderation</Link></p>
      <Panel title="Create a class" kind="group"><Text name="name" label="Class name" /></Panel>
      {role === "admin" && <Panel title="Add a subject" kind="subject"><Text name="name" label="Subject name" /></Panel>}
      <Panel title="Add a topic" kind="topic">{select("subject", subjects)}<Text name="name" label="Topic name" /></Panel>
      <Panel title="Add a question" kind="question">
        {select("topic", topics)}<Text name="prompt" label="Question" />
        {["a", "b", "c", "d"].map((n) => <Text key={n} name={n} label={`Option ${n.toUpperCase()}`} />)}
        {select("answer", ["A", "B", "C", "D"].map((x, i) => ({ id: String(i), name: `Correct: ${x}` })))}
        <Text name="explanation" label="Explanation" /><Text name="source" label="Past-paper source (leave blank if not a PYQ)" required={false} />
      </Panel>
      {users.length > 0 && <section className="nx-card p-3"><h2 className="font-semibold">Users and roles</h2>{users.map((u) => (
        <form key={u.id} action={act} className="flex items-center gap-2 py-1">
          <input type="hidden" name="do" value="role" /><input type="hidden" name="back" value="/staff" /><input type="hidden" name="id" value={u.id} />
          <span className="flex-1">{u.name ?? "Unnamed"}</span>
          <select name="role" defaultValue={u.role} aria-label="Role" className="min-h-11">{["student", "teacher", "admin"].map((r) => <option key={r}>{r}</option>)}</select>
          <button className="underline" disabled={u.id === user.id}>Set</button>
        </form>
      ))}</section>}
    </main>
  );
}
