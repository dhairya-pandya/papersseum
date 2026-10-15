import { NextResponse, type NextRequest } from "next/server";
import { DEV_AUTH_COOKIE, devAuthEnabled, isDevPersona } from "@/lib/dev-auth";
import { safeNext } from "@/lib/redirect";

// Dev-only fake login. /dev/login?as=player&next=/me sets the persona cookie;
// ?as=off clears it. 404 outside `next dev`.
export function GET(request: NextRequest) {
  if (!devAuthEnabled()) return new NextResponse(null, { status: 404 });
  const as = request.nextUrl.searchParams.get("as");
  const next = safeNext(request.nextUrl.searchParams.get("next"), as === "off" ? "/" : "/me");
  const response = NextResponse.redirect(new URL(next, request.url));
  if (isDevPersona(as)) response.cookies.set(DEV_AUTH_COOKIE, as, { path: "/", httpOnly: true, sameSite: "lax" });
  else response.cookies.delete(DEV_AUTH_COOKIE);
  return response;
}
