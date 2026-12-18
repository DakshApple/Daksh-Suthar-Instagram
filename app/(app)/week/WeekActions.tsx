"use client";
import { useState, useTransition } from "react";
import { planWeek, writeWeekScripts } from "../actions-more";

export default function WeekActions({ start }: { start: string }) {
  const [msg, setMsg] = useState("");
  const [pending, go] = useTransition();
  const run = (label: string, fn: () => Promise<{ date: string; ok: boolean; note?: string }[]>) => go(async () => {
    setMsg(`${label}...`);
    try { const r = await fn(); const bad = r.filter((x) => !x.ok); setMsg(bad.length ? `Done, but ${bad.length} failed: ${bad.map((b) => `${b.date} ${b.note ?? ""}`).join("; ")}` : "Done."); } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
  });
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row">
        <button className="btn primary" disabled={pending} onClick={() => run("Picking topics for the week", () => planWeek(start))}>Plan topics for the week</button>
        <button className="btn" disabled={pending} onClick={() => run("Writing scripts", () => writeWeekScripts(start))}>Write all scripts</button>
      </div>
      <p className="small muted" aria-live="polite">{msg || "Topics first (takes about a minute), then scripts. Days that already have a topic are kept."}</p>
    </div>
  );
}
