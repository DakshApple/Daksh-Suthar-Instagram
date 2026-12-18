import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Slot } from "./slots";
import type { NewsItem } from "./news";
import type { Candidate, Script } from "./db";

const SMART = process.env.SCRIPT_MODEL ?? "claude-sonnet-5-5";
const FAST = process.env.FAST_MODEL ?? "claude-haiku-5-5";
let c: Anthropic | null = null;
const api = () => (c ??= new Anthropic());

async function json<T>(model: string, system: string, user: string, schema: z.ZodType<T>, max = 2000): Promise<T> {
  const res = await api().messages.create({ model, max_tokens: max, system: system + "\nReturn only valid JSON, no markdown fences.", messages: [{ role: "user", content: user }] });
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim().replace(/^```(?:json)?|```$/g, "");
  return schema.parse(JSON.parse(text));
}

const RULES = `Hard rules: never claim clients, client results, revenue from clients or a team (Genartml has no paying clients right now). No age references. No hype words (insane, game-changer, revolutionary, unlock, 10x). Every fact comes from the provided sources or his_facts. If a fact is missing, write [fill: what is needed]. Simple enough for a stranger to get in one second, and useful.`;

const TopicsOut = z.object({ topics: z.array(z.object({ title: z.string(), angle: z.string(), why: z.string(), sources: z.array(z.string()), score: z.number().min(0).max(100) })).min(1).max(6) });

export async function pickTopics(slot: Slot, news: NewsItem[], facts: string[], ideas: string[], usedAngles: string[]): Promise<Candidate[]> {
  const sys = `You pick reel topics for Daksh, an Ahmedabad founder (Genartml AI services, Extuter JEE/NEET app, Evoluter UPSC). Slot: ${slot.name}. ${slot.brief}
Score 0-100 on: fits slot, simple for a stranger, useful, he has a real line to add, fresh, sendable. Return 5 topics as {topics:[{title,angle,why,sources,score}]}. "sources" are URLs from the provided news only (empty for build/founder slots). Never repeat these used angles: ${JSON.stringify(usedAngles.slice(-60))}. ${RULES}`;
  const user = slot.key === "ai"
    ? `news:\n${news.map((n, i) => `${i + 1}. ${n.title} (${n.link}) ${n.summary}`).join("\n")}\nhis_facts: ${JSON.stringify(facts)}`
    : `his_facts: ${JSON.stringify(facts)}\nideas: ${JSON.stringify(ideas)}\nUse only these facts and ideas. Do not invent events or numbers.`;
  const out = await json(FAST, sys, user, TopicsOut);
  const allowed = new Set(news.map((n) => n.link));
  return out.topics.map((t) => ({ ...t, sources: t.sources.filter((s) => allowed.has(s)) }));
}

const ScriptOut = z.object({ frame1: z.string(), hook: z.string(), point: z.string(), hisLine: z.string(), end: z.string(), caption: z.string(), hashtags: z.array(z.string()).max(5), broll: z.array(z.string()).max(6) });

export async function writeScript(slot: Slot, topic: Candidate, facts: string[], voiceSamples: string[], tweak?: string): Promise<Script> {
  const sys = `You write Instagram reel scripts for Daksh, founder of Genartml (AI services), Extuter (JEE/NEET app) and Evoluter (UPSC), based in Ahmedabad.
Voice: a founder telling a friend what happened this week. Calm, specific, a bit dry. Short sentences. Start mid-thought, no "hey guys". English with the Hindi words he'd actually use. Under 20 seconds.
Output JSON: {frame1 (on-screen hook, 6 words max, readable with sound off), hook (0-2s), point (2-12s), hisLine (12-16s, his own real line), end (one line, usually "send this to..."), caption (2-3 lines plus one ask), hashtags (3-5), broll (3-5 shots from his real work)}.
Tie to his own practice, e.g. every Genartml AI does one job and a human checks it. ${RULES}`;
  const user = `slot: ${slot.name} (${slot.pillar})\ntopic: ${JSON.stringify(topic)}\nhis_facts: ${JSON.stringify(facts)}\nvoice_samples: ${JSON.stringify(voiceSamples.slice(0, 8))}${tweak ? `\nrevise: ${tweak}` : ""}`;
  return json(SMART, sys, user, ScriptOut, 1500);
}

const HooksOut = z.object({ hooks: z.array(z.string()).min(3).max(8) });
/** Alternative frame-1 texts, 6 words or fewer, for testing statement vs question hooks. */
export async function hookIdeas(script: Script, topic: Candidate | null): Promise<string[]> {
  const sys = `You write on-screen hook text (frame 1) for Daksh's Instagram reels. Each hook is 6 words or fewer, readable with the sound off, specific, calm, no hype words (insane, game-changer, unlock, 10x), no age references, no claims of clients or client results. Give 3 statements, 2 questions and 1 number-led hook. Return {hooks:[...]}.`;
  const out = await json(FAST, sys, `current: ${script.frame1}\nscript: ${[script.hook, script.point, script.hisLine].join(" ")}\ntopic: ${topic?.title ?? ""}`, HooksOut, 600);
  return out.hooks.map((h) => h.trim()).filter((h) => h.split(/\s+/).length <= 6);
}
