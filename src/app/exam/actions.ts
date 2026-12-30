"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const blank = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" ? null : v), s.nullable());
const setup = z.object({ subject: blank(z.string().uuid()), topic: blank(z.string().uuid()), difficulty: blank(z.enum(["Easy", "Medium", "Hard"])), exam: blank(z.string().max(20)), pyq: z.literal("on").optional(), count: z.coerce.number().int().min(1).max(30) });

export async function startTest(form: FormData) {
  const input = setup.safeParse(Object.fromEntries(form));
  const db = await createClient();
  if (!input.success || !db) redirect("/exam?error=invalid");
  const v = input.data;
  const { data, error } = await db.rpc("start_attempt", { p_subject: v.subject, p_topic: v.topic, p_difficulty: v.difficulty, p_exam: v.exam, p_pyq: v.pyq === "on", p_count: v.count });
  if (error) redirect("/exam?error=failed");
  redirect(data ? `/exam/${data}` : "/exam?error=none");
}

export async function submitTest(form: FormData) {
  const id = z.string().uuid().safeParse(form.get("attempt"));
  const db = await createClient();
  if (!id.success || !db) redirect("/exam");
  const answers = Object.fromEntries([...form].filter(([k]) => k.startsWith("q_")).map(([k, v]) => [k.slice(2), String(v)]));
  const { error } = await db.rpc("submit_attempt", { p_attempt: id.data, p_answers: answers });
  if (error) throw new Error("Could not submit the test.");
  redirect(`/exam/${id.data}`);
}
