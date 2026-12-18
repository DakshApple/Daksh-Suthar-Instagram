import { io } from "next/cache";
import { db } from "@/lib/db";
import { PageHead, Empty } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { addIdea, killIdea } from "../actions";

export default async function Ideas() {
  await io();
  const { data, error } = await db().from("ideas").select("id,raw_text,created_at").neq("status", "killed").order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (
    <div className="stack">
      <PageHead title="Ideas" sub="Dump anything half-formed. Build and founder days draw their topics from here and from your facts." />
      <form action={addIdea} className="row" style={{ alignItems: "stretch" }}>
        <input className="input" name="text" required maxLength={1000} aria-label="New idea" placeholder="A half-formed thought..." style={{ flex: "1 1 260px" }} />
        <SubmitButton className="btn primary">Add</SubmitButton>
      </form>
      {!data?.length ? <Empty>Nothing yet. Voice-type a few things you&apos;ve been thinking about this week.</Empty> : (
        <div className="stack">{data.map((i) => <div key={i.id} className="card row between"><span>{i.raw_text}</span><form action={killIdea}><input type="hidden" name="id" value={i.id} /><button className="btn sm danger" aria-label="Remove idea">Remove</button></form></div>)}</div>
      )}
    </div>
  );
}
