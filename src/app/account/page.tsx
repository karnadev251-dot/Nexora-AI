import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteAccount, logOut, updateProfile } from "@/app/auth/actions";
import { ActionForm } from "@/components/auth/action-form";
import { Shell } from "@/components/auth/shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const db = await createClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  if (!db || !user) redirect("/login");
  const { data: profile } = await db.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();

  return (
    <Shell title="Your account">
      <p>{user.email} · {profile?.role ?? "profile not found: run the database migration"}</p>
      <ActionForm action={updateProfile} submit="Save name" fields={[{ label: "Name", name: "name", defaultValue: profile?.full_name ?? "" }]} />
      <p><Link className="underline" href="/dashboard">Go to dashboard</Link></p>
      {(profile?.role === "teacher" || profile?.role === "admin") && <p><Link className="underline" href="/staff">Staff tools</Link></p>}
      <p><Link className="underline" href="/reset-password">Change password</Link></p>
      <form action={logOut}><Button type="submit" variant="secondary" className="w-full">Log out</Button></form>
      <section className="nx-card p-4">
        <h2 className="mb-2 font-semibold">Delete account</h2>
        <p className="mb-3">This is permanent.</p>
        <ActionForm action={deleteAccount} danger submit="Delete my account" fields={[{ label: "Type DELETE", name: "confirm", autoComplete: "off" }]} />
      </section>
    </Shell>
  );
}
