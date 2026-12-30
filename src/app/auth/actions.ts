"use server";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type Result = { error?: string; message?: string };

const email = z.string().trim().email("Enter a valid email.");
const password = z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters.");
const name = z.string().trim().min(2, "Enter your name.").max(100);
const offline: Result = { error: "Accounts are not configured on this server yet." };
const site = () => env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const invalid = (e: z.ZodError): Result => ({ error: e.issues[0]?.message ?? "Check your input." });

export async function signUp(_: Result, form: FormData): Promise<Result> {
  const input = z.object({ name, email, password }).safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error);
  const db = await createClient();
  if (!db) return offline;
  const { error } = await db.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: { data: { full_name: input.data.name }, emailRedirectTo: `${site()}/auth/callback` },
  });
  if (error) return { error: "Could not sign up. Try again later." };
  return { message: "Check your email to confirm your account." };
}

export async function logIn(_: Result, form: FormData): Promise<Result> {
  const input = z.object({ email, password: z.string().min(1, "Enter your password.") }).safeParse(Object.fromEntries(form));
  if (!input.success) return invalid(input.error);
  const db = await createClient();
  if (!db) return offline;
  const { error } = await db.auth.signInWithPassword(input.data);
  if (error) return { error: "Login failed. Check your email, password and confirmation email." };
  redirect("/dashboard");
}

export async function googleLogIn() {
  const db = await createClient();
  if (!db) redirect("/login");
  const { data } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${site()}/auth/callback` } });
  redirect(data.url ?? "/login");
}

export async function forgotPassword(_: Result, form: FormData): Promise<Result> {
  const input = email.safeParse(form.get("email"));
  if (!input.success) return invalid(input.error);
  const db = await createClient();
  if (!db) return offline;
  await db.auth.resetPasswordForEmail(input.data, { redirectTo: `${site()}/auth/callback?next=/reset-password` });
  return { message: "If that email has an account, a reset link is on its way." };
}

async function session() {
  const db = await createClient();
  if (!db) redirect("/login");
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/login");
  return { db, user: data.user };
}

export async function resetPassword(_: Result, form: FormData): Promise<Result> {
  const input = password.safeParse(form.get("password"));
  if (!input.success) return invalid(input.error);
  const { db } = await session();
  const { error } = await db.auth.updateUser({ password: input.data });
  return error ? { error: "Could not change the password. Request a new link." } : { message: "Password changed." };
}

export async function updateProfile(_: Result, form: FormData): Promise<Result> {
  const input = name.safeParse(form.get("name"));
  if (!input.success) return invalid(input.error);
  const { db, user } = await session();
  const { error } = await db.from("profiles").update({ full_name: input.data }).eq("id", user.id);
  return error ? { error: "Could not save." } : { message: "Saved." };
}

export async function logOut() {
  const { db } = await session();
  await db.auth.signOut();
  redirect("/");
}

export async function deleteAccount(_: Result, form: FormData): Promise<Result> {
  if (form.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const { db, user } = await session();
  if (!env.SUPABASE_SERVICE_ROLE_KEY) return { error: "Account deletion is not configured yet." };
  const admin = createAdmin(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  // Stored files are not removed by database cascades.
  const files = await admin.storage.from("documents").list(user.id, { limit: 1000 });
  if (files.data?.length) {
    const removed = await admin.storage.from("documents").remove(files.data.map((f) => `${user.id}/${f.name}`));
    if (removed.error) return { error: "Could not delete your files. Try again." };
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "Could not delete the account." };
  await db.auth.signOut({ scope: "local" });
  redirect("/");
}
