"use server";
import { revalidatePath } from "next/cache";
import { db, getOrCreatePost, STEPS, type Candidate, type Script } from "@/lib/db";
import { slotFor } from "@/lib/slots";
import { writeScript, hookIdeas as hookIdeasAi } from "@/lib/ai";
import { loadContext, buildCandidates, newsFor, rows } from "@/lib/planner";
import { checkScript, extractNumbers, isLockable } from "@/lib/guardrails";
import { buildEditPrompt } from "@/lib/editPrompt";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const must = (date: string) => { if (!DATE.test(date)) throw new Error("bad date"); return date; };
const context = loadContext;

export async function findTopics(date: string) {
  must(date);
  const slot = slotFor(date);
  const post = await getOrCreatePost(date, slot.key);
  const ctx = await context();
  const cands = await buildCandidates(slot, ctx, slot.key === "ai" ? await newsFor(ctx) : []);
  await db().from("posts").update({ candidates: cands }).eq("id", post.id);
  revalidatePath("/today");
}

export async function pickTopic(date: string, index: number) {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  if (index < 0) { await db().from("posts").update({ topic: null, script: null }).eq("id", post.id); revalidatePath("/today"); return; }
  const topic = post.candidates[index];
  if (!topic) throw new Error("No such topic");
  await db().from("posts").update({ topic, script: null }).eq("id", post.id);
  revalidatePath("/today");
}

export async function generateScript(date: string, tweak?: string) {
  must(date);
  const slot = slotFor(date);
  const post = await getOrCreatePost(date, slot.key);
  if (!post.topic) throw new Error("Pick a topic first");
  const ctx = await context();
  const samples = await rows<{ script: Script }>(db().from("posts").select("script").eq("status", "posted").not("script", "is", null).order("date", { ascending: false }).limit(8));
  const voice = [...ctx.settings.voiceSamples, ...samples.map((s) => [s.script.hook, s.script.point, s.script.hisLine].join(" "))];
  const script = await writeScript(slot, post.topic, ctx.facts, voice, tweak);
  await db().from("posts").update({ script: { ...script, locked: false } }).eq("id", post.id);
  revalidatePath("/today");
}

async function allowed(topic: Candidate | null) {
  const ctx = await context();
  return { numbers: extractNumbers([...ctx.facts, topic?.title ?? "", topic?.angle ?? "", topic?.why ?? ""]), rules: ctx.settings.rules };
}

export async function saveScript(date: string, script: Script, lock: boolean) {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  const clean: Script = { ...script, hashtags: script.hashtags.slice(0, 5), broll: script.broll.slice(0, 6), locked: false };
  const a = await allowed(post.topic);
  const issues = checkScript(clean, a.numbers, a.rules);
  if (lock && !isLockable(issues)) return { ok: false as const, issues };
  clean.locked = lock;
  await db().from("posts").update({ script: clean, status: lock && post.status === "planned" ? "scripted" : post.status }).eq("id", post.id);
  revalidatePath("/today");
  return { ok: true as const, issues };
}

export async function checkOnly(date: string, script: Script) {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  const a = await allowed(post.topic);
  return checkScript(script, a.numbers, a.rules);
}

export async function toggleStep(date: string, step: string) {
  must(date);
  if (!(STEPS as readonly string[]).includes(step)) throw new Error("bad step");
  const post = await getOrCreatePost(date, slotFor(date).key);
  const steps = { ...post.steps, [step]: !post.steps[step] };
  const status = steps.posted ? "posted" : steps.edit ? "edited" : steps.shoot ? "shot" : post.script?.locked ? "scripted" : "planned";
  await db().from("posts").update({ steps, status }).eq("id", post.id);
  if (step === "posted" && steps.posted && post.topic) {
    const text = `${post.topic.title}: ${post.topic.angle}`;
    await db().from("angles").insert({ text, source: "posted", used_on: date });
  }
  if (step === "posted" && !steps.posted) await db().from("angles").delete().eq("source", "posted").eq("used_on", date);
  revalidatePath("/today"); revalidatePath("/calendar");
}

export async function setLightDay(date: string, on: boolean) {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  await db().from("posts").update({ status: on ? "light" : "planned" }).eq("id", post.id);
  revalidatePath("/today"); revalidatePath("/calendar");
}

export async function editPromptFor(date: string) {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  if (!post.script?.locked) return null;
  return buildEditPrompt(post.script, (await allowed(post.topic)).numbers);
}

const text = (v: FormDataEntryValue | null, max = 500) => { const s = String(v ?? "").trim(); if (!s) throw new Error("empty"); return s.slice(0, max); };

export async function addIdea(form: FormData) { await db().from("ideas").insert({ raw_text: text(form.get("text"), 1000) }); revalidatePath("/ideas"); }
export async function killIdea(form: FormData) { await db().from("ideas").update({ status: "killed" }).eq("id", text(form.get("id"), 64)); revalidatePath("/ideas"); }
export async function addFact(form: FormData) { await db().from("facts").insert({ text: text(form.get("text")), venture: String(form.get("venture") ?? "") || null }); revalidatePath("/library"); }
export async function delFact(form: FormData) { await db().from("facts").delete().eq("id", text(form.get("id"), 64)); revalidatePath("/library"); }
export async function addAngle(form: FormData) { await db().from("angles").insert({ text: text(form.get("text")) }); revalidatePath("/library"); }
export async function delAngle(form: FormData) { await db().from("angles").delete().eq("id", text(form.get("id"), 64)); revalidatePath("/library"); }

export async function hookIdeas(date: string, script: Script): Promise<string[]> {
  must(date);
  const post = await getOrCreatePost(date, slotFor(date).key);
  return hookIdeasAi(script, post.topic);
}
