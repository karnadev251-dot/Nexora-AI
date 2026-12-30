"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { EXAMS } from "@/lib/ai/learner";
import { LANGUAGES, MODES } from "@/lib/ai/prompt";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ mode: z.enum(MODES), language: z.enum(LANGUAGES), exam: z.enum(EXAMS), personalise: z.literal("on").optional() });

export async function savePreferences(_: Result, form: FormData): Promise<Result> {
  const input = schema.safeParse(Object.fromEntries(form));
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!input.success || !db || !user) return { error: "Could not save." };
  const { error } = await db.from("tutor_preferences").upsert({ ...input.data, user_id: user.id, personalise: input.data.personalise === "on" });
  if (error) return { error: "Could not save." };
  revalidatePath("/tutor");
  return { message: "Saved." };
}
