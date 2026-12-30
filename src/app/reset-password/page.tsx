import Link from "next/link";
import { resetPassword } from "@/app/auth/actions";
import { ActionForm } from "@/components/auth/action-form";
import { Shell } from "@/components/auth/shell";

export default function ResetPasswordPage() {
  return (
    <Shell title="Choose a new password">
      <ActionForm action={resetPassword} submit="Change password" fields={[{ label: "New password", name: "password", type: "password", autoComplete: "new-password" }]} />
      <p><Link className="underline" href="/account">Go to account</Link></p>
    </Shell>
  );
}
