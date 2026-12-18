const enc = new TextEncoder();
async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}
export const COOKIE = "fo_session";
export async function sessionToken() { return hmac(process.env.SESSION_SECRET ?? "", "frame-one-ok"); }
export async function validPassword(p: string) {
  const want = process.env.APP_PASSWORD ?? "";
  if (!want || !process.env.SESSION_SECRET) return false;
  const [a, b] = await Promise.all([hmac("cmp", p), hmac("cmp", want)]);
  return a === b;
}
