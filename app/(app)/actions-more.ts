"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { setSetting } from "@/lib/settings";
import { planDates } from "@/lib/planner";
import { addDays } from "@/lib/slots";
import { generateScript } from "./actions";
import { syncMyInsights, syncCreator } from "@/lib/instagram";
import { guessHookType } from "@/lib/creators";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const req = (f: FormData, k: string, max = 500) => { const v = str(f, k, max); if (!v) throw new Error(`${k} is required`); return v; };
const int = (f: FormData, k: string, lo = 0, hi = 1e9) => { const v = str(f, k, 20); if (!v) return null; const n = Number(v.replace(/,/g, "")); if (!Number.isFinite(n) || n < lo || n > hi) throw new Error(`${k} out of range`); return Math.round(n); };
const dec = (f: FormData, k: string, lo = 0, hi = 1e9) => { const v = str(f, k, 20); if (!v) return null; const n = Number(v); if (!Number.isFinite(n) || n < lo || n > hi) throw new Error(`${k} out of range`); return n; };
const ok = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };

/* ---------- reel tags ---------- */
export async function saveMeta(form: FormData) {
  const id = req(form, "id", 64);
  const format = str(form, "format", 20) || null, hook = str(form, "hook_type", 20) || null;
  ok(await db().from("posts").update({ format, hook_type: hook, length_s: int(form, "length_s", 1, 600) }).eq("id", id));
  revalidatePath("/today"); revalidatePath("/insights");
}

/* ---------- insights ---------- */
export async function saveMetrics(form: FormData) {
  const post_id = req(form, "post_id", 64);
  const skip = dec(form, "skip_pct", 0, 100);
  ok(await db().from("metrics").upsert({
    post_id, views: int(form, "views"), reach: int(form, "reach"), likes: int(form, "likes"), comments: int(form, "comments"),
    saves: int(form, "saves"), shares: int(form, "shares"), reposts: int(form, "reposts"), follows: int(form, "follows", -1e6),
    avg_watch_s: dec(form, "avg_watch_s", 0, 3600), skip_rate: skip == null ? null : skip / 100, source: "manual", pulled_at: new Date().toISOString(),
  }));
  revalidatePath("/insights");
}
export async function syncInstagram() {
  await syncMyInsights();
  revalidatePath("/insights");
}

/* ---------- settings ---------- */
export async function saveSettings(form: FormData) {
  const target = int(form, "weeklyTarget", 1, 7) ?? 5;
  await setSetting("weeklyTarget", target);
  await setSetting("rules", { hype: form.get("hype") === "on", numbers: form.get("numbers") === "on" });
  const feeds = str(form, "feeds", 4000).split("\n").map((l) => l.trim()).filter(Boolean);
  const bad = feeds.find((u) => { try { return new URL(u).protocol !== "https:"; } catch { return true; } });
  if (bad) throw new Error(`Feed must be an https URL: ${bad.slice(0, 80)}`);
  await setSetting("feeds", feeds.slice(0, 20));
  const voice = str(form, "voiceSamples", 12000).split(/\n{2,}/).map((s) => s.trim()).filter(Boolean).slice(0, 20);
  await setSetting("voiceSamples", voice);
  revalidatePath("/settings");
}

/* ---------- library: bulk angles ---------- */
export async function importAngles(form: FormData) {
  const lines = str(form, "bulk", 20000).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 300);
  if (!lines.length) throw new Error("Paste at least one line");
  ok(await db().from("angles").insert(lines.map((text) => ({ text: text.slice(0, 300), source: "import" }))));
  revalidatePath("/library");
}

/* ---------- week planner ---------- */
const mustDate = (d: string) => { if (!DATE.test(d)) throw new Error("bad date"); return d; };
export async function planWeek(start: string) {
  mustDate(start);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const res = await planDates(dates, { autoPick: true });
  revalidatePath("/week"); revalidatePath("/today"); revalidatePath("/calendar");
  return res;
}
export async function writeWeekScripts(start: string) {
  mustDate(start);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const { data } = await db().from("posts").select("date,topic,script,status").in("date", dates);
  const todo = (data ?? []).filter((p) => p.topic && !p.script && p.status !== "light").map((p) => p.date as string);
  const res = await Promise.allSettled(todo.map((d) => generateScript(d)));
  revalidatePath("/week");
  return res.map((r, i) => ({ date: todo[i], ok: r.status === "fulfilled" }));
}

/* ---------- creators ---------- */
export async function addCreator(form: FormData) {
  const handle = req(form, "handle", 40).replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(handle)) throw new Error("Handle looks wrong");
  ok(await db().from("creators").upsert({ handle, note: str(form, "note", 300) || null }, { onConflict: "handle" }));
  revalidatePath("/creators");
}
export async function delCreator(form: FormData) { ok(await db().from("creators").delete().eq("id", req(form, "id", 64))); revalidatePath("/creators"); }
export async function addCreatorReel(form: FormData) {
  const hook = req(form, "hook_text", 200);
  ok(await db().from("creator_reels").insert({
    creator_id: req(form, "creator_id", 64), permalink: str(form, "permalink", 300) || null, hook_text: hook,
    hook_type: str(form, "hook_type", 20) || guessHookType(hook), format: str(form, "format", 20) || null, length_s: int(form, "length_s", 1, 900),
    views: int(form, "views"), likes: int(form, "likes"), comments: int(form, "comments"), posted_on: str(form, "posted_on", 10) || null, note: str(form, "note", 500) || null,
  }));
  revalidatePath("/creators");
}
export async function delCreatorReel(form: FormData) { ok(await db().from("creator_reels").delete().eq("id", req(form, "id", 64))); revalidatePath("/creators"); }
export async function syncCreators(): Promise<void> {
  const { data } = await db().from("creators").select("id,handle");
  let n = 0; const errs: string[] = [];
  for (const c of data ?? []) { try { n += await syncCreator(c.handle, c.id); } catch (e) { errs.push(`${c.handle}: ${e instanceof Error ? e.message : "failed"}`); } }
  revalidatePath("/creators");
  if (errs.length && !n) throw new Error(errs.join("; "));
}

/* ---------- road to 1,000 ---------- */
export async function addRoad(form: FormData) {
  const week_of = req(form, "week_of", 10); if (!DATE.test(week_of)) throw new Error("bad date");
  ok(await db().from("road_log").upsert({ week_of, students: int(form, "students", 0, 10_000_000) ?? 0, note: str(form, "note", 500) || null }, { onConflict: "week_of" }));
  revalidatePath("/road");
}
export async function delRoad(form: FormData) { ok(await db().from("road_log").delete().eq("id", req(form, "id", 64))); revalidatePath("/road"); }
