"use client";
import { useState, useTransition } from "react";
import { saveScript, checkOnly, generateScript, editPromptFor } from "../actions";
import type { Script } from "@/lib/db";
import type { Issue } from "@/lib/guardrails";

const FIELDS: [keyof Script, string, number][] = [["frame1", "Frame 1 text (6 words max)", 1], ["hook", "Hook (0 to 2 s)", 2], ["point", "Point (2 to 12 s)", 3], ["hisLine", "Your line (12 to 16 s)", 3], ["end", "End", 2], ["caption", "Caption", 4]];

export default function ScriptEditor({ date, initial }: { date: string; initial: Script }) {
  const [s, setS] = useState<Script>(initial);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [tweak, setTweak] = useState("");
  const [pending, start] = useTransition();
  const locked = !!s.locked;
  const upd = (k: keyof Script, v: string) => { setS({ ...s, [k]: v }); };

  const run = (fn: () => Promise<void>) => start(async () => { setMsg(""); try { await fn(); } catch (e) { setMsg(e instanceof Error ? e.message : "Something failed"); } });
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); setMsg("Copied"); } catch { setMsg("Copy failed, select the text manually"); } };

  return (
    <section className="space-y-3">
      <div className="grid gap-3">
        {FIELDS.map(([k, label, rows]) => (
          <label key={k} className="block text-sm font-medium">{label}
            <textarea disabled={locked} rows={rows} value={String(s[k] ?? "")} onChange={(e) => upd(k, e.target.value)} className="mt-1 w-full rounded-lg border border-black/20 dark:border-white/20 bg-transparent p-2 text-base disabled:opacity-60" />
          </label>
        ))}
        <label className="block text-sm font-medium">Hashtags (comma separated)
          <input disabled={locked} value={s.hashtags.join(", ")} onChange={(e) => setS({ ...s, hashtags: e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 5) })} className="mt-1 w-full rounded-lg border border-black/20 dark:border-white/20 bg-transparent p-2 text-base disabled:opacity-60" />
        </label>
        <div className="text-sm"><b>B-roll shots:</b> {s.broll.join(" · ") || "none"}</div>
      </div>
      {issues.length > 0 && (
        <ul role="alert" className="rounded-lg bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-200 p-3 text-sm space-y-1">
          {issues.map((i, n) => <li key={n}>{i.message}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <button disabled={pending || locked} className="btn" onClick={() => run(async () => setIssues(await checkOnly(date, s)))}>Check</button>
        {!locked && <button disabled={pending} className="btn primary" onClick={() => run(async () => { const r = await saveScript(date, s, true); setIssues(r.issues); if (r.ok) setS({ ...s, locked: true }); })}>Lock script</button>}
        {locked && <button disabled={pending} className="btn" onClick={() => run(async () => { const r = await saveScript(date, { ...s, locked: false }, false); setIssues(r.issues); setS({ ...s, locked: false }); setPrompt(null); })}>Unlock</button>}
        {!locked && <button disabled={pending} className="btn" onClick={() => run(async () => { await saveScript(date, s, false); setMsg("Saved"); })}>Save draft</button>}
        <button disabled={pending} className="btn" onClick={() => copy([s.frame1, s.hook, s.point, s.hisLine, s.end].join("\n"))}>Copy script</button>
        <button disabled={pending} className="btn" onClick={() => copy(`${s.caption}\n\n${s.hashtags.join(" ")}`)}>Copy caption</button>
      </div>
      {!locked && (
        <div className="flex flex-wrap gap-2 items-center">
          <input aria-label="How should it change" value={tweak} onChange={(e) => setTweak(e.target.value)} placeholder="Shorter, more Hinglish, softer hook..." className="flex-1 min-w-48 rounded-lg border border-black/20 dark:border-white/20 bg-transparent p-2 text-base" />
          <button disabled={pending} className="btn" onClick={() => run(async () => { await generateScript(date, tweak || undefined); location.reload(); })}>Regenerate</button>
        </div>
      )}
      {locked && (
        <div className="space-y-2">
          <button disabled={pending} className="btn" onClick={() => run(async () => setPrompt(await editPromptFor(date)))}>Build edit prompt</button>
          {prompt && <div><button className="btn" onClick={() => copy(prompt)}>Copy edit prompt</button><pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[#221a14] text-[#efe6d8] p-3 text-xs">{prompt}</pre></div>}
        </div>
      )}
      <p aria-live="polite" className="text-sm opacity-70 min-h-5">{pending ? "Working..." : msg}</p>
    </section>
  );
}
