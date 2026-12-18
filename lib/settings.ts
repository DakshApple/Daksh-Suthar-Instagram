import "server-only";
import { db } from "./db";
import { DEFAULT_RULES, type Rules } from "./guardrails";
import { DEFAULT_FEEDS } from "./news";

export type Settings = { weeklyTarget: number; rules: Rules; feeds: string[]; voiceSamples: string[] };
export const DEFAULTS: Settings = { weeklyTarget: 5, rules: DEFAULT_RULES, feeds: DEFAULT_FEEDS, voiceSamples: [] };

export async function getSettings(): Promise<Settings> {
  const { data, error } = await db().from("settings").select("key,value");
  if (error) throw new Error(error.message);
  const m = Object.fromEntries((data ?? []).map((r) => [r.key as string, r.value]));
  return {
    weeklyTarget: typeof m.weeklyTarget === "number" ? m.weeklyTarget : DEFAULTS.weeklyTarget,
    rules: { ...DEFAULT_RULES, ...(m.rules ?? {}) },
    feeds: Array.isArray(m.feeds) && m.feeds.length ? m.feeds : DEFAULTS.feeds,
    voiceSamples: Array.isArray(m.voiceSamples) ? m.voiceSamples : [],
  };
}
export async function setSetting(key: keyof Settings, value: unknown) {
  const { error } = await db().from("settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
