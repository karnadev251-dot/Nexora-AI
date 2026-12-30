"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Result } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export async function deleteDocument(_: Result, form: FormData): Promise<Result> {
  const id = z.string().uuid().safeParse(form.get("id"));
  const db = await createClient();
  if (!id.success || !db) return { error: "Invalid request." };
  const doc = (await db.from("uploaded_documents").select("path").eq("id", id.data).maybeSingle()).data;
  if (!doc) return { error: "Document not found." };
  if ((await db.storage.from("documents").remove([doc.path])).error) return { error: "Could not delete the file." };
  if ((await db.from("uploaded_documents").delete().eq("id", id.data)).error) return { error: "Could not delete." };
  redirect("/library");
}
