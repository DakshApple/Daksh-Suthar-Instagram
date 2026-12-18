import { io } from "next/cache";
import { db } from "@/lib/db";
import { addFact, delFact, addAngle, delAngle } from "../actions";

function List({ title, note, rows, add, del }: { title: string; note: string; rows: { id: string; text: string }[]; add: (f: FormData) => Promise<void>; del: (f: FormData) => Promise<void> }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{title}</h2><p className="text-sm opacity-70">{note}</p>
      <form action={add} className="flex gap-2"><input name="text" required maxLength={500} aria-label={`Add to ${title}`} className="flex-1 rounded-lg border border-black/20 dark:border-white/20 bg-transparent p-3 text-base" /><button className="btn primary">Add</button></form>
      <ul className="space-y-2">{rows.map((r) => <li key={r.id} className="flex justify-between gap-3 rounded-lg border border-black/15 dark:border-white/15 p-3"><span>{r.text}</span><form action={del}><input type="hidden" name="id" value={r.id} /><button className="btn">Remove</button></form></li>)}</ul>
    </section>
  );
}

export default async function Library() {
  await io();
  const [f, a] = await Promise.all([db().from("facts").select("id,text").order("created_at"), db().from("angles").select("id,text").order("created_at", { ascending: false }).limit(200)]);
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Library</h1>
      <List title="Facts" note="Only true things you've confirmed. The AI may use these and nothing else about you. Example: 'Extuter has 205 students.'" rows={f.data ?? []} add={addFact} del={delFact} />
      <List title="Used angles" note="Every posted topic lands here automatically. New topics too similar to these are blocked. Paste older ones from your Notion Content Log." rows={a.data ?? []} add={addAngle} del={delAngle} />
    </div>
  );
}
