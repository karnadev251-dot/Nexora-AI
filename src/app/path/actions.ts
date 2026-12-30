"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export async function toggleDone(form: FormData) {
  const input = z.object({ topic: z.string().uuid(), done: z.enum(["yes", "no"]) }).safeParse(Object.fromEntries(form));
  const db = await createClient();
  if (!input.success || !db || !(await db.auth.getUser()).data.user) return;
  const { topic, done } = input.data;
  const { error } = done === "yes"
    ? await db.from("learning_progress").upsert({ topic_id: topic }, { onConflict: "user_id,topic_id", ignoreDuplicates: true })
    : await db.from("learning_progress").delete().eq("topic_id", topic);
  if (error) throw new Error("Could not save progress.");
  revalidatePath("/path");
}
