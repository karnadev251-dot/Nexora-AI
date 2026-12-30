"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const goals = z.object({ daily_minutes: z.coerce.number().int().min(10).max(240), weekly_days: z.coerce.number().int().min(1).max(6) });

export async function saveGoals(_: Result, form: FormData): Promise<Result> {
  const input = goals.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Use 10 to 240 minutes and 1 to 6 days." };
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!db || !user) return { error: "Please log in again." };
  if ((await db.from("learning_goals").upsert({ ...input.data, user_id: user.id })).error) return { error: "Could not save." };
  revalidatePath("/missions");
  return { message: "Goals saved." };
}
