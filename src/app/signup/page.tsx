import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { ActionForm } from "@/components/auth/action-form";
import { Shell } from "@/components/auth/shell";

export default function SignupPage() {
  return (
    <Shell title="Sign up">
      <ActionForm action={signUp} submit="Create account" fields={[{ label: "Name", name: "name", autoComplete: "name" }, { label: "Email", name: "email", type: "email", autoComplete: "email" }, { label: "Password", name: "password", type: "password", autoComplete: "new-password" }]} />
      <p>Have an account? <Link className="underline" href="/login">Log in</Link></p>
    </Shell>
  );
}
