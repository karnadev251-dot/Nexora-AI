import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteCard } from "@/app/revise/actions";
import { AddCard, Practice } from "@/components/revise/deck";
import { State } from "@/components/ui/state";
import { week } from "@/lib/srs";
import { createClient } from "@/lib/supabase/server";

export default async function Revise({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const topic = (await searchParams).topic;
  const [cards, topics, reviews] = await Promise.all([
    db.from("flashcards").select("id, front, back, topic_id, due_at").order("due_at").limit(1000),
    db.from("topics").select("id, name").order("name"),
    db.from("card_reviews").select("remembered").gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).limit(1000),
  ]);
  if (cards.error || topics.error || reviews.error) return <main className="p-4"><State kind="error" title="Could not load revision" hint="Check that migration 0012 has run." /></main>;

  const mine = topic ? cards.data.filter((c) => c.topic_id === topic) : cards.data;
  const now = new Date();
  const due = mine.filter((c) => new Date(c.due_at) <= now);
  const right = reviews.data.filter((r) => r.remembered).length;
  const used = topics.data.filter((t) => cards.data.some((c) => c.topic_id === t.id));

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Revision</h1>
      <p>Today&apos;s mission: {due.length ? `review ${Math.min(due.length, 10)} due card(s).` : "nothing due."}</p>
      {used.length > 0 && <nav aria-label="Topics" className="flex flex-wrap gap-3"><Link className="underline" href="/revise">All</Link>{used.map((t) => <Link key={t.id} className="underline" href={`/revise?topic=${t.id}`}>{t.name}</Link>)}</nav>}
      <Practice key={due[0]?.id ?? "none"} cards={due} />
      <section className="nx-card p-4">
        <h2 className="font-semibold">Next 7 days</h2>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {week(mine.map((c) => c.due_at), now).map((d) => (
            <div key={d.offset}>{new Date(now.getTime() + d.offset * 86_400_000).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}<br /><strong>{d.count}</strong></div>
          ))}
        </div>
        <p className="mt-2">{reviews.data.length ? `Last 7 days: ${reviews.data.length} reviews, ${Math.round((right / reviews.data.length) * 100)}% remembered.` : "No reviews in the last 7 days."}</p>
      </section>
      <details className="nx-card p-3"><summary>Add a card</summary><AddCard topics={topics.data} /></details>
      <details className="nx-card p-3"><summary>All cards ({mine.length})</summary>
        {mine.map((c) => (
          <form key={c.id} action={deleteCard} className="flex justify-between gap-3 py-1">
            <span>{c.front}</span><input type="hidden" name="id" value={c.id} /><button className="min-h-11 underline">Delete</button>
          </form>
        ))}
      </details>
    </main>
  );
}
