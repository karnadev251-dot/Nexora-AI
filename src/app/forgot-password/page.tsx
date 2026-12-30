import Link from "next/link";
import { forgotPassword } from "@/app/auth/actions";
import { ActionForm } from "@/components/auth/action-form";
import { Shell } from "@/components/auth/shell";

export default function ForgotPasswordPage() {
  return (
    <Shell title="Reset your password">
      <ActionForm action={forgotPassword} submit="Send reset link" fields={[{ label: "Email", name: "email", type: "email", autoComplete: "email" }]} />
      <p><Link className="underline" href="/login">Back to login</Link></p>
    </Shell>
  );
}
