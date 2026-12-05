import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const WWW_HOST = "www.chayapat.me";
const APEX_HOST = "chayapat.me";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0]?.toLowerCase();
  if (host !== WWW_HOST) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.protocol = "https:";
  url.hostname = APEX_HOST;
  url.port = "";
  return NextResponse.redirect(url, 301);
}

export const config = {
  matcher: "/:path*",
};