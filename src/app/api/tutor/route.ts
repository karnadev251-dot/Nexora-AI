import { NextResponse } from "next/server";
import { z } from "zod";
import { learnerContext } from "@/lib/ai/learner";
import { LANGUAGES, MODES, SUPPORT, systemPrompt } from "@/lib/ai/prompt";
import { complete, moderate, type ChatMessage } from "@/lib/ai/provider";
import { services } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const body = z.object({ question: z.string().trim().min(2).max(2000), mode: z.enum(MODES), language: z.enum(LANGUAGES), conversationId: z.string().uuid().nullable() });
const HOURLY_LIMIT = 20;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) return fail("Please log in.", 401);
  if (!services.ai) return fail("The AI tutor is not configured yet.", 503);
  const input = body.safeParse(await request.json().catch(() => null));
  if (!input.success) return fail("Write a question of 2 to 2000 characters.", 400);
  const { question, mode, language } = input.data;
  let id = input.data.conversationId;

  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count, error: countError } = await db.from("chat_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", since);
  if (countError) return fail("Chat storage is not ready.", 500);
  if ((count ?? 0) >= HOURLY_LIMIT) return fail("Hourly limit reached. Take a break and try later.", 429);

  try {
    const check = await moderate(question);
    if (check.selfHarm) return NextResponse.json({ reply: SUPPORT, conversationId: id });
    if (check.flagged) return fail("I can't help with that. Try a study question.", 400);

    let history: ChatMessage[] = [];
    if (id) {
      const own = await db.from("chat_conversations").select("id").eq("id", id).maybeSingle();
      if (!own.data) return fail("Conversation not found.", 404);
      const past = await db.from("chat_messages").select("role, content").eq("conversation_id", id).order("created_at", { ascending: false }).limit(10);
      history = ((past.data ?? []) as ChatMessage[]).reverse();
    } else {
      const made = await db.from("chat_conversations").insert({ title: question.slice(0, 80) }).select("id").single();
      if (made.error) return fail("Could not start the chat.", 500);
      id = made.data.id as string;
    }
    const asked = await db.from("chat_messages").insert({ conversation_id: id, role: "user", content: question });
    if (asked.error) return fail("Could not save your question.", 500);

    let system = systemPrompt(mode, language);
    const prefs = (await db.from("tutor_preferences").select("exam, personalise").maybeSingle()).data;
    if (prefs?.personalise) {
      const logs = (await db.from("learning_sessions").select("topic_id, confidence, topics(name)").order("created_at", { ascending: false }).limit(200)).data ?? [];
      const latest = new Map<string, { topic: string; confidence: number }>();
      for (const r of logs as unknown as { topic_id: string; confidence: number; topics: { name: string } }[]) {
        if (!latest.has(r.topic_id)) latest.set(r.topic_id, { topic: r.topics.name, confidence: r.confidence });
      }
      system += " " + learnerContext(prefs.exam, [...latest.values()]);
    }

    const reply = await complete([{ role: "system", content: system }, ...history, { role: "user", content: question }]);
    const saved = await db.from("chat_messages").insert({ conversation_id: id, role: "assistant", content: reply });
    if (saved.error) console.error("tutor: reply not saved");
    return NextResponse.json({ reply, conversationId: id });
  } catch (e) {
    console.error("tutor:", e instanceof Error ? e.message : "unknown"); // never log student text
    return fail("The tutor is unavailable. Try again shortly.", 502);
  }
}
