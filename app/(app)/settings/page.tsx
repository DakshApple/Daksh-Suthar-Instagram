import { io } from "next/cache";
import { getSettings } from "@/lib/settings";
import { igConfigured } from "@/lib/instagram";
import { PageHead } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { saveSettings } from "../actions-more";

const has = (k: string) => !!process.env[k];
const ENV = [["SUPABASE_URL", "Database"], ["SUPABASE_SERVICE_ROLE_KEY", "Database key"], ["ANTHROPIC_API_KEY", "Claude API (topics and scripts)"], ["APP_PASSWORD", "Login password"], ["SESSION_SECRET", "Login cookie secret"], ["CRON_SECRET", "Scheduled jobs (optional)"], ["IG_ACCESS_TOKEN", "Instagram token (optional)"], ["IG_USER_ID", "Instagram user id (optional)"]];

export default async function Settings() {
  await io();
  const s = await getSettings();
  return (
    <div className="stack">
      <PageHead title="Settings" sub="Set once. Your rules apply to every script." />
      <section className="card stack" aria-label="Connections">
        <h2 className="h2" style={{ margin: 0 }}>Connections</h2>
        <div className="stack" style={{ gap: 6 }}>{ENV.map(([k, l]) => <div key={k} className="row between"><span>{l} <code className="small muted">{k}</code></span><span className={`badge ${has(k) ? "" : k.includes("optional") || l.includes("optional") ? "plain" : "warn"}`}>{has(k) ? "Set" : "Missing"}</span></div>)}</div>
        <p className="small muted" style={{ margin: 0 }}>Instagram sync is {igConfigured() ? "on" : "off"}. Values are never shown here.</p>
      </section>
      <form action={saveSettings} className="stack">
        <section className="card stack">
          <h2 className="h2" style={{ margin: 0 }}>Rules</h2>
          <p className="small muted" style={{ margin: 0 }}>Always on, not switchable: no client claims, no age angle, frame-1 text 6 words or fewer, every blank filled.</p>
          <label className="row"><input type="checkbox" name="hype" defaultChecked={s.rules.hype} style={{ width: 22, height: 22 }} /> Block hype words (insane, game-changer, unlock, 10x...)</label>
          <label className="row"><input type="checkbox" name="numbers" defaultChecked={s.rules.numbers} style={{ width: 22, height: 22 }} /> Every number must trace to a source or one of my facts</label>
          <label className="label">Reels per week target<input className="input" type="number" name="weeklyTarget" min={1} max={7} defaultValue={s.weeklyTarget} style={{ width: 120 }} /></label>
        </section>
        <section className="card stack">
          <h2 className="h2" style={{ margin: 0 }}>AI news feeds</h2>
          <label className="label">One https RSS URL per line<textarea className="input" name="feeds" rows={7} defaultValue={s.feeds.join("\n")} /></label>
        </section>
        <section className="card stack">
          <h2 className="h2" style={{ margin: 0 }}>Voice samples</h2>
          <label className="label">Paste 5 to 15 of your real scripts or spoken lines. Separate each with a blank line.<textarea className="input" name="voiceSamples" rows={10} defaultValue={s.voiceSamples.join("\n\n")} /></label>
        </section>
        <div><SubmitButton className="btn primary">Save settings</SubmitButton></div>
      </form>
    </div>
  );
}
