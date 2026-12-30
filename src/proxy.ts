import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, sessionSecret, verifySessionToken } from "@/lib/auth/token";

/**
 * Turns signed-out requests away early: pages go to /sign-in, API calls get a 401. It only checks the
 * cookie's signature (no database); the page and every route check the session itself again.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl, secret = sessionSecret();
  if (secret && verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, secret)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  // A Server Action posts to the page it's on; it answers "signed out" itself.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  if (pathname !== "/") url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the sign-in page, what checks a key of its own (the scheduled calls, QStash and what sends to Hibi) and what a browser fetches without a cookie.
  matcher: ["/((?!sign-in|api/cron/|api/in/|api/remind$|sw\\.js$|_next/static|_next/image|fonts/|favicon\\.ico|icon\\.svg|apple-icon\\.png|icons/|manifest\\.webmanifest|robots\\.txt).*)"],
};
