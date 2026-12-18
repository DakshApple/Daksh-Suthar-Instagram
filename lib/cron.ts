import { NextResponse } from "next/server";
/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Fail closed when the secret is not set. */
export function cronAuthorized(req: Request): boolean {
  const s = process.env.CRON_SECRET;
  return !!s && req.headers.get("authorization") === `Bearer ${s}`;
}
export const deny = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
