import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

export async function middleware(request: NextRequest) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isPrivate = request.nextUrl.pathname.startsWith("/account") || request.nextUrl.pathname.startsWith("/dashboard") || request.nextUrl.pathname.startsWith("/tutor") || request.nextUrl.pathname.startsWith("/dna") || request.nextUrl.pathname.startsWith("/universe") || request.nextUrl.pathname.startsWith("/library") || request.nextUrl.pathname.startsWith("/path") || request.nextUrl.pathname.startsWith("/exam") || request.nextUrl.pathname.startsWith("/notes") || request.nextUrl.pathname.startsWith("/revise") || request.nextUrl.pathname.startsWith("/missions") || request.nextUrl.pathname.startsWith("/community") || request.nextUrl.pathname.startsWith("/staff");
  const toLogin = () => NextResponse.redirect(new URL("/login", request.url));
  if (!url || !key) return isPrivate ? toLogin() : NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list: { name: string; value: string; options: import("@supabase/ssr").CookieOptions }[]) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  return isPrivate && !data.user ? toLogin() : response;
}

export const config = { matcher: ["/((?!_next|brand|icons|.*\\.png$).*)"] };
