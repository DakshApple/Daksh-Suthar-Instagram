export type Issue = { rule: "client-claim" | "age" | "hype" | "blank" | "frame1" | "number"; message: string };

const CLIENT = /\b(my|our|a|one of (my|our)) clients?\b|\bclient (results?|asked|told|said|saw)\b|\bpaying (clients?|customers?)\b|\bour team of\b|\bmy team of\b|\bcustomers? (are|is) (using|paying)\b/i;
const AGE = /\b(i'?m|i am|at|aged?|when i was|since i was) (1[0-9]|2[0-4])\b|\b(young|teen(age)?|teenager|kid|dropout|dropped out)\b|\b\d{2}[- ]year[- ]old\b/i;
const HYPE = /\b(insane|game[- ]?changer|revolutionary|unlock(s|ed|ing)?|10x|mind[- ]?blowing|crazy)\b/i;

export type ScriptText = { frame1: string; hook: string; point: string; hisLine: string; end: string; caption?: string };

/** Pure checks. `allowedNumbers` are numbers present in sources or the facts table. */
export type Rules = { hype: boolean; numbers: boolean };
export const DEFAULT_RULES: Rules = { hype: true, numbers: true };

/** Client claims, age angle, frame-1 length and blanks are always enforced. Hype and number checks can be switched off in Settings. */
export function checkScript(s: ScriptText, allowedNumbers: string[] = [], rules: Rules = DEFAULT_RULES): Issue[] {
  const issues: Issue[] = [];
  const all = [s.frame1, s.hook, s.point, s.hisLine, s.end, s.caption ?? ""].join("\n");
  if (CLIENT.test(all)) issues.push({ rule: "client-claim", message: "Implies clients, client results or a team. Genartml has no paying clients right now." });
  if (AGE.test(all)) issues.push({ rule: "age", message: "Age angle found. Remove it." });
  const h = rules.hype ? all.match(HYPE) : null;
  if (h) issues.push({ rule: "hype", message: `Hype word: "${h[0]}".` });
  if (s.frame1.trim().split(/\s+/).filter(Boolean).length > 6) issues.push({ rule: "frame1", message: "Frame-1 text must be 6 words or fewer." });
  const blanks = all.match(/\[fill:[^\]]*\]/gi);
  if (blanks) issues.push({ rule: "blank", message: `${blanks.length} blank(s) to fill with a real fact.` });
  const nums = (all.replace(/\[fill:[^\]]*\]/gi, "").match(/\d[\d,.]*/g) ?? []).map(norm);
  const ok = new Set(allowedNumbers.map(norm));
  if (rules.numbers) for (const n of nums) if (n && !ok.has(n)) { issues.push({ rule: "number", message: `Number "${n}" is not in a source or your facts.` }); break; }
  return issues;
}

const norm = (n: string) => n.replace(/[,.]+$/, "").replace(/,/g, "");

export function extractNumbers(texts: string[]): string[] {
  return texts.flatMap((t) => t.match(/\d[\d,.]*/g) ?? []).map(norm);
}

export const isLockable = (issues: Issue[]) => issues.length === 0;
