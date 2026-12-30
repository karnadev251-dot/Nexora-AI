# Security checklist
In the code (confirm on the live system):
- [ ] RLS on all tables; private PDF bucket
- [ ] Server-side login and role checks
- [ ] AI and service role keys server-only
- [ ] Input validation, upload limits, AI hourly limits
- [ ] Security headers; student text is not logged

Before launch:
- [ ] Commit `package-lock.json`; run `npm audit`
- [ ] Turn on Supabase email confirmation, bot protection and backups
- [ ] Publish a privacy policy and terms; get guidance on parental consent for under-18s (DPDP Act)
- [ ] Name who reviews reported posts
# Known limitations
- No Content-Security-Policy yet.
- Hourly AI limits can be slightly exceeded by simultaneous requests.
- Study time and confidence are self-reported.
- No OCR, notifications or AI-made flashcards; replies do not stream.
- No editing or deleting of subjects, topics or questions; no prerequisite editor.
- Join codes cannot be changed; no full offline support (installable manifest only).
- Lists are capped (up to 1000 records), with no pagination.
# Launch checklist
- [ ] Build passes  - [ ] Acceptance tests pass  - [ ] Teacher reviews all questions
- [ ] Spending limit set  - [ ] Pilot with a small group first
