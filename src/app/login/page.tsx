import Link from "next/link";
import { logIn, googleLogIn } from "@/app/auth/actions";
import { ActionForm } from "@/components/auth/action-form";
import { Shell } from "@/components/auth/shell";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Shell title="Log in">
      <ActionForm action={logIn} submit="Log in" fields={[{ label: "Email", name: "email", type: "email", autoComplete: "email" }, { label: "Password", name: "password", type: "password", autoComplete: "current-password" }]} />
      {env.NEXT_PUBLIC_GOOGLE_AUTH === "true" && (
        <form action={googleLogIn}><Button type="submit" variant="secondary" className="w-full">Continue with Google</Button></form>
      )}
      <p><Link className="underline" href="/forgot-password">Forgot password?</Link> · <Link className="underline" href="/signup">Sign up</Link></p>
    </Shell>
  );
}
