import { NextResponse } from "next/server";
import { cronAuthorized, deny } from "@/lib/cron";
import { planDates } from "@/lib/planner";
import { todayIST, slotFor } from "@/lib/slots";
import { notify } from "@/lib/notify";

export const maxDuration = 120;
/** 02:00 UTC = 7:30 IST. Has topic options ready before the morning brief. */
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return deny();
  const res = await planDates([todayIST()], { autoPick: false });
  const slot = slotFor(todayIST());
  const base = process.env.APP_URL ? ` ${process.env.APP_URL}/today` : "";
  const sent = await notify(`${slot.name}${slot.light ? " (light day)" : ""}. Topics are ready.${base}`);
  return NextResponse.json({ results: res, notified: sent });
}
