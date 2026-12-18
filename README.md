# Frame One

Daksh's Instagram content copilot (v1: Today, Calendar, Ideas, Library). PRD: https://claude.ai/artifact/9taaYsia3qYkLVKXDpLviK

## Setup
1. Create a Supabase project and run `supabase/migrations/0001_init.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill every value (APP_PASSWORD is the single login, SESSION_SECRET is any long random string).
3. `npm i --legacy-peer-deps && npm run dev`
4. In Library, add your true facts (e.g. "Extuter has 205 students") and paste past angles so the repeat guard works.
5. Deploy: import the repo in Vercel, set the same env vars.

## Notes
- All data access is server-side with the Supabase service-role key. RLS is on with no public policies. Never expose that key to the browser.
- Guardrails (`lib/guardrails.ts`) block client claims, age angle, hype words, long frame-1 text and unsourced numbers before a script can be locked. Tests: `npm test`.
- v2 (Instagram insights) and v3 (creator watch) are not built yet.
