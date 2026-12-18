import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
export function db(): SupabaseClient {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  return (client ??= createClient(url, key, { auth: { persistSession: false } }));
}

export type Candidate = { title: string; angle: string; why: string; sources: string[]; score: number; warn?: string };
export type Script = { frame1: string; hook: string; point: string; hisLine: string; end: string; caption: string; hashtags: string[]; broll: string[]; locked?: boolean };
export type Post = { id: string; date: string; slot: string; status: string; candidates: Candidate[]; topic: Candidate | null; script: Script | null; steps: Record<string, boolean>; format: string | null; hook_type: string | null; length_s: number | null };

export const STEPS = ["shoot", "edit", "caption", "posted", "shorts", "numbers"] as const;

export async function getOrCreatePost(date: string, slot: string): Promise<Post> {
  const d = db();
  const { data, error } = await d.from("posts").select("*").eq("date", date).maybeSingle();
  if (error) throw error;
  if (data) return data as Post;
  const ins = await d.from("posts").insert({ date, slot }).select("*").single();
  if (ins.error) throw ins.error;
  return ins.data as Post;
}
