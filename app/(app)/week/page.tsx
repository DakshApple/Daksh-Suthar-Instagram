import Link from "next/link";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { slotFor, todayIST, addDays } from "@/lib/slots";
import { PageHead } from "@/components/ui";
import WeekActions from "./WeekActions";
import ShootSheet, { type ShootItem } from "./ShootSheet";

export const maxDuration = 300;
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function Week({ searchParams }: { searchParams: Promise<{ start?: string }> }) {
  await io();
  const { start: qs } = await searchParams;
  const today = todayIST();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
  const start = qs && /^\d{4}-\d{2}-\d{2}$/.test(qs) ? qs : addDays(today, 7 - dow); // next Monday
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const { data } = await db().from("posts").select("date,status,topic,script,candidates").in("date", days);
  const by = new Map((data ?? []).map((p) => [p.date as string, p]));

  const locked: ShootItem[] = days.flatMap((d, i) => { const p = by.get(d); return p?.script?.locked ? [{ date: d, day: `${DOW[i]} ${d.slice(5)}`, frame1: p.script.frame1, spoken: [p.script.hook, p.script.point, p.script.hisLine, p.script.end].join(" "), broll: p.script.broll ?? [] }] : []; });

  return (
    <div className="stack">
      <PageHead title="Plan the week" sub="Do this on Sunday. Topics for every day, then scripts, then one batch shoot." actions={<><Link className="btn sm" href={`/week?start=${addDays(start, -7)}`}>← Earlier</Link><Link className="btn sm" href={`/week?start=${addDays(start, 7)}`}>Later →</Link></>} />
      <p className="badge plain" style={{ width: "fit-content" }}>Week of {start}</p>
      <WeekActions start={start} />
      {locked.length > 0 && <ShootSheet items={locked} />}
      <div className="stack">
        {days.map((d, i) => {
          const slot = slotFor(d), p = by.get(d);
          const light = p?.status === "light" || slot.light;
          const state = p?.script?.locked ? "script locked" : p?.script ? "script draft" : p?.topic ? "topic picked" : p?.candidates?.length ? "has options" : "empty";
          return (
            <Link key={d} href={`/today?d=${d}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="row between">
                <div><b>{DOW[i]} {d.slice(5)}</b> <span className="badge dark" style={{ marginLeft: 6 }}>{slot.name}</span></div>
                <span className={`badge ${light && !p?.topic ? "plain" : p?.script?.locked ? "" : "amber"}`}>{light && !p?.topic ? "light day" : state}</span>
              </div>
              {p?.topic ? <p style={{ margin: "8px 0 0" }}>{p.topic.title}</p> : <p className="small muted" style={{ margin: "8px 0 0" }}>{slot.brief}</p>}
              {p?.script?.frame1 && <p className="small" style={{ margin: "6px 0 0" }}><b>Frame 1:</b> {p.script.frame1}</p>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
