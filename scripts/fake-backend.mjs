// Fake PostgREST + Anthropic + RSS for local smoke tests only.
import http from "node:http"; import crypto from "node:crypto";
const T = { posts: [], angles: [], facts: [], ideas: [], settings: [], metrics: [], creators: [], creator_reels: [], road_log: [] };
const DEF = {
  posts: () => ({ status: "planned", candidates: [], topic: null, script: null, steps: {}, format: null, hook_type: null, length_s: null, ig_media_id: null }),
  angles: () => ({ source: "manual", used_on: null }), facts: () => ({ venture: null }), ideas: () => ({ slot: null, status: "raw" }),
  creator_reels: () => ({ source: "manual" }), road_log: () => ({ note: null }), creators: () => ({ note: null }), settings: () => ({}), metrics: () => ({ source: "manual" }),
};
const PK = { settings: "key", metrics: "post_id" };
const parseVal = (v) => (v === "null" ? null : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v);
function match(row, k, expr) {
  const [op, ...r] = expr.split("."); const raw = r.join("."); const x = row[k];
  switch (op) {
    case "eq": return String(x) === raw; case "neq": return String(x) !== raw; case "gte": return x >= raw; case "lte": return x <= raw;
    case "in": return raw.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(x));
    case "is": return raw === "null" ? x == null : x != null; case "not": { const [o2, ...r2] = r; return o2 === "is" ? (r2.join(".") === "null" ? x != null : x == null) : !match(row, k, r.join(".")); }
    default: return true;
  }
}
function embed(table, rows, select) {
  if (table === "posts" && /metrics\(\*\)/.test(select)) return rows.map((p) => ({ ...p, metrics: T.metrics.find((m) => m.post_id === p.id) ?? null }));
  return rows;
}
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  const send = (code, body, h = {}) => { res.writeHead(code, { "content-type": "application/json", ...h }); res.end(JSON.stringify(body)); };
  let raw = ""; for await (const c of req) raw += c;
  if (u.pathname === "/rss") { res.writeHead(200, { "content-type": "application/rss+xml" }); const now = new Date().toUTCString(); return res.end(`<?xml version="1.0"?><rss version="2.0"><channel><title>Fake AI News</title>${[1,2,3].map((i)=>`<item><title>Lab ${i} ships voice mode ${i}</title><link>http://localhost:4010/a${i}</link><pubDate>${now}</pubDate><description>Story ${i}</description></item>`).join("")}</channel></rss>`); }
  if (u.pathname === "/v1/messages") {
    const b = JSON.parse(raw); const sys = b.system ?? "";
    const text = /on-screen hook text/.test(sys) ? JSON.stringify({ hooks: ["Missed calls cost you orders","Why do shops miss calls?","3 calls you lost today","Your phone is losing money","Voice AI got cheap","Would you pay Rs 5 a call?"] }) : /pick reel topics/.test(sys)
      ? JSON.stringify({ topics: [1,2,3,4,5].map((i) => ({ title: `Topic ${i} ${crypto.randomUUID().slice(0,4)}`, angle: `Angle number ${i} unique ${crypto.randomUUID().slice(0,6)}`, why: "Simple and useful.", sources: ["http://localhost:4010/a1"], score: 90 - i })) })
      : JSON.stringify({ frame1: "Missed calls cost orders", hook: "Every missed call is a lost order.", point: "Voice AI got cheaper this week.", hisLine: "I'm building one and it broke on [fill: one real failure].", end: "Send this to a shop owner.", caption: "Missed calls add up.\nSend this to someone.", hashtags: ["#ai", "#founder"], broll: ["laptop", "office"] });
    return send(200, { id: "msg_1", type: "message", role: "assistant", model: b.model, content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } });
  }
  const m = u.pathname.match(/^\/rest\/v1\/(\w+)$/); if (!m || !T[m[1]]) return send(404, { message: "nf" });
  const t = m[1], rows = T[t], pk = PK[t] ?? "id";
  const filt = (r) => [...u.searchParams].every(([k, v]) => ["select","order","limit","on_conflict","columns"].includes(k) || match(r, k, v));
  const prefer = req.headers.prefer ?? ""; const wantRep = /return=representation/.test(prefer);
  const single = /vnd.pgrst.object/.test(req.headers.accept ?? "");
  const out = (arr, code = 200) => { if (single) return arr.length === 1 ? send(code, arr[0]) : send(406, { code: "PGRST116", message: "no single row", details: `${arr.length} rows` }); return send(code, arr); };
  if (req.method === "GET" || req.method === "HEAD") {
    let r = rows.filter(filt); const ord = u.searchParams.get("order");
    if (ord) { const [col, dir] = ord.split("."); r = [...r].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === "desc" ? -1 : 1)); }
    const lim = u.searchParams.get("limit"); if (lim) r = r.slice(0, Number(lim));
    return out(embed(t, r, u.searchParams.get("select") ?? "*"));
  }
  const body = raw ? JSON.parse(raw) : null;
  if (req.method === "POST") {
    const items = Array.isArray(body) ? body : [body]; const made = [];
    const conflict = u.searchParams.get("on_conflict")?.split(",") ?? (/resolution=merge/.test(prefer) ? [pk] : null);
    for (const it of items) {
      const full = { ...(t==="settings"||t==="metrics"?{}:{ id: crypto.randomUUID() }), created_at: new Date().toISOString(), ...DEF[t](), ...it };
      const ex = conflict ? rows.find((r) => conflict.every((c) => r[c] === full[c])) : null;
      if (ex) { Object.assign(ex, it); made.push(ex); continue; }
      const uniq = { posts: ["date"], road_log: ["week_of"], creators: ["handle"] }[t];
      if (uniq && rows.some((r) => uniq.every((c) => r[c] === full[c]))) return send(409, { code: "23505", message: "duplicate key" });
      rows.push(full); made.push(full);
    }
    return wantRep ? out(made, 201) : (res.writeHead(201), res.end());
  }
  if (req.method === "PATCH") { const hit = rows.filter(filt); hit.forEach((r) => Object.assign(r, body)); return wantRep ? out(hit) : (res.writeHead(204), res.end()); }
  if (req.method === "DELETE") { for (let i = rows.length - 1; i >= 0; i--) if (filt(rows[i])) rows.splice(i, 1); res.writeHead(204); return res.end(); }
  send(405, {});
});
srv.listen(4010, () => console.log("fake up"));
