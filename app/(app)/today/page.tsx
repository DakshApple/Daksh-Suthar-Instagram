import Link from "next/link";
import { io } from "next/cache";
import { getOrCreatePost, STEPS } from "@/lib/db";
import { slotFor, todayIST, addDays } from "@/lib/slots";
import { loadContext } from "@/lib/planner";
import { extractNumbers } from "@/lib/guardrails";
import { guessHookType } from "@/lib/creators";
import { findTopics, pickTopic, generateScript, toggleStep, setLightDay } from "../actions";
import { saveMeta } from "../actions-more";
import ScriptEditor from "./ScriptEditor";
import { SubmitButton } from "@/components/SubmitButton";

export const maxDuration = 120;
const LABEL: Record<string, string> = { shoot: "Shoot", edit: "Edit", caption: "Caption and cover", posted: "Posted", shorts: "Also on Shorts", numbers: "48 h numbers noted" };
const FORMATS = [["broll", "Text on b-roll"], ["face", "Face, talking"], ["face_screen", "Face plus screen"], ["screen", "Screen recording"], ["text", "Text only"]];
const HOOKS = ["statement", "question", "number", "story", "list"];

export default async function Today({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await io();
  const { d } = await searchParams;
  const today = todayIST();
  const date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today;
  const slot = slotFor(date);
  const [post, ctx] = await Promise.all([getOrCreatePost(date, slot.key), loadContext()]);
  const light = post.status === "light";
  const numbers = extractNumbers([...ctx.facts, post.topic?.title ?? "", post.topic?.angle ?? "", post.topic?.why ?? ""]);
  const stage = !post.topic ? "Pick a topic" : !post.script ? "Write the script" : !post.script.locked ? "Fix and lock the script" : post.steps.posted ? "Posted" : "Shoot, edit, post";

  return (
    <div className="stack">
      <header>
        <div className="row between">
          <div className="row"><Link className="btn sm" href={`/today?d=${addDays(date, -1)}`} aria-label="Previous day">←</Link><span className="badge plain">{date}{date === today ? " · today" : ""}</span><Link className="btn sm" href={`/today?d=${addDays(date, 1)}`} aria-label="Next day">→</Link></div>
          <div className="row"><span className="badge dark">{slot.name}</span><span className="badge">{slot.pillar}</span></div>
        </div>
        <h1 className="h1" style={{ marginTop: 14 }}>{light ? "Light day. That counts." : post.topic ? post.topic.title : "What are we posting?"}</h1>
        <p className="sub">{light ? "Stories or nothing. It still counts toward your week." : post.topic ? post.topic.angle : slot.brief}</p>
        {!light && <p className="small muted" style={{ marginTop: 8 }}>Next: <b>{stage}</b></p>}
      </header>

      <form action={setLightDay.bind(null, date, !light)}><SubmitButton className="btn sm">{light ? "Back to a full day" : "Make it a light day"}</SubmitButton></form>

      {!light && (
        <section className="stack" aria-label="Topic">
          <div className="row between">
            <h2 className="h2" style={{ margin: 0 }}>{post.topic ? "Topic" : "Topics"}</h2>
            <div className="row">
              {post.topic && <form action={pickTopic.bind(null, date, -1)}><SubmitButton className="btn sm" pending="Clearing...">Change topic</SubmitButton></form>}
              {!post.topic && <form action={findTopics.bind(null, date)}><SubmitButton className="btn primary" pending={slot.key === "ai" ? "Reading the news..." : "Thinking..."}>{post.candidates.length ? "Find new topics" : "Find 3 topics"}</SubmitButton></form>}
            </div>
          </div>
          {post.topic ? (
            <div className="card"><b>{post.topic.title}</b><p className="small muted" style={{ margin: "6px 0 0" }}>{post.topic.why}</p>{post.topic.sources.length > 0 && <p className="small" style={{ margin: "6px 0 0" }}>{post.topic.sources.map((s, i) => <a key={s} href={s} target="_blank" rel="noreferrer" style={{ marginRight: 10 }}>source {i + 1}</a>)}</p>}</div>
          ) : post.candidates.length === 0 ? (
            <div className="card muted">{slot.key === "ai" ? "Pulls the last 36 hours of AI news from your feeds and scores it for this slot." : "Builds topics from your Ideas and your facts. Add some in Ideas and Library first for better results."}</div>
          ) : (
            <div className="stack">
              {post.candidates.map((c, i) => (
                <article key={i} className="card stack" style={{ gap: 8 }}>
                  <div className="row between"><b>{c.title}</b><span className="badge">score {c.score}</span></div>
                  <p style={{ margin: 0 }}>{c.angle}</p>
                  <p className="small muted" style={{ margin: 0 }}>{c.why}</p>
                  {c.warn && <p className="alert warn" style={{ margin: 0 }}>{c.warn}</p>}
                  <div className="row">{c.sources.map((s, n) => <a key={s} className="small" href={s} target="_blank" rel="noreferrer">source {n + 1}</a>)}<form action={pickTopic.bind(null, date, i)} style={{ marginLeft: "auto" }}><SubmitButton className="btn sage sm">Use this topic</SubmitButton></form></div>
                </article>
              ))}
            </div>
          )}
          {post.topic && !post.script && <form action={generateScript.bind(null, date, undefined)}><SubmitButton className="btn primary" pending="Writing in your voice...">Write script in my voice</SubmitButton></form>}
        </section>
      )}

      {!light && post.script && <ScriptEditor key={JSON.stringify(post.script)} date={date} initial={post.script} numbers={numbers} rules={ctx.settings.rules} />}

      {!light && post.script?.locked && (
        <>
          <section className="stack" aria-label="Production">
            <h2 className="h2" style={{ margin: 0 }}>Script to posted</h2>
            <div className="steps">
              {STEPS.map((s) => (
                <form key={s} action={toggleStep.bind(null, date, s)}><button className="step" aria-pressed={!!post.steps[s]}><i />{LABEL[s]}</button></form>
              ))}
            </div>
          </section>
          <section className="card stack" aria-label="Tag this reel">
            <h2 className="h2" style={{ margin: 0 }}>Tag this reel</h2>
            <p className="small muted" style={{ margin: 0 }}>Three taps now makes the Insights page useful later. Nothing is guessed.</p>
            <form action={saveMeta} className="row" style={{ alignItems: "end" }}>
              <input type="hidden" name="id" value={post.id} />
              <label className="label">Format<select className="input" name="format" defaultValue={post.format ?? ""}><option value="">Choose</option>{FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="label">Hook style<select className="input" name="hook_type" defaultValue={post.hook_type ?? guessHookType(post.script.frame1)}>{HOOKS.map((h) => <option key={h}>{h}</option>)}</select></label>
              <label className="label">Length, seconds<input className="input" name="length_s" type="number" min={1} max={600} defaultValue={post.length_s ?? ""} style={{ width: 130 }} /></label>
              <SubmitButton className="btn sage">Save tags</SubmitButton>
            </form>
            {post.steps.posted && <p className="small" style={{ margin: 0 }}>After 48 hours, add the numbers on <Link href="/insights">Insights</Link>.</p>}
          </section>
        </>
      )}
    </div>
  );
}
