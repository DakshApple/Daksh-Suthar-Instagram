import { io } from "next/cache";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/slots";
import { PageHead, Kpi, Empty } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { addRoad, delRoad } from "../actions-more";

const GOAL = 1000;

export default async function Road() {
  await io();
  const { data, error } = await db().from("road_log").select("id,week_of,students,note").order("week_of", { ascending: true });
  if (error) throw new Error(error.message);
  const log = data ?? [];
  const last = log.at(-1), prev = log.at(-2);
  const now = last?.students ?? 0;
  const delta = last && prev ? last.students - prev.students : null;
  const w = 640, h = 160, pad = 24;
  const max = Math.max(GOAL, ...log.map((l) => l.students));
  const pts = log.map((l, i) => [pad + (log.length > 1 ? (i / (log.length - 1)) * (w - pad * 2) : (w - pad * 2) / 2), h - pad - (l.students / max) * (h - pad * 2)] as const);

  return (
    <div className="stack">
      <PageHead title="Road to 1,000" sub="Extuter's real student number, logged every Friday. The same bar goes on screen in the reel." />
      <div className="card stack">
        <div className="row between"><b style={{ fontSize: 28, fontFamily: "var(--font-display)" }}>{now.toLocaleString("en-IN")}</b><span className="muted">goal {GOAL.toLocaleString("en-IN")}</span></div>
        <div className="bar-track" style={{ height: 18 }} role="progressbar" aria-valuenow={now} aria-valuemin={0} aria-valuemax={GOAL}><div className="bar-fill" style={{ width: `${Math.min(100, (now / GOAL) * 100)}%`, height: "100%" }} /></div>
        <div className="grid-auto"><Kpi v={`${((now / GOAL) * 100).toFixed(1)}%`} l="of the way" /><Kpi v={String(Math.max(0, GOAL - now))} l="students to go" /><Kpi v={delta == null ? "n/a" : `${delta >= 0 ? "+" : ""}${delta}`} l="since last entry" /></div>
      </div>

      {log.length > 1 && (
        <div className="card scroll-x"><svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Students per week" style={{ minWidth: 360 }}>
          <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="var(--line)" />
          <polyline fill="none" stroke="var(--sage)" strokeWidth="3" points={pts.map((p) => p.join(",")).join(" ")} />
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="var(--esp)" />)}
        </svg></div>
      )}

      <form action={addRoad} className="card row" style={{ alignItems: "end" }}>
        <label className="label">Friday<input className="input" type="date" name="week_of" required defaultValue={todayIST()} /></label>
        <label className="label">Students<input className="input" type="number" name="students" required min={0} placeholder="205" style={{ width: 140 }} /></label>
        <label className="label" style={{ flex: "1 1 220px" }}>What we tried, what broke, what worked<input className="input" name="note" maxLength={500} /></label>
        <SubmitButton className="btn primary">Log it</SubmitButton>
      </form>

      {log.length === 0 ? <Empty>Nothing logged yet. Enter this Friday&apos;s real number.</Empty> : (
        <div className="stack">{[...log].reverse().map((l) => (
          <div key={l.id} className="card row between"><div><b>{l.students.toLocaleString("en-IN")}</b> <span className="muted small">week of {l.week_of}</span>{l.note && <div className="small">{l.note}</div>}</div><form action={delRoad}><input type="hidden" name="id" value={l.id} /><button className="btn sm danger">Remove</button></form></div>
        ))}</div>
      )}
    </div>
  );
}
