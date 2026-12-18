"use client";
export default function Err({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card stack" role="alert">
      <h1 className="h2" style={{ margin: 0 }}>That didn&apos;t work</h1>
      <p className="alert warn" style={{ margin: 0 }}>{error.message || "Something went wrong."}</p>
      <p className="small muted" style={{ margin: 0 }}>Common causes: a missing key in the environment, a Supabase table that doesn&apos;t exist yet, or the Claude API refusing the request. Nothing was lost.</p>
      <div className="row"><button className="btn primary" onClick={reset}>Try again</button><a className="btn" href="/settings">Check settings</a></div>
    </div>
  );
}
