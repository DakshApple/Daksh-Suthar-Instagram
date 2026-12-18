import "server-only";
import { db } from "./db";

/**
 * Official Instagram API client (Graph API). Needs a creator or business account and a long-lived token.
 * Env: IG_ACCESS_TOKEN, IG_USER_ID. Optional: IG_GRAPH_HOST (default graph.instagram.com), IG_GRAPH_VERSION (default v23.0).
 * Metric names follow Meta's media insights reference for REELS; Meta marks some as "in development", so each is requested on its own and failures are skipped.
 */
const host = () => process.env.IG_GRAPH_HOST ?? "graph.instagram.com";
const ver = () => process.env.IG_GRAPH_VERSION ?? "v23.0";
export const igConfigured = () => !!(process.env.IG_ACCESS_TOKEN && process.env.IG_USER_ID);

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const u = new URL(`https://${host()}/${ver()}/${path}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set("access_token", process.env.IG_ACCESS_TOKEN ?? "");
  const res = await fetch(u, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Instagram API ${res.status}: ${body?.error?.message ?? "request failed"}`);
  return body as T;
}

type Media = { id: string; caption?: string; permalink?: string; timestamp?: string; media_product_type?: string };
const METRICS = ["views", "reach", "likes", "comments", "saved", "shares", "reposts", "ig_reels_avg_watch_time", "reels_skip_rate", "total_interactions"] as const;

async function insightsFor(id: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  await Promise.all(METRICS.map(async (m) => {
    try {
      const r = await get<{ data: { name: string; values: { value: number }[] }[] }>(`${id}/insights`, { metric: m });
      const v = r.data?.[0]?.values?.[0]?.value;
      if (typeof v === "number") out[m] = v;
    } catch { /* metric unavailable for this media */ }
  }));
  return out;
}

const istDate = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(ts));

/** Pull metrics for recent reels and attach them to the post planned for the same IST date. Insights lag up to 48 h, so only reels older than 24 h are synced. */
export async function syncMyInsights(): Promise<{ matched: number; skipped: number }> {
  if (!igConfigured()) throw new Error("Instagram is not configured (IG_ACCESS_TOKEN, IG_USER_ID).");
  const list = await get<{ data: Media[] }>(`${process.env.IG_USER_ID}/media`, { fields: "id,caption,permalink,timestamp,media_product_type", limit: "30" });
  const d = db();
  let matched = 0, skipped = 0;
  for (const m of list.data ?? []) {
    if (m.media_product_type !== "REELS" || !m.timestamp || Date.now() - Date.parse(m.timestamp) < 24 * 3600_000) { skipped++; continue; }
    const date = istDate(m.timestamp);
    const { data: post } = await d.from("posts").select("id").eq("date", date).maybeSingle();
    if (!post) { skipped++; continue; }
    const x = await insightsFor(m.id);
    if (!Object.keys(x).length) { skipped++; continue; }
    await d.from("posts").update({ ig_media_id: m.id, status: "posted" }).eq("id", post.id);
    await d.from("metrics").upsert({
      post_id: post.id, views: x.views ?? null, reach: x.reach ?? null, likes: x.likes ?? null, comments: x.comments ?? null,
      saves: x.saved ?? null, shares: x.shares ?? null, reposts: x.reposts ?? null,
      avg_watch_s: x.ig_reels_avg_watch_time != null ? x.ig_reels_avg_watch_time / 1000 : null, // API returns milliseconds
      skip_rate: x.reels_skip_rate != null ? (x.reels_skip_rate > 1 ? x.reels_skip_rate / 100 : x.reels_skip_rate) : null,
      source: "instagram", pulled_at: new Date().toISOString(),
    });
    matched++;
  }
  return { matched, skipped };
}

type BD = { business_discovery?: { followers_count?: number; media?: { data: { id: string; caption?: string; like_count?: number; comments_count?: number; view_count?: number; permalink?: string; timestamp?: string; media_type?: string }[] } } };

/** Public reels of another business or creator account. The API gives views, likes and comments only. */
export async function syncCreator(handle: string, creatorId: string): Promise<number> {
  if (!igConfigured()) throw new Error("Instagram is not configured (IG_ACCESS_TOKEN, IG_USER_ID).");
  const clean = handle.replace(/^@/, "").trim();
  if (!/^[A-Za-z0-9._]{1,30}$/.test(clean)) throw new Error("Bad handle");
  const r = await get<BD>(`${process.env.IG_USER_ID}`, { fields: `business_discovery.username(${clean}){followers_count,media.limit(25){caption,like_count,comments_count,view_count,permalink,timestamp,media_type}}` });
  const items = r.business_discovery?.media?.data ?? [];
  const { guessHookType } = await import("./creators");
  const rows = items.filter((i) => i.permalink).map((i) => ({
    creator_id: creatorId, permalink: i.permalink!, caption: (i.caption ?? "").slice(0, 2000),
    hook_text: (i.caption ?? "").split("\n")[0].slice(0, 160), hook_type: guessHookType((i.caption ?? "").split("\n")[0]),
    views: i.view_count ?? null, likes: i.like_count ?? null, comments: i.comments_count ?? null,
    posted_on: i.timestamp ? istDate(i.timestamp) : null, source: "instagram" as const,
  }));
  if (rows.length) { const { error } = await db().from("creator_reels").upsert(rows, { onConflict: "creator_id,permalink" }); if (error) throw new Error(error.message); }
  return rows.length;
}
