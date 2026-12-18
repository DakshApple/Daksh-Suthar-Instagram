import { io } from "next/cache";
import { db } from "@/lib/db";
import { PageHead } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { addFact, delFact, addAngle, delAngle } from "../actions";
import { importAngles } from "../actions-more";

type Item = { id: string; text: string };
function List({ title, note, rows, add, del }: { title: string; note: string; rows: Item[]; add: (f: FormData) => Promise<void>; del: (f: FormData) => Promise<void> }) {
  return (
    <section className="stack" aria-label={title}>
      <div><h2 className="h2" style={{ margin: 0 }}>{title}</h2><p className="sub" style={{ marginTop: 4 }}>{note}</p></div>
      <form action={add} className="row" style={{ alignItems: "stretch" }}><input className="input" name="text" required maxLength={500} aria-label={`Add to ${title}`} style={{ flex: "1 1 260px" }} /><SubmitButton className="btn primary">Add</SubmitButton></form>
      <div className="stack" style={{ gap: 8 }}>{rows.map((r) => <div key={r.id} className="card row between" style={{ padding: 12 }}><span>{r.text}</span><form action={del}><input type="hidden" name="id" value={r.id} /><button className="btn sm danger">Remove</button></form></div>)}</div>
    </section>
  );
}

export default async function Library() {
  await io();
  const [f, a] = await Promise.all([db().from("facts").select("id,text").order("created_at"), db().from("angles").select("id,text").order("created_at", { ascending: false }).limit(300)]);
  if (f.error) throw new Error(f.error.message);
  return (
    <div className="stack" style={{ gap: 28 }}>
      <PageHead title="Library" sub="What the app is allowed to say about you, and what you've already said." />
      <List title="Facts" note="Only things that are true today, e.g. 'Extuter has 205 students.' The AI may use these and nothing else about you. No clients unless it's real." rows={f.data ?? []} add={addFact} del={delFact} />
      <List title="Used angles" note="Every posted reel lands here automatically. New topics too close to these are blocked." rows={a.data ?? []} add={addAngle} del={delAngle} />
      <section className="card stack" aria-label="Bulk import">
        <h2 className="h2" style={{ margin: 0 }}>Import old angles</h2>
        <p className="sub" style={{ margin: 0 }}>Paste one past hook or topic per line, e.g. from your Notion Content Log, so the repeat guard knows them.</p>
        <form action={importAngles} className="stack"><textarea className="input" name="bulk" rows={6} required placeholder={"One job per AI\nAI brake\nGoogle AI training switch"} /><div><SubmitButton className="btn sage">Import</SubmitButton></div></form>
      </section>
    </div>
  );
}
