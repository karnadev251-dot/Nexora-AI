import Link from "next/link";
import { redirect } from "next/navigation";
import { Preferences } from "@/components/tutor/preferences";
import { TutorChat } from "@/components/tutor/chat";
import { createClient } from "@/lib/supabase/server";

export default async function TutorPage({ searchParams }: { searchParams: Promise<{ c?: string; ask?: string }> }) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const { c, ask } = await searchParams;
  const chats = (await db.from("chat_conversations").select("id, title").order("created_at", { ascending: false }).limit(20)).data ?? [];
  const current = chats.some((x) => x.id === c) || c ? c ?? null : null;
  const messages = current ? (await db.from("chat_messages").select("role, content").eq("conversation_id", current).order("created_at")).data ?? [] : [];
  const prefs = (await db.from("tutor_preferences").select("mode, language, exam, personalise").maybeSingle()).data
    ?? { mode: "Beginner", language: "English", exam: "School", personalise: false };
  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4">
      <p><Link className="underline" href="/dashboard">Dashboard</Link> · <a className="underline" href="/tutor">New chat</a></p>
      <h1 className="text-2xl font-bold">AI tutor</h1>
      {chats.length > 0 && (
        <details className="nx-card p-3"><summary>History</summary>{chats.map((x) => <Link key={x.id} className="block py-2 underline" href={`/tutor?c=${x.id}`}>{x.title}</Link>)}</details>
      )}
      <Preferences prefs={prefs} />
      <TutorChat level={prefs.mode} tongue={prefs.language} key={current ?? ask ?? "new"} draft={ask?.slice(0, 200)} initial={messages} conversationId={messages.length ? current : null} />
    </main>
  );
}
