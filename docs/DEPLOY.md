# Setup and deployment
## Local
    npm install
    cp .env.example .env.local
    npm run typecheck && npm test && npm run build
    npm run dev

## Supabase
1. Create a project. Run every file in `supabase/migrations` in number order in the SQL editor.
2. Copy the URL, anon key and service role key into `.env.local`.
3. Authentication > URL Configuration: set the Site URL and add `<site>/auth/callback**`.
4. Make yourself admin (see README).

## AI
Set `OPENAI_API_KEY` and `OPENAI_MODEL` (a chat model that supports JSON output). Embeddings use `text-embedding-3-small`. Set a monthly spending limit in the provider account.

## Vercel
1. Push the folder to a private GitHub repository (never commit `.env.local`).
2. Import it in Vercel and add the variables from `.env.example`; set `NEXT_PUBLIC_SITE_URL` to the live address.
3. Deploy, add that address in Supabase, then run the tests in `TESTING.md`.
