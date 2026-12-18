"use client";
import { useState } from "react";

export type ShootItem = { date: string; day: string; frame1: string; spoken: string; broll: string[] };

export default function ShootSheet({ items }: { items: ShootItem[] }) {
  const [msg, setMsg] = useState("");
  const shots = [...new Set(items.flatMap((i) => i.broll.map((b) => b.trim().toLowerCase())))];
  const text = [`SUNDAY SHOOT (${items.length} reels)`, "", "B-ROLL, shoot all of these first:", ...shots.map((s) => `[ ] ${s}`), "", "TALKING TO CAMERA, in order:", ...items.map((i, n) => `${n + 1}. ${i.day} | on screen: ${i.frame1}\n   ${i.spoken}`)].join("\n");
  return (
    <section className="card stack" aria-label="Shoot sheet">
      <div className="row between"><h2 className="h2" style={{ margin: 0 }}>Shoot sheet</h2><button className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg("Copied"); } catch { setMsg("Copy blocked"); } }}>Copy sheet</button></div>
      <p className="small muted" style={{ margin: 0 }}>Locked scripts only. One 90-minute session: b-roll first, then every talking take in one spot with the same light.</p>
      <div><b>B-roll ({shots.length})</b><ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{shots.map((s) => <li key={s}>{s}</li>)}</ul></div>
      <div><b>Talking takes ({items.length})</b>{items.map((i) => <p key={i.date} style={{ margin: "6px 0 0" }}><span className="badge plain">{i.day}</span> <b>{i.frame1}</b><br /><span className="small muted">{i.spoken}</span></p>)}</div>
      <span className="small muted" aria-live="polite">{msg}</span>
    </section>
  );
}
