# Architecture
- `src/app`: pages and API routes (App Router)
- `src/components`: reusable UI
- `src/lib`: server logic (env, Supabase; AI provider added in Phase 06)
- `supabase/migrations`: numbered SQL, RLS on every table

Rules: AI keys stay server-side; validate input with Zod; authorise on the server; no invented analytics.
