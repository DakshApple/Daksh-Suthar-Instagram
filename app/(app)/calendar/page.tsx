import { io } from "next/cache";
import Link from "next/link";
import { db } from "@/lib/db";
import { slotFor, todayIST, addDays } from "@/lib/slots";

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function Calendar() {
  await io();
  const today = todayIST();
  const dow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
  const start = addDays(today, -dow - 7 * 2);
  const days = Array.from({ length: 35 }, (_, i) => addDays(start, i));
  const { data } = await db().from("posts").select("date,status").gte("date", days[0]).lte("date", days[34]);
  const st = new Map((data ?? []).map((p) => [p.date as string, p.status as string]));
  const week = days.slice(0, 35).reduce<string[][]>((a, d, i) => (i % 7 ? a[a.length - 1].push(d) : a.push([d]), a), []);
  const posted = days.filter((d) => st.get(d) === "posted" && d > addDays(today, -7)).length;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Calendar</h1>
      <p className="opacity-80">{posted} posted in the last 7 days. Target is 5; light days count as on track.</p>
      <div className="overflow-x-auto"><div className="grid grid-cols-7 gap-1.5 min-w-[560px]">
        {DOW.map((d) => <div key={d} className="text-xs font-bold opacity-60 px-1">{d}</div>)}
        {week.flat().map((d) => {
          const s = st.get(d); const slot = slotFor(d); const past = d < today;
          const label = s ?? (past ? "missed" : "planned");
          return (
            <Link key={d} href={`/today?d=${d}`} className={`rounded-lg border p-1.5 min-h-20 text-xs ${d === today ? "border-2 border-[#8a9a7e]" : "border-black/15 dark:border-white/15"} ${label === "missed" ? "bg-red-100 dark:bg-red-950" : ""}`}>
              <div className="opacity-60 font-bold">{d.slice(8)}</div>
              <div className={`mt-1 rounded px-1 py-0.5 font-semibold ${slot.key === "ai" ? "bg-[#3d2b1f] text-[#efe6d8]" : slot.key === "build" ? "bg-[#e3e9dc] text-[#4f6044]" : "bg-black/10 dark:bg-white/15"}`}>{slot.name}</div>
              <div className="opacity-70 mt-1">{label}</div>
            </Link>
          );
        })}
      </div></div>
    </div>
  );
}
