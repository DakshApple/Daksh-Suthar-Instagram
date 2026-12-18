import { io } from "next/cache";
import { db } from "@/lib/db";
import { igConfigured } from "@/lib/instagram";
import { outlierMultiples } from "@/lib/creators";
import { PageHead, Empty, Bar } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { addCreator, delCreator, addCreatorReel, delCreatorReel, syncCreators } from "../actions-more";

export default async function Creators() {
  await io();
  const [c, r] = await Promise.all([
    db().from("creators").select("id,handle,note").order("handle"),
    db().from("creator_reels").select("*").order("created_at", { ascending: false }).limit(300),
  ]);
  if (c.error) throw new Error(c.error.message);
  const creators = c.data ?? [], reels = r.data ?? [];
  const mult = outlierMultiples(reels.map((x) => ({ id: x.id, creatorId: x.creator_id, views: x.views })));
  const handle = new Map(creators.map((x) => [x.id, x.handle]));
  const top = reels.filter((x) => mult.has(x.id)).sort((a, b) => (mult.get(b.id) ?? 0) - (mult.get(a.id) ?? 0)).slice(0, 10);
  const types = new Map<string, number>();
  for (const x of top) if (x.hook_type) types.set(x.hook_type, (types.get(x.hook_type) ?? 0) + 1);

  return (
    <div className="stack">
      <PageHead title="Creator watch" sub="Learn patterns from creators you follow. Study the hook and format, then make your own version with your own facts." actions={igConfigured() && creators.length ? <form action={syncCreators}><SubmitButton className="btn sage" pending="Syncing...">Sync public reels</SubmitButton></form> : undefined} />
      <p className="alert info small" style={{ margin: 0 }}>Instagram only exposes views, likes and comments for other public business or creator accounts. No reach, shares or watch time, and no video frames, so you note each hook yourself. Pasting is the reliable path; the sync is a bonus once your token is set.</p>

      <form action={addCreator} className="card row" style={{ alignItems: "end" }}>
        <label className="label" style={{ flex: "1 1 160px" }}>Instagram handle<input className="input" name="handle" required placeholder="ishansharma7390" /></label>
        <label className="label" style={{ flex: "2 1 220px" }}>Why you watch them<input className="input" name="note" placeholder="Personal founder stories" /></label>
        <SubmitButton className="btn primary">Add creator</SubmitButton>
      </form>

      {creators.length === 0 ? <Empty>No creators yet. Add the 3 or 4 you learn from.</Empty> : (
        <>
          {top.length > 0 && (
            <section className="card stack">
              <h2 className="h2" style={{ margin: 0 }}>Biggest outliers, against each creator&apos;s own median</h2>
              <div className="scroll-x"><table className="tbl"><thead><tr><th>Creator</th><th>Hook</th><th>Type</th><th>Views</th><th>vs median</th></tr></thead><tbody>
                {top.map((x) => <tr key={x.id}><td>@{handle.get(x.creator_id)}</td><td>{x.permalink ? <a href={x.permalink} target="_blank" rel="noreferrer">{x.hook_text || "open"}</a> : x.hook_text}</td><td>{x.hook_type ?? ""}</td><td>{x.views?.toLocaleString("en-IN") ?? ""}</td><td><b>{(mult.get(x.id) ?? 0).toFixed(1)}x</b></td></tr>)}
              </tbody></table></div>
              {types.size > 0 && <div><h3 className="h2">Hook types among the top reels</h3>{[...types].sort((a, b) => b[1] - a[1]).map(([k, n]) => <Bar key={k} label={k} pct={(n / top.length) * 100} value={`${n}`} />)}</div>}
            </section>
          )}
          {creators.map((cr) => {
            const mine = reels.filter((x) => x.creator_id === cr.id);
            return (
              <details key={cr.id} className="card">
                <summary style={{ cursor: "pointer" }}><b>@{cr.handle}</b> <span className="muted small">{cr.note} · {mine.length} reels logged</span></summary>
                <div className="stack" style={{ marginTop: 12 }}>
                  <form action={addCreatorReel} className="stack">
                    <input type="hidden" name="creator_id" value={cr.id} />
                    <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
                      <label className="label" style={{ gridColumn: "span 2" }}>Frame-1 text or first line<input className="input" name="hook_text" required maxLength={200} /></label>
                      <label className="label">Reel link<input className="input" name="permalink" type="url" /></label>
                      <label className="label">Views<input className="input" name="views" type="number" min={0} /></label>
                      <label className="label">Likes<input className="input" name="likes" type="number" min={0} /></label>
                      <label className="label">Length, s<input className="input" name="length_s" type="number" min={1} /></label>
                      <label className="label">Format<select className="input" name="format"><option value="">Choose</option><option value="face">Face</option><option value="broll">B-roll text</option><option value="screen">Screen</option><option value="face_screen">Face plus screen</option></select></label>
                      <label className="label" style={{ gridColumn: "1 / -1" }}>What made it work (your note)<input className="input" name="note" maxLength={500} /></label>
                    </div>
                    <div className="row"><SubmitButton className="btn sage">Log reel</SubmitButton></div>
                  </form>
                  {mine.map((x) => (
                    <div key={x.id} className="row between" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                      <div><div>{x.hook_text}</div><div className="small muted">{x.views?.toLocaleString("en-IN") ?? "no views"} views{mult.has(x.id) ? ` · ${mult.get(x.id)!.toFixed(1)}x their median` : ""}{x.note ? ` · ${x.note}` : ""}</div></div>
                      <form action={delCreatorReel}><input type="hidden" name="id" value={x.id} /><button className="btn sm danger">Remove</button></form>
                    </div>
                  ))}
                  <form action={delCreator}><input type="hidden" name="id" value={cr.id} /><button className="btn sm danger">Remove creator and their reels</button></form>
                </div>
              </details>
            );
          })}
        </>
      )}
    </div>
  );
}
