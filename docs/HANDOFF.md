# Frame One: go-live handoff

Status: code complete on branch `full-build`. Not deployed. Tested locally against a fake database and fake Claude API; **not yet run against your real Supabase and Claude key.**

## Do these in order
1. **Supabase SQL.** Project `frame-one`. Open SQL Editor and run `supabase/migrations/0002_insights_creators.sql` (0001 is already applied). Skip nothing; Insights, Creators, Road and Settings need it.
2. **Merge.** Merge branch `full-build` into `main` on GitHub.
3. **Vercel.** Import the repo, framework Next.js, no build settings to change.
4. **Environment variables** (Vercel, Project, Settings, Environment Variables):

| Variable | Value | Required |
|---|---|---|
| `SUPABASE_URL` | `https://cjuruztgyjhowomytxvx.supabase.co` | yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase, Project Settings, API Keys, the secret key. Server only. Never share it. | yes |
| `ANTHROPIC_API_KEY` | from console.anthropic.com | yes |
| `APP_PASSWORD` | a password you choose, your login | yes |
| `SESSION_SECRET` | long random string, e.g. run `openssl rand -hex 32` | yes |
| `CRON_SECRET` | another long random string. Vercel sends it to the cron routes | for daily topics |
| `APP_URL` | your deployed https URL, no trailing slash | optional |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | from @BotFather and your chat id | optional, morning nudge |
| `IG_ACCESS_TOKEN`, `IG_USER_ID` | Instagram API token and account id | optional, auto insights |

5. Redeploy, open the URL, log in with `APP_PASSWORD`. Check **Settings**: every required row should say Set.
6. First run, in this order: **Library**, add your true facts (e.g. "Extuter has 205 students") and import old angles. **Settings**, paste 5 to 15 real scripts as voice samples. **Today**, Find 3 topics.

## How it works (one minute)
Each weekday has a fixed slot (Mon and Thu AI that matters, Tue and Fri Inside the build, Wed Founder story, weekend light). Today pulls the last 36 hours of AI news (or your Ideas and facts on build and founder days), Claude scores topics, blocks angles too close to ones you've used, and writes a script from your facts only. You can't lock a script until guardrails pass: no client claims, no age angle, frame-1 text of 6 words or fewer, blanks filled, every number traced. Ticking Posted adds the angle to the log so it never repeats. After 48 hours enter numbers in Insights; after 3 reels per group it says keep, test or drop.

## Still to do
- Run against live keys and fix whatever breaks. Script quality needs your edits in week one.
- Instagram auto-sync: switch the account to Creator, create a Meta developer app with the Instagram API and Instagram Login, add yourself as a tester, generate a token, set the two IG vars. Check Meta's current docs; the sync code has never run against a real token. Until then, type numbers into Insights by hand.
- Creator sync only returns views, likes and comments for public business or creator accounts. Pasting reels by hand works without any token.
- Notion sync is not built. Use Library import for old angles.
- Make the GitHub repo private if you prefer. It contains no secrets.
- Hobby-plan Vercel limits function time. "Plan topics for the week" takes about a minute; if it times out, plan fewer days or use the Pro plan.
