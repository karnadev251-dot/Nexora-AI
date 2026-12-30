"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { moderate } from "@/lib/ai/provider";
import { services } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const uuid = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);

/** One handler for every form. The database policies decide who may do what. */
export async function act(form: FormData) {
  const db = await createClient();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/login");
  const v = Object.fromEntries(form) as Record<string, string>;
  const back = v.back === "/staff" ? "/staff" : v.group && uuid.safeParse(v.group).success ? `/community?g=${v.group}` : "/community";
  const fail = (m = "failed"): never => redirect(`${back}${back.includes("?") ? "&" : "?"}m=${m}`);
  let error: unknown = null;
  switch (v.do) {
    case "join": {
      const res = await db.rpc("join_group", { code: text(64).parse(v.code) });
      if (!res.data) fail("code");
      error = res.error; break;
    }
    case "leave": error = (await db.from("group_members").delete().eq("group_id", uuid.parse(v.group)).eq("user_id", (await db.auth.getUser()).data.user!.id)).error; break;
    case "post": {
      const body = text(2000).safeParse(v.body);
      if (!body.success) fail();
      // Posting is blocked if the content cannot be checked.
      if (!services.ai) fail("nocheck");
      const check = await moderate(body.data!).catch(() => null);
      if (!check) fail("nocheck");
      if (check!.selfHarm) fail("support");
      if (check!.flagged) fail("blocked");
      error = (await db.from("discussions").insert({ group_id: uuid.parse(v.group), body: body.data })).error; break;
    }
    case "report": error = (await db.from("discussion_reports").insert({ discussion_id: uuid.parse(v.id) })).error; break;
    case "hide": error = (await db.from("discussions").update({ hidden: v.hidden === "true" }).eq("id", uuid.parse(v.id))).error; break;
    case "group": error = (await db.from("study_groups").insert({ name: text(60).parse(v.name) })).error; break;
    case "subject": error = (await db.from("subjects").insert({ name: text(80).parse(v.name) })).error; break;
    case "topic": error = (await db.from("topics").insert({ subject_id: uuid.parse(v.subject), name: text(120).parse(v.name) })).error; break;
    case "question": error = (await db.from("questions").insert({
      topic_id: uuid.parse(v.topic), prompt: text(500).parse(v.prompt), explanation: text(500).parse(v.explanation),
      options: [v.a, v.b, v.c, v.d].map((o) => text(200).parse(o)), answer: z.coerce.number().int().min(0).max(3).parse(v.answer),
      is_pyq: Boolean(v.source?.trim()), source: v.source?.trim() || null,
    })).error; break;
    case "role": error = (await db.rpc("set_role", { target: uuid.parse(v.id), new_role: z.enum(["student", "teacher", "admin"]).parse(v.role) })).error; break;
    default: fail();
  }
  if (error) fail();
  revalidatePath("/community"); revalidatePath("/staff");
  redirect(back);
}
