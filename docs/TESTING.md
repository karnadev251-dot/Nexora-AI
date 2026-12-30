# Testing report (30 December 2026)
| Check | Result |
|---|---|
| Unit tests (`npm test`) | 18 passed |
| Strict type check of dependency-free logic in `src/lib` | Passed |
| Static audit (`npm run audit:static`): RLS enabled, definer search paths, client/server imports, syntax | Passed |
| Dependency install and version validation | Blocked: no package registry |
| Full TypeScript check and production build | Blocked: needs install |
| ESLint | Not configured, not run |
| Migrations and RLS behaviour | Blocked: no database |
| Auth, API, AI, upload and responsive UI tests | Blocked: needs running app |

## Manual acceptance tests (use two students and one teacher)
1. Sign up, confirm email, log in, reset password, log out.
2. Student B cannot open student A's document, note, chat, test or card links.
3. A student cannot open /staff or change their own role.
4. A student sees only joined classes; a teacher sees progress only for their own class.
5. Finish a timed test; answers are hidden before submission and correct after.
6. Upload a PDF, ask about it, check the cited pages.
7. Delete a test account and confirm its rows and files are gone.
8. Check every page on a phone, including with no data and with Wi-Fi off.
