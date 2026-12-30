# NEXORA AI
Learn Beyond Limits. Understand Everything.

## Run locally (Node 22.6+)
    npm install
    cp .env.example .env.local   # optional; blank = demo mode
    npm run dev                  # http://localhost:3000

Checks: `npm run typecheck` and `npm run build`.

## Supabase (optional for now)
1. Create a project at supabase.com.
2. Run `supabase/migrations/0001_profiles.sql` in the SQL editor.
3. Put the project URL and anon key in `.env.local`.

## Status
All 20 phases are written but the app is not yet verified. See `docs/TESTING.md`, `docs/DEPLOY.md` and `docs/SECURITY.md`.

## Authentication setup
1. In Supabase, Authentication > URL Configuration: set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback**` to Redirect URLs.
2. Keep "Confirm email" on. Open email links in the same browser you started from.
3. Add the service role key to `.env.local` for account deletion. Never expose or commit it.
4. Google (optional): enable the provider in Supabase, then set `NEXT_PUBLIC_GOOGLE_AUTH=true`.
5. Rate limiting for auth currently relies on Supabase's built-in limits.

## First admin
Sign up, then run in the Supabase SQL editor:
    update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
