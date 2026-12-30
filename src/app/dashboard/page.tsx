import Link from "next/link";
import { redirect } from "next/navigation";
import { LogForm } from "@/components/dashboard/log-form";
import { ConfidenceRadar } from "@/components/dashboard/radar";
import { State } from "@/components/ui/state";
import { summarise, type Session } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";

type Topic = { id: string; name: string; subjects: { name: string } };
type Row = { minutes: number; confidence: number; created_at: string; topics: Topic };

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="nx-card p-4"><h2 className="mb-2 font-semibold text-[var(--nx-forest)]">{title}</h2>{children}</section>;
}
function List({ items, empty }: { items: string[]; empty: string }) {
  return items.length ? <ul className="space-y-1">{items.map((i, n) => <li key={n}>{i}</li>)}</ul> : <p>{empty}</p>;
}

export default async function Dashboard() {
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!db || !user) redirect("/login");
  const [profile, topicsRes, sessionsRes] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    db.from("topics").select("id, name, subjects(name)").order("name"),
    db.from("learning_sessions").select("minutes, confidence, created_at, topics(id, name, subjects(name))").order("created_at", { ascending: false }).limit(1000),
  ]);
  if (topicsRes.error || sessionsRes.error) {
    return <main className="p-4"><State kind="error" title="Could not load your dashboard" hint="Check that both migrations have run, then reload." /></main>;
  }
  const topics = topicsRes.data as unknown as Topic[];
  const sessions: Session[] = (sessionsRes.data as unknown as Row[]).map((r) => ({
    topicId: r.topics.id, topic: r.topics.name, subject: r.topics.subjects.name, minutes: r.minutes, confidence: r.confidence, at: r.created_at,
  }));
  const s = summarise(sessions);
  const studied = new Set(sessions.map((x) => x.topicId));
  const next = topics.filter((t) => !studied.has(t.id)).slice(0, 3);

  return (
    <div className="md:flex">
      <nav aria-label="App" className="nx-sidebar fixed inset-x-0 bottom-0 z-10 flex justify-around gap-4 overflow-x-auto p-3 md:static md:min-h-screen md:w-48 md:flex-col md:justify-start md:gap-4">
        <Link href="/dashboard" aria-current="page" className="font-bold">Dashboard</Link>
        <Link href="/tutor">Tutor</Link>
        <a href="#log">Log study</a>
        <Link href="/dna">DNA</Link>
        <Link href="/universe">Map</Link>
        <Link href="/library">Library</Link>
        <Link href="/path">Path</Link>
        <Link href="/exam">Exam</Link>
        <Link href="/notes">Notes</Link>
        <Link href="/revise">Revise</Link>
        <Link href="/missions">Missions</Link>
        <Link href="/community">Classes</Link>
        <Link href="/account">Account</Link>
      </nav>
      <main className="mx-auto grid w-full max-w-4xl content-start gap-4 p-4 pb-20 md:grid-cols-2">
        <h1 className="text-2xl font-bold md:col-span-2">Welcome, {profile.data?.full_name ?? "student"}</h1>
        <Card title="Today's mission">
          <p>{s.todayMinutes > 0 ? `Done: ${s.todayMinutes} minutes studied today.` : s.due[0] ? `Revise ${s.due[0].topic}.` : "Study one topic and log it."}</p>
        </Card>
        <Card title="Study streak"><p>{s.streak} day(s) · {s.totalMinutes} minutes in total</p></Card>
        <Card title="Learning DNA"><p>{s.studied} of {topics.length} topics studied, {s.weak.length} marked weak. Based only on what you log.</p></Card>
        <Card title="Revision due"><List items={s.due.map((t) => `${t.topic} (${t.subject})`)} empty="Nothing due." /></Card>
        <Card title="Subject confidence (self-rated)">
          {s.subjects.length >= 3 ? <ConfidenceRadar data={s.subjects} /> : <List items={s.subjects.map((x) => `${x.subject}: ${x.confidence}%`)} empty="No data yet." />}
        </Card>
        <Card title="Weak topics"><List items={s.weak.map((t) => `${t.topic}: ${t.confidence}/5`)} empty="None marked weak." /></Card>
        <Card title="Try next"><List items={next.map((t) => `${t.name} (${t.subjects.name})`)} empty="You have logged every topic." /></Card>
        <Card title="Recent activity"><List items={s.recent.map((r) => `${r.topic}: ${r.minutes} min`)} empty="No sessions yet." /></Card>
        <Card title="AI tutor"><Link className="nx-button-primary" href="/tutor">Ask a question</Link></Card>
        <Card title="Exam preparation"><Link className="nx-button-primary" href="/exam">Take a test</Link></Card>
        <div id="log" className="scroll-mt-4 md:col-span-2"><Card title="Log a study session"><LogForm topics={topics.map((t) => ({ id: t.id, label: `${t.subjects.name}: ${t.name}` }))} /></Card></div>
      </main>
    </div>
  );
}
