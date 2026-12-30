import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  // Fixed destinations only, so the link cannot redirect elsewhere.
  const next = request.nextUrl.searchParams.get("next") === "/reset-password" ? "/reset-password" : "/dashboard";
  const db = await createClient();
  const ok = code && db ? !(await db.auth.exchangeCodeForSession(code)).error : false;
  return NextResponse.redirect(new URL(ok ? next : "/login", request.url));
}
