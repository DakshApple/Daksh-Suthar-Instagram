"use client";
import { useMemo, useState, useTransition } from "react";
import { saveScript, generateScript, editPromptFor, hookIdeas } from "../actions";
import { checkScript, type Rules } from "@/lib/guardrails";
import type { Script } from "@/lib/db";

const FIELDS: [keyof Script, string, number, string][] = [
  ["frame1", "Frame 1 text", 1, "On screen from the first frame. 6 words or fewer."],
  ["hook", "Hook, 0 to 2 s", 2, "The first thing you say. Start mid-thought."],
  ["point", "Point, 2 to 12 s", 3, "One idea, plain words."],
  ["hisLine", "Your line, 12 to 16 s", 3, "A real thing from your own work. Fill every [fill: ...] blank."],
  ["end", "End", 2, "One line. Usually: send this to someone who..."],
  ["caption", "Caption", 4, "2 to 3 lines and one ask."],
];

export default function ScriptEditor({ date, initial, numbers, rules }: { date: string; initial: Script; numbers: string[]; rules: Rules }) {
  const [s, setS] = useState<Script>(initial);
  const [tweak, setTweak] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [hooks, setHooks] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const locked = !!s.locked;
  const issues = useMemo(() => checkScript(s, numbers, rules), [s, numbers, rules]);
  const secs = Math.round(([s.hook, s.point, s.hisLine, s.end].join(" ").split(/\s+/).filter(Boolean).length / 2.6));

  const run = (fn: () => Promise<void>) => start(async () => { setMsg(""); try { await fn(); } catch (e) { setMsg(e instanceof Error ? e.message : "Something failed"); } });
  const copy = async (t: string, what: string) => { try { await navigator.clipboard.writeText(t); setMsg(`${what} copied`); } catch { setMsg("Copy blocked by the browser. Select the text and copy it."); } };

  return (
    <section className="stack" aria-label="Script">
      <div className="row between">
        <h2 className="h2" style={{ margin: 0 }}>Script</h2>
        <div className="row"><span className="badge plain">about {secs} s spoken</span>{locked ? <span className="badge">Locked</span> : <span className="badge amber">Draft</span>}</div>
      </div>
      <div className="card stack">
        {FIELDS.map(([k, label, rows, help]) => (
          <label key={k} className="label">{label}
            <textarea className="input" disabled={locked} rows={rows} value={String(s[k] ?? "")} onChange={(e) => setS({ ...s, [k]: e.target.value })} style={{ color: "var(--ink)" }} />
            <span style={{ fontWeight: 400 }}>{help}</span>
          </label>
        ))}
        {!locked && (
          <div className="stack" style={{ gap: 8 }}>
            <div><button type="button" className="btn sm sage" disabled={pending} onClick={() => run(async () => setHooks(await hookIdeas(date, s)))}>Suggest 6 hooks for frame 1</button></div>
            {hooks.length > 0 && <div className="row">{hooks.map((h) => <button key={h} type="button" className="btn sm" onClick={() => setS({ ...s, frame1: h })}>{h}</button>)}</div>}
          </div>
        )}
        <label className="label">Hashtags, comma separated
          <input className="input" disabled={locked} value={s.hashtags.join(", ")} onChange={(e) => setS({ ...s, hashtags: e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 5) })} />
        </label>
        {s.broll.length > 0 && <p className="small"><b>B-roll shots:</b> {s.broll.join(" · ")}</p>}
      </div>

      <div aria-live="polite">
        {issues.length > 0 ? (
          <ul className="alert warn" style={{ margin: 0, paddingLeft: 28 }}>{issues.map((i, n) => <li key={n}>{i.message}</li>)}</ul>
        ) : <div className="alert ok">Guardrails clear. No client claims, no age angle, every number traced.</div>}
      </div>

      <div className="row">
        {!locked && <button className="btn primary" disabled={pending || issues.length > 0} onClick={() => run(async () => { const r = await saveScript(date, s, true); if (r.ok) setS({ ...s, locked: true }); else setMsg(r.issues.map((i) => i.message).join(" ")); })}>Lock script</button>}
        {!locked && <button className="btn" disabled={pending} onClick={() => run(async () => { await saveScript(date, s, false); setMsg("Draft saved"); })}>Save draft</button>}
        {locked && <button className="btn" disabled={pending} onClick={() => run(async () => { await saveScript(date, { ...s, locked: false }, false); setS({ ...s, locked: false }); setPrompt(null); })}>Unlock to edit</button>}
        <button className="btn" onClick={() => copy([s.frame1, s.hook, s.point, s.hisLine, s.end].join("\n"), "Script")}>Copy script</button>
        <button className="btn" onClick={() => copy(`${s.caption}\n\n${s.hashtags.join(" ")}`, "Caption")}>Copy caption</button>
      </div>

      {!locked && (
        <div className="row" style={{ alignItems: "stretch" }}>
          <input className="input" aria-label="How should the script change" value={tweak} onChange={(e) => setTweak(e.target.value)} placeholder="Shorter, more Hinglish, softer hook..." style={{ flex: "1 1 240px" }} />
          <button className="btn" disabled={pending} onClick={() => run(async () => { await generateScript(date, tweak || undefined); location.reload(); })}>Regenerate</button>
        </div>
      )}

      {locked && (
        <div className="stack">
          <div className="row"><button className="btn sage" disabled={pending} onClick={() => run(async () => setPrompt(await editPromptFor(date)))}>Build edit prompt</button>{prompt && <button className="btn" onClick={() => copy(prompt, "Edit prompt")}>Copy edit prompt</button>}</div>
          {prompt && <pre className="code">{prompt}</pre>}
        </div>
      )}
      <p className="small muted" aria-live="polite" style={{ minHeight: 20 }}>{pending ? "Working..." : msg}</p>
    </section>
  );
}
