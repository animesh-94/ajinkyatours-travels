import { SITE_CONFIG } from "@/config/site";

export const dynamic = "force-static";

export function GET() {
  const body = [
    "# Ajinkya Tours — Crawler & Content Signals Policy",
    `# ${SITE_CONFIG.siteUrl}`,
    "",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Allow: /packages/",
    "Allow: /about",
    "Allow: /contact",
    "Allow: /terms",
    "Allow: /privacy",
    "Allow: /cancellation-policy",
    "Allow: /llms.txt",
    "Allow: /.well-known/",
    "Allow: /api/mcp",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /broker",
    "Disallow: /broker/",
    "Disallow: /api/",
    "Disallow: /checkout/",
    "Disallow: /ticket/",
    "Disallow: /trips/",
    "Disallow: /login",
    "Disallow: /dev/",
    "",
    `Sitemap: ${SITE_CONFIG.siteUrl}/sitemap.xml`,
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
