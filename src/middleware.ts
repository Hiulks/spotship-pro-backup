import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clientIp, rateLimit } from "@/lib/security";

const AUTH_PATHS = ["/api/auth/login", "/api/auth/register"];
const PUBLIC_API_PREFIX = "/api/public/";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (AUTH_PATHS.some((p) => pathname === p)) {
    const ip = clientIp(req);
    const rl = rateLimit(`auth:${ip}`, 15, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec ?? 60) } }
      );
    }
  }

  if (pathname.startsWith(PUBLIC_API_PREFIX) && req.method === "POST") {
    const ip = clientIp(req);
    const rl = rateLimit(`public:${ip}`, 30, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "Too many submissions. Try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec ?? 60) } }
      );
    }
  }

  if (pathname.startsWith("/api/ai/") && req.method === "POST") {
    const ip = clientIp(req);
    const rl = rateLimit(`ai:${ip}`, 60, 60_000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }
  }

  const res = NextResponse.next();
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("X-Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'");
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return res;
}

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard/:path*",
    "/login",
    "/register",
  ],
};
