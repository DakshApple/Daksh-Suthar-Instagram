import Link from "next/link";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { slotFor, todayIST, addDays } from "@/lib/slots";
import { PageHead, Kpi } from "@/components/ui";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function Calendar() {
  await io();
  const today = todayIST();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
  const start = addDays(today, -dow - 21);
  const days = Array.from({ length: 35 }, (_, i) => addDays(start, i));
  const [{ data }, first, settings] = await Promise.all([db().from("posts").select("date,status").gte("date", days[0]).lte("date", days[34]), db().from("posts").select("date").order("date", { ascending: true }).limit(1), getSettings()]);
  const since = first.data?.[0]?.date as string | undefined; // days before the first logged day are not "missed"
  const st = new Map((data ?? []).map((p) => [p.date as string, p.status as string]));
  const weekStart = addDays(today, -dow);
  const thisWeek = days.filter((d) => d >= weekStart && d <= addDays(weekStart, 6));
  const posted = thisWeek.filter((d) => st.get(d) === "posted").length;
  const light = thisWeek.filter((d) => st.get(d) === "light").length;
  let streak = 0;
  for (let w = 0; w < 4; w++) { const s = addDays(weekStart, -7 * (w + 1)); const n = days.filter((d) => d >= s && d <= addDays(s, 6) && st.get(d) === "posted").length; if (n >= settings.weeklyTarget) streak++; else break; }

  return (
    <div className="stack">
      <PageHead title="Calendar" sub="Five weeks. Missed days show plainly, without guilt." />
      <div className="grid-auto"><Kpi v={`${posted} of ${settings.weeklyTarget}`} l="posted this week" /><Kpi v={String(light)} l="light days this week" /><Kpi v={String(streak)} l="weeks in a row on target" /></div>
      <div className="scroll-x"><div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(78px, 1fr))", gap: 6, minWidth: 560 }}>
        {DOW.map((d) => <div key={d} className="small muted" style={{ fontWeight: 700, padding: "0 4px" }}>{d}</div>)}
        {days.map((d) => {
          const s = st.get(d); const slot = slotFor(d); const past = d < today;
          const before = !since || d < since;
          const label = before && !s ? "no record" : s === "planned" && past ? "missed" : s ?? (past && !slot.light ? "missed" : "planned");
          const miss = label === "missed";
          return (
            <Link key={d} href={`/today?d=${d}`} className="card" style={{ padding: 8, minHeight: 86, textDecoration: "none", color: "inherit", borderColor: d === today ? "var(--sage)" : undefined, borderWidth: d === today ? 2 : 1, background: miss ? "var(--warn-bg)" : undefined }}>
              <div className="small muted" style={{ fontWeight: 700 }}>{d.slice(8)}</div>
              <div className={`badge ${slot.key === "ai" ? "dark" : slot.key === "build" ? "" : "plain"}`} style={{ marginTop: 4, whiteSpace: "normal", borderRadius: 6, fontSize: 11 }}>{slot.name}</div>
              <div className="small muted" style={{ marginTop: 4 }}>{label}</div>
            </Link>
          );
        })}
      </div></div>
    </div>
  );
}
