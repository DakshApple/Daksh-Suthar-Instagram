# Frame One

Daksh's Instagram content copilot. Pick today's topic from real AI news, get a script in his voice that passes hard guardrails, then walk it from script to posted and learn from the numbers.

PRD: https://claude.ai/artifact/9taaYsia3qYkLVKXDpLviK. Go-live steps: `docs/HANDOFF.md`.

## What's in it
- **Today**: slot of the day, 3 scored topics, script writer, live guardrails, hook suggestions, edit prompt, script-to-posted checklist, reel tags.
- **Week**: Sunday planner (topics for all days, scripts for all days, shoot sheet).
- **Calendar**, **Ideas**, **Library** (facts and used angles), **Road to 1,000**, **Insights** (manual or Instagram API), **Creator watch**, **Settings**.
- Cron routes: `/api/cron/topics` (02:00 UTC) and `/api/cron/insights` (daily at 03:00 UTC (Vercel Hobby allows one cron run per day)), both guarded by `CRON_SECRET`.

## Run locally
```
npm i --legacy-peer-deps
cp .env.example .env.local   # fill it in
npm run dev
```
No keys yet? `npm run dev:fake` starts a fake Supabase, Claude and RSS server on :4010. Point `SUPABASE_URL` and `ANTHROPIC_BASE_URL` at `http://localhost:4010` and add one `feeds` row to `settings` (see `docs/HANDOFF.md`).

## Database
Run `supabase/migrations/0001_init.sql` then `0002_insights_creators.sql` in the Supabase SQL editor. All access is server-side with the service-role key; RLS is on with no public policies.

## Checks
`npm test` (guardrails, similarity, insights, creators, slots), `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Rules baked in
No client claims, no age angle, frame-1 text of 6 words or fewer, blanks must be filled, numbers must trace to a source or a fact. Hype words and number tracing can be switched off in Settings; the rest cannot.

## Not verified
Instagram API sync (`lib/instagram.ts`) is written to Meta's documented endpoints but has not run against a real token. Treat its first run as a test.
