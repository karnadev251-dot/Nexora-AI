"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const note = z.object({ title: z.string().trim().min(1).max(120), content: z.string().trim().min(1).max(20000) });
const optionalId = z.string().uuid().optional();

export async function saveNote(_: Result, form: FormData): Promise<Result> {
  const input = note.safeParse(Object.fromEntries(form));
  const id = optionalId.safeParse(form.get("id") ?? undefined);
  const doc = optionalId.safeParse(form.get("document_id") ?? undefined);
  if (!input.success || !id.success || !doc.success) return { error: "Add a title and up to 20,000 characters of text." };
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) return { error: "Please log in again." };
  const { error } = id.data
    ? await db.from("study_notes").update(input.data).eq("id", id.data)
    : await db.from("study_notes").insert({ ...input.data, document_id: doc.data ?? null });
  if (error) return { error: "Could not save." };
  revalidatePath("/notes");
  return { message: "Saved to My notes." };
}

export async function deleteNote(_: Result, form: FormData): Promise<Result> {
  const id = z.string().uuid().safeParse(form.get("id"));
  const db = await createClient();
  if (!id.success || !db) return { error: "Invalid request." };
  if ((await db.from("study_notes").delete().eq("id", id.data)).error) return { error: "Could not delete." };
  redirect("/notes");
}
