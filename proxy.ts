import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, sessionToken } from "@/lib/auth";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login" || pathname === "/api/login" || pathname.startsWith("/api/cron/") || pathname === "/health" || pathname === "/manifest.webmanifest" || pathname === "/icon.svg") return NextResponse.next();
  const ok = process.env.SESSION_SECRET && req.cookies.get(COOKIE)?.value === (await sessionToken());
  if (ok) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon.svg).*)"] };
