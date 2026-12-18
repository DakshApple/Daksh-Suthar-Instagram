const STOP = new Set("a an the of to in on for and or is are was were be with this that it its you your my i we at by from as how what why when".split(" "));
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));

/** Jaccard overlap of word stems. Cheap stand-in for embeddings; good enough to catch repeated angles. */
export function similarity(a: string, b: string): number {
  const A = new Set(tokens(a)), B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let i = 0; for (const t of A) if (B.has(t)) i++;
  return i / (A.size + B.size - i);
}

export function maxSimilarity(text: string, used: string[]): { score: number; match?: string } {
  let best = { score: 0, match: undefined as string | undefined };
  for (const u of used) { const s = similarity(text, u); if (s > best.score) best = { score: s, match: u }; }
  return best;
}

export const BLOCK_AT = 0.6, WARN_AT = 0.4;
