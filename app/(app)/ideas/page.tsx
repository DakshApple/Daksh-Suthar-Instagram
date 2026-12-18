import { io } from "next/cache";
import { db } from "@/lib/db";
import { addIdea, killIdea } from "../actions";

export default async function Ideas() {
  await io();
  const { data } = await db().from("ideas").select("id,raw_text,status,created_at").neq("status", "killed").order("created_at", { ascending: false }).limit(100);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-extrabold tracking-tight">Ideas</h1>
      <p className="opacity-80">Dump anything. Build and founder days draw topics from here and from your facts.</p>
      <form action={addIdea} className="flex gap-2">
        <input name="text" required maxLength={1000} aria-label="New idea" placeholder="A half-formed thought..." className="flex-1 rounded-lg border border-black/20 dark:border-white/20 bg-transparent p-3 text-base" />
        <button className="btn primary">Add</button>
      </form>
      <ul className="space-y-2">
        {(data ?? []).map((i) => (
          <li key={i.id} className="flex justify-between gap-3 rounded-lg border border-black/15 dark:border-white/15 p-3">
            <span>{i.raw_text}</span>
            <form action={killIdea}><input type="hidden" name="id" value={i.id} /><button className="btn" aria-label="Remove idea">Remove</button></form>
          </li>
        ))}
        {!data?.length && <li className="opacity-60">Nothing yet.</li>}
      </ul>
    </div>
  );
}
