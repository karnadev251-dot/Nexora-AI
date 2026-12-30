import NextLink from "next/link";
import { redirect } from "next/navigation";
import { State } from "@/components/ui/state";
import { UniverseMap } from "@/components/universe/map";
import { createClient } from "@/lib/supabase/server";

export default async function UniversePage() {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const [t, r, s, pro] = await Promise.all([
    db.from("topics").select("id, name, subjects(name)").order("name"),
    db.from("topic_relationships").select("prerequisite_id, topic_id"),
    db.from("learning_sessions").select("topic_id, confidence, minutes").order("created_at", { ascending: false }).limit(1000),
    db.from("learning_progress").select("topic_id"),
  ]);
  if (t.error || r.error || s.error || pro.error) return <main className="p-4"><State kind="error" title="Could not load the map" hint="Check that migrations 0004 and 0007 have run." /></main>;

  const latest = new Map<string, number>();
  const completed = new Set(pro.data.map((x) => x.topic_id as string));
  const minutes = new Map<string, number>();
  for (const x of s.data) minutes.set(x.topic_id, (minutes.get(x.topic_id) ?? 0) + x.minutes);
  for (const x of s.data) if (!latest.has(x.topic_id)) latest.set(x.topic_id, x.confidence);
  const topics = (t.data as unknown as { id: string; name: string; subjects: { name: string } }[])
    .map((x) => ({ id: x.id, name: x.name, subject: x.subjects.name, confidence: latest.get(x.id) ?? null, completed: completed.has(x.id), minutes: minutes.get(x.id) ?? 0 }));

  return (
    <main className="mx-auto max-w-4xl space-y-3 p-4">
      <NextLink className="underline" href="/dashboard">Dashboard</NextLink>
      <h1 className="text-2xl font-bold">Knowledge Universe</h1>
      <p className="text-sm">Green: confident. Gold: needs work. White: not studied.</p>
      <UniverseMap topics={topics} links={r.data.map((x) => ({ from: x.prerequisite_id as string, to: x.topic_id as string }))} />
    </main>
  );
}
