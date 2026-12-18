import { io } from "next/cache";
import { db } from "@/lib/db";
import { igConfigured } from "@/lib/instagram";
import { groupBy, recommend, sendsPerReach, pctWatched, pct, lengthBucket, type Row } from "@/lib/insights";
import { PageHead, Kpi, Bar, Empty } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { saveMetrics, syncInstagram } from "../actions-more";

type M = Record<string, number | null>;
const avg = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const FMT: Record<string, string> = { broll: "Text on b-roll", face: "Face, talking", face_screen: "Face plus screen", screen: "Screen recording", text: "Text only" };

export default async function Insights() {
  await io();
  const { data, error } = await db().from("posts").select("id,date,slot,format,hook_type,length_s,topic,script,steps,metrics(*)").eq("status", "posted").order("date", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  const posts = (data ?? []).map((p) => {
    const m = (Array.isArray(p.metrics) ? p.metrics[0] : p.metrics) as M | null;
    const row: Row = {
      id: p.id, date: p.date, slot: p.slot, format: p.format, hookType: p.hook_type, lengthS: p.length_s, title: p.topic?.title ?? p.script?.frame1 ?? p.date,
      reach: m?.reach ?? null, views: m?.views ?? null, shares: m?.shares ?? null, saves: m?.saves ?? null, likes: m?.likes ?? null, comments: m?.comments ?? null,
      avgWatchS: m?.avg_watch_s ?? null, skipRate: m?.skip_rate ?? null, follows: m?.follows ?? null,
    };
    return { row, m };
  });
  const rows = posts.map((p) => p.row);
  const measured = rows.filter((r) => r.reach != null);
  const byFormat = groupBy(measured, (r) => r.format);
  const maxSends = Math.max(0.001, ...byFormat.map((g) => g.sends ?? 0));
  const recos = recommend(rows);

  return (
    <div className="stack">
      <PageHead title="Insights" sub="Your own numbers. Judge reels on sends per reach and percent watched, not likes." actions={igConfigured() ? <form action={syncInstagram}><SubmitButton className="btn sage" pending="Syncing...">Sync from Instagram</SubmitButton></form> : undefined} />
      {!igConfigured() && <p className="alert info small" style={{ margin: 0 }}>Instagram is not connected, so you enter numbers by hand from Insights in the Instagram app, 48 hours after posting. Automatic sync needs a creator or business account and a token (see the handoff doc).</p>}

      {rows.length === 0 ? <Empty>No posted reels yet. Tick &quot;Posted&quot; on the Today page and the reel shows up here.</Empty> : (
        <>
          <div className="grid-auto">
            <Kpi v={pct(avg(measured.map(sendsPerReach)))} l="average sends per reach" />
            <Kpi v={pct(avg(measured.map(pctWatched)), 0)} l="average percent watched" />
            <Kpi v={pct(avg(measured.map((r) => r.skipRate)), 0)} l="skip rate, first 3 s" />
            <Kpi v={`${measured.length} of ${rows.length}`} l="reels with numbers" />
          </div>

          <section className="card stack">
            <h2 className="h2" style={{ margin: 0 }}>What to make next</h2>
            {recos.map((r, i) => <p key={i} className={`alert ${r.kind === "drop" ? "warn" : r.kind === "keep" ? "ok" : "info"}`} style={{ margin: 0 }}><b style={{ textTransform: "capitalize" }}>{r.kind === "wait" ? "Wait" : r.kind}.</b> {r.text}</p>)}
            <p className="small muted" style={{ margin: 0 }}>Needs at least 3 reels per group before it says keep or drop. It will not guess.</p>
          </section>

          {byFormat.length > 0 && (
            <section className="card">
              <h2 className="h2">Sends per reach by format</h2>
              {byFormat.map((g) => <Bar key={g.key} label={`${FMT[g.key] ?? g.key} (${g.n})`} pct={((g.sends ?? 0) / maxSends) * 100} value={pct(g.sends)} />)}
            </section>
          )}

          <section className="stack">
            <h2 className="h2" style={{ margin: 0 }}>Reels</h2>
            {posts.map(({ row: r, m }) => (
              <details key={r.id} className="card" open={r.reach == null}>
                <summary style={{ cursor: "pointer", listStyle: "none" }}>
                  <div className="row between">
                    <div><b>{r.title}</b><div className="small muted">{r.date} · {r.format ? FMT[r.format] : "format not tagged"} · {r.hookType ?? "hook not tagged"} · {r.lengthS ? lengthBucket(r.lengthS) : "length not set"}</div></div>
                    <div className="row">{r.reach != null ? <><span className="badge">sends {pct(sendsPerReach(r))}</span><span className="badge plain">watched {pct(pctWatched(r), 0)}</span></> : <span className="badge amber">add numbers</span>}</div>
                  </div>
                </summary>
                <form action={saveMetrics} className="stack" style={{ marginTop: 14 }}>
                  <input type="hidden" name="post_id" value={r.id} />
                  <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
                    {([["views", "Views"], ["reach", "Reach"], ["shares", "Sends (shares)"], ["saves", "Saves"], ["likes", "Likes"], ["comments", "Comments"], ["reposts", "Reposts"], ["follows", "Follows from it"], ["avg_watch_s", "Avg watch, seconds"], ["skip_pct", "Skip rate, %"]] as const).map(([k, l]) => (
                      <label key={k} className="label">{l}<input className="input" name={k} type="number" step={k === "avg_watch_s" ? "0.1" : "1"} min={0} inputMode="decimal" defaultValue={k === "skip_pct" ? (m?.skip_rate != null ? Math.round((m.skip_rate as number) * 100) : "") : (m?.[k] as number | null) ?? ""} /></label>
                    ))}
                  </div>
                  <div><SubmitButton className="btn primary">Save numbers</SubmitButton></div>
                </form>
              </details>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
