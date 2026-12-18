import { io } from "next/cache";
import { getOrCreatePost, STEPS } from "@/lib/db";
import { slotFor, todayIST } from "@/lib/slots";
import { findTopics, pickTopic, generateScript, toggleStep, setLightDay } from "../actions";
import ScriptEditor from "./ScriptEditor";

const LABEL: Record<string, string> = { shoot: "Shoot", edit: "Edit", caption: "Caption + cover", posted: "Posted (trial reel)", shorts: "Also on YouTube Shorts", numbers: "48 h numbers noted" };

export default async function Today({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await io();
  const { d } = await searchParams;
  const date = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayIST();
  const slot = slotFor(date);
  const post = await getOrCreatePost(date, slot.key);
  const light = post.status === "light";

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm opacity-70">{date} · {slot.name} · {slot.pillar}</p>
        <h1 className="text-3xl font-extrabold tracking-tight">{light ? "Light day. That counts." : post.topic ? post.topic.title : "Pick today's topic"}</h1>
        <p className="opacity-80">{slot.brief}</p>
      </header>

      <form action={setLightDay.bind(null, date, !light)}><button className="btn">{light ? "Back to a full day" : "Make it a light day"}</button></form>

      {!light && !post.topic && (
        <section className="space-y-3">
          <form action={findTopics.bind(null, date)}><button className="btn primary">{post.candidates.length ? "Find new topics" : "Find 3 topics"}</button></form>
          {post.candidates.map((c, i) => (
            <article key={i} className="rounded-xl border border-black/15 dark:border-white/15 p-4 space-y-2">
              <div className="flex justify-between gap-2"><h2 className="font-bold">{c.title}</h2><span className="tag">score {c.score}</span></div>
              <p className="text-sm">{c.angle}</p>
              <p className="text-sm opacity-70">{c.why}</p>
              {c.warn && <p className="text-sm text-amber-700 dark:text-amber-300">{c.warn}</p>}
              <div className="flex flex-wrap gap-2 text-sm">{c.sources.map((s) => <a key={s} href={s} target="_blank" rel="noreferrer" className="underline">source</a>)}</div>
              <form action={pickTopic.bind(null, date, i)}><button className="btn">Use this</button></form>
            </article>
          ))}
        </section>
      )}

      {!light && post.topic && !post.script && (
        <form action={generateScript.bind(null, date, undefined)}><button className="btn primary">Write script in my voice</button></form>
      )}

      {!light && post.script && <ScriptEditor key={JSON.stringify(post.script)} date={date} initial={post.script} />}

      {!light && post.script?.locked && (
        <section>
          <h2 className="font-bold mb-2">Script to posted</h2>
          <div className="flex flex-wrap gap-2">
            {STEPS.map((s) => (
              <form key={s} action={toggleStep.bind(null, date, s)}>
                <button aria-pressed={!!post.steps[s]} className={`btn ${post.steps[s] ? "done" : ""}`}>{post.steps[s] ? "✓ " : ""}{LABEL[s]}</button>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
