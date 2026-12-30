"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ topic_id: z.string().uuid(), minutes: z.coerce.number().int().min(1).max(600), confidence: z.coerce.number().int().min(1).max(5) });

export async function logSession(_: Result, form: FormData): Promise<Result> {
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose a topic, 1 to 600 minutes and a confidence level." };
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) return { error: "Please log in again." };
  const { error } = await db.from("learning_sessions").insert(input.data);
  if (error) return { error: "Could not save the session." };
  revalidatePath("/dashboard");
  return { message: "Session saved." };
}
