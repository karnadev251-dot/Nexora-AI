import Link from "next/link";
import { redirect } from "next/navigation";
import { saveGoals } from "@/app/missions/actions";
import { ActionForm } from "@/components/auth/action-form";
import { State } from "@/components/ui/state";
import { rewards } from "@/lib/rewards";
import { createClient } from "@/lib/supabase/server";

export default async function Missions() {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const [g, s, r, t] = await Promise.all([
    db.from("learning_goals").select("daily_minutes, weekly_days").maybeSingle(),
    db.from("learning_sessions").select("minutes, created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("card_reviews").select("created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("quiz_attempts").select("submitted_at").not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(1000),
  ]);
  if (g.error || s.error || r.error || t.error) return <main className="p-4"><State kind="error" title="Could not load missions" hint="Check that migration 0013 has run." /></main>;

  const goals = g.data ?? { daily_minutes: 30, weekly_days: 5 };
  const x = rewards({
    sessions: s.data.map((v) => ({ minutes: v.minutes as number, at: v.created_at as string })),
    reviews: r.data.map((v) => v.created_at as string),
    tests: t.data.map((v) => v.submitted_at as string),
  }, goals);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/dashboard">Dashboard</Link>
      <h1 className="text-2xl font-bold">Missions</h1>
      <section className="nx-card p-4">
        <p className="font-semibold">Level {x.level} · {x.xp} XP</p>
        <progress value={x.xp % 500} max={500} aria-label="Progress to next level" className="w-full accent-[var(--nx-gold)]" />
      </section>
      <section className="nx-card space-y-1 p-4">
        <p>Today: {x.todayMinutes}/{goals.daily_minutes} minutes {x.dailyDone && "✓ done, take a break"}</p>
        <p>This week: {x.weekDays}/{goals.weekly_days} study days {x.weeklyDone && "✓ done"}</p>
      </section>
      <section className="nx-card p-4">
        <h2 className="font-semibold">Achievements</h2>
        {x.badges.map((b) => <p key={b.name} className={b.earned ? "" : "opacity-60"}>{b.earned ? "★" : "☆"} <strong>{b.name}</strong>: {b.how}</p>)}
      </section>
      <details className="nx-card p-3">
        <summary>Change my goals</summary>
        <ActionForm action={saveGoals} submit="Save goals" fields={[
          { label: "Minutes a day", name: "daily_minutes", type: "number", min: 10, max: 240, defaultValue: goals.daily_minutes },
          { label: "Study days a week", name: "weekly_days", type: "number", min: 1, max: 6, defaultValue: goals.weekly_days },
        ]} />
      </details>
    </main>
  );
}
