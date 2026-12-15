import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth/config";

const { auth } = NextAuth(authConfig);

const MARKDOWN_ELIGIBLE_EXACT = new Set([
  "/",
  "/about",
  "/contact",
  "/terms",
  "/privacy",
  "/cancellation-policy",
]);

function prefersMarkdown(request: NextRequest): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  if (request.headers.get("rsc") === "1") return false;
  if (request.headers.get("next-router-prefetch") === "1") return false;

  const accept = request.headers.get("accept")?.toLowerCase() ?? "";
  if (!accept.includes("text/markdown")) return false;

  // Respect explicit q=0 rejection if present
  const mdPart = accept
    .split(",")
    .map((part) => part.trim())
    .find((part) => part.startsWith("text/markdown"));
  if (!mdPart) return false;
  if (/;\s*q=0(\.0+)?\b/.test(mdPart)) return false;

  return true;
}

function isMarkdownEligiblePath(pathname: string): boolean {
  const normalized = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  if (MARKDOWN_ELIGIBLE_EXACT.has(normalized)) return true;
  if (normalized.startsWith("/packages/")) return true;
  return false;
}

export default function middleware(
  request: NextRequest,
  event: NextFetchEvent,
) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") || pathname.startsWith("/broker")) {
    return (
      auth as unknown as (
        req: NextRequest,
        ev: NextFetchEvent,
      ) => ReturnType<typeof NextResponse.next>
    )(request, event);
  }

  if (isMarkdownEligiblePath(pathname) && prefersMarkdown(request)) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = "/api/markdown";
    rewriteUrl.search = `?path=${encodeURIComponent(pathname)}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/cancellation-policy",
    "/packages/:path*",
    "/broker/:path*",
    "/admin/:path*",
  ],
};
