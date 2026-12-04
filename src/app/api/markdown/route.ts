import type { NextRequest } from "next/server";
import { renderMarkdownForPath } from "@/lib/seo/markdown-pages";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "/";
  const markdown = renderMarkdownForPath(path);

  if (!markdown) {
    return new Response("# 404 Not Found\n\nThe requested page is not available in Markdown format.\n", {
      status: 404,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
      },
    });
  }

  const approxTokens = Math.max(1, Math.ceil(markdown.length / 4));

  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "X-Markdown-Tokens": String(approxTokens),
      "Content-Signal": "search=yes, ai-input=yes, ai-train=no",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
