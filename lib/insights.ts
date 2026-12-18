export type Row = {
  id: string; date: string; slot: string; format: string | null; hookType: string | null; lengthS: number | null;
  reach: number | null; views: number | null; shares: number | null; saves: number | null; likes: number | null; comments: number | null;
  avgWatchS: number | null; skipRate: number | null; follows: number | null; title: string;
};

const num = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

export const sendsPerReach = (r: Row) => (num(r.shares) && num(r.reach) && r.reach > 0 ? r.shares / r.reach : null);
/** Share of the reel the average viewer watched, 0 to 1. Needs the reel's length. */
export const pctWatched = (r: Row) => (num(r.avgWatchS) && num(r.lengthS) && r.lengthS > 0 ? Math.min(1, r.avgWatchS / r.lengthS) : null);

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export const lengthBucket = (s: number | null) => (s == null ? "unknown" : s <= 20 ? "under 20 s" : s <= 40 ? "20 to 40 s" : "over 40 s");

export type Group = { key: string; n: number; sends: number | null; watched: number | null; skip: number | null };

export function groupBy(rows: Row[], pick: (r: Row) => string | null): Group[] {
  const m = new Map<string, Row[]>();
  for (const r of rows) { const k = pick(r); if (!k) continue; (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return [...m].map(([key, rs]) => ({
    key, n: rs.length,
    sends: mean(rs.map(sendsPerReach).filter(num)),
    watched: mean(rs.map(pctWatched).filter(num)),
    skip: mean(rs.map((r) => r.skipRate).filter(num)),
  })).sort((a, b) => (b.sends ?? -1) - (a.sends ?? -1));
}

export type Reco = { kind: "keep" | "test" | "drop" | "wait"; text: string };
const MIN_N = 3;

/** Plain keep / test / drop lines. Says "not enough data" instead of guessing below MIN_N reels per group. */
export function recommend(rows: Row[]): Reco[] {
  const out: Reco[] = [];
  const measured = rows.filter((r) => sendsPerReach(r) != null);
  if (measured.length < MIN_N) return [{ kind: "wait", text: `Not enough data yet. ${measured.length} reel(s) have reach and shares logged; I need at least ${MIN_N}.` }];
  const dims: [string, (r: Row) => string | null][] = [["format", (r) => r.format], ["hook style", (r) => r.hookType], ["length", (r) => (r.lengthS == null ? null : lengthBucket(r.lengthS))]];
  for (const [name, pick] of dims) {
    const g = groupBy(measured, pick).filter((x) => x.sends != null);
    const big = g.filter((x) => x.n >= MIN_N);
    if (big.length >= 2) {
      const best = big[0], worst = big[big.length - 1];
      if ((best.sends ?? 0) > (worst.sends ?? 0) * 1.25) {
        out.push({ kind: "keep", text: `Keep ${name} "${best.key}": ${pct(best.sends)} sends per reach over ${best.n} reels.` });
        out.push({ kind: "drop", text: `Drop or rework ${name} "${worst.key}": ${pct(worst.sends)} sends per reach over ${worst.n} reels.` });
      }
    }
    for (const x of g.filter((y) => y.n < MIN_N)) out.push({ kind: "test", text: `Test more ${name} "${x.key}": only ${x.n} reel(s) so far, need ${MIN_N}.` });
  }
  return out.length ? out : [{ kind: "wait", text: "No clear difference between groups yet. Keep logging." }];
}
export const pct = (n: number | null, d = 1) => (n == null ? "n/a" : `${(n * 100).toFixed(d)}%`);
