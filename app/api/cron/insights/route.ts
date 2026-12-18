import { NextResponse } from "next/server";
import { cronAuthorized, deny } from "@/lib/cron";
import { igConfigured, syncMyInsights } from "@/lib/instagram";

export const maxDuration = 120;
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return deny();
  if (!igConfigured()) return NextResponse.json({ skipped: "instagram not configured" });
  try { return NextResponse.json(await syncMyInsights()); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "failed" }, { status: 502 }); }
}
