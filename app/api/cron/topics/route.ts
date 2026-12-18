import { NextResponse } from "next/server";
import { cronAuthorized, deny } from "@/lib/cron";
import { planDates } from "@/lib/planner";
import { todayIST } from "@/lib/slots";

export const maxDuration = 120;
/** 02:00 UTC = 7:30 IST. Has topic options ready before the morning brief. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return deny();
  const res = await planDates([todayIST()], { autoPick: false });
  return NextResponse.json({ results: res });
}
