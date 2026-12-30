"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { schedule } from "@/lib/srs";
import { createClient } from "@/lib/supabase/server";

const card = z.object({ front: z.string().trim().min(1).max(500), back: z.string().trim().min(1).max(1000), topic_id: z.preprocess((v) => (v === "" ? null : v), z.string().uuid().nullable()) });

async function db() {
  const client = await createClient();
  return client && (await client.auth.getUser()).data.user ? client : null;
}

export async function addCard(_: Result, form: FormData): Promise<Result> {
  const input = card.safeParse(Object.fromEntries(form));
  const client = await db();
  if (!input.success || !client) return { error: "Fill in both sides of the card." };
  if ((await client.from("flashcards").insert(input.data)).error) return { error: "Could not save." };
  revalidatePath("/revise");
  return { message: "Card added." };
}

export async function review(id: string, remembered: boolean): Promise<boolean> {
  const client = await db();
  if (!client || !z.string().uuid().safeParse(id).success) return false;
  const found = (await client.from("flashcards").select("box").eq("id", id).lte("due_at", new Date().toISOString()).maybeSingle()).data;
  if (!found) return false;
  if ((await client.from("flashcards").update(schedule(found.box, Boolean(remembered))).eq("id", id)).error) return false;
  await client.from("card_reviews").insert({ card_id: id, remembered: Boolean(remembered) });
  revalidatePath("/revise");
  return true;
}

export async function deleteCard(form: FormData) {
  const id = z.string().uuid().safeParse(form.get("id"));
  const client = await db();
  if (!id.success || !client) return;
  await client.from("flashcards").delete().eq("id", id.data);
  revalidatePath("/revise");
}
