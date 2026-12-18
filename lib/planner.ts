import "server-only";
import { db, getOrCreatePost, type Candidate } from "./db";
import { getSettings } from "./settings";
import { fetchNews, type NewsItem } from "./news";
import { pickTopics } from "./ai";
import { maxSimilarity, BLOCK_AT, WARN_AT } from "./similarity";
import { slotFor, type Slot } from "./slots";

export type Ctx = Awaited<ReturnType<typeof loadContext>>;

export async function rows<T>(p: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const r = await p; if (r.error) throw new Error(r.error.message); return r.data ?? [];
}

export async function loadContext() {
  const d = db();
  const [facts, angles, ideas, settings] = await Promise.all([
    rows<{ text: string }>(d.from("facts").select("text")),
    rows<{ text: string }>(d.from("angles").select("text").order("created_at")),
    rows<{ raw_text: string }>(d.from("ideas").select("raw_text").in("status", ["raw", "scheduled"]).limit(30)),
    getSettings(),
  ]);
  return { facts: facts.map((f) => f.text), angles: angles.map((a) => a.text), ideas: ideas.map((i) => i.raw_text), settings };
}

/** Top 3 candidates for a slot, never similar to a used angle (or to `extraUsed`, e.g. topics already picked this week). */
export async function buildCandidates(slot: Slot, ctx: Ctx, news: NewsItem[], extraUsed: string[] = []): Promise<Candidate[]> {
  if (slot.key === "ai" && !news.length) throw new Error("No news fetched. Check the feeds in Settings.");
  const used = [...ctx.angles, ...extraUsed];
  const raw = await pickTopics(slot, news, ctx.facts, ctx.ideas, used);
  return raw.flatMap((t) => {
    const sim = maxSimilarity(`${t.title} ${t.angle}`, used);
    if (sim.score >= BLOCK_AT) return [];
    return [{ ...t, warn: sim.score >= WARN_AT ? `Similar to "${sim.match}"` : undefined }];
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

export async function newsFor(ctx: Ctx) { return fetchNews(36, ctx.settings.feeds); }

/** Fill candidates (and optionally pick the top one) for each date. Sequential so picks don't repeat each other. */
export async function planDates(dates: string[], opts: { autoPick: boolean }): Promise<{ date: string; ok: boolean; note?: string }[]> {
  const ctx = await loadContext();
  let news: NewsItem[] | null = null;
  const picked: string[] = [];
  const out: { date: string; ok: boolean; note?: string }[] = [];
  for (const date of dates) {
    const slot = slotFor(date);
    try {
      const post = await getOrCreatePost(date, slot.key);
      if (post.status === "light" || (slot.light && !post.topic)) { out.push({ date, ok: true, note: "light day" }); continue; }
      if (post.topic) { if (post.topic) picked.push(`${post.topic.title}: ${post.topic.angle}`); out.push({ date, ok: true, note: "kept" }); continue; }
      if (slot.key === "ai") news ??= await newsFor(ctx);
      const cands = await buildCandidates(slot, ctx, news ?? [], picked);
      if (!cands.length) { out.push({ date, ok: false, note: "all topics repeated used angles" }); continue; }
      const topic = opts.autoPick ? cands[0] : null;
      if (topic) picked.push(`${topic.title}: ${topic.angle}`);
      const { error } = await db().from("posts").update({ candidates: cands, ...(topic ? { topic } : {}) }).eq("id", post.id);
      if (error) throw new Error(error.message);
      out.push({ date, ok: true });
    } catch (e) { out.push({ date, ok: false, note: e instanceof Error ? e.message : "failed" }); }
  }
  return out;
}
