import { median } from "./insights";

export type CReel = { id: string; creatorId: string; views: number | null };

/** views divided by that creator's own median views (needs 3+ reels). */
export function outlierMultiples(reels: CReel[]): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const r of reels) if (r.views != null) (by.get(r.creatorId) ?? by.set(r.creatorId, []).get(r.creatorId)!).push(r.views);
  const out = new Map<string, number>();
  for (const r of reels) {
    const v = by.get(r.creatorId) ?? [];
    const m = v.length >= 3 ? median(v) : null;
    if (r.views != null && m && m > 0) out.set(r.id, r.views / m);
  }
  return out;
}

export function guessHookType(text: string): "question" | "number" | "list" | "statement" {
  const t = text.trim();
  if (/\?\s*$/.test(t) || /^(why|how|what|would|do|did|is|are|can)\b/i.test(t)) return "question";
  if (/^\d+\s/.test(t) || /\b\d+\s+(things|ways|tools|rules|mistakes|reasons|steps)\b/i.test(t)) return "list";
  if (/\d/.test(t)) return "number";
  return "statement";
}
