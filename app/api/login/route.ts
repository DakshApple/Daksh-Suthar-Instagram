import { NextResponse } from "next/server";
import { COOKIE, sessionToken, validPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  if (!(await validPassword(String(form.get("password") ?? "")))) return NextResponse.redirect(new URL("/login?e=1", req.url), 303);
  const res = NextResponse.redirect(new URL("/today", req.url), 303);
  res.cookies.set(COOKIE, await sessionToken(), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
