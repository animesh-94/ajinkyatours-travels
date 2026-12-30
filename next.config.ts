import path from "node:path";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: process.env.HOSTINGER_STANDALONE === "true" ? "standalone" : undefined,
  outputFileTracingRoot: path.join(__dirname),
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    unoptimized: true,
  },
  async headers() {
    const baseSecurityHeaders = [
      {
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      },
      {
        key: "X-Frame-Options",
        value: "DENY",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];

    const noIndexHeader = {
      key: "X-Robots-Tag",
      value: "noindex, nofollow, noarchive",
    };

    return [
      {
        source: "/(.*)",
        headers: baseSecurityHeaders,
      },
      {
        source: "/(admin|broker|checkout|ticket|login|api)(.*)",
        headers: [noIndexHeader],
      },
      {
        source: "/.well-known/mcp(.*)",
        headers: [
          {
            key: "Content-Type",
            value: "application/json; charset=utf-8",
          },
          {
            key: "Access-Control-Allow-Origin",
            value: "*",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, s-maxage=3600",
          },
        ],
      },
      {
        source: "/(about|contact|terms|privacy)",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/packages/:path*",
        headers: [{ key: "Vary", value: "Accept" }],
      },
      {
        source: "/",
        headers: [{ key: "Vary", value: "Accept" }],
      },
    ];
  },
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Avoid huge Webpack 5 disk packfile ArrayBuffer allocations on Windows
      config.cache = { type: "memory" };
    }
    if (!isServer) {
      config.resolve = config.resolve ?? {};
      config.resolve.alias = {
        ...(config.resolve.alias ?? {}),
        buffer: false,
      };
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        buffer: false,
      };
    }
    return config;
  },
};

const shouldEnableSentryWebpack =
  process.env.NODE_ENV === "production" ||
  Boolean(process.env.SENTRY_AUTH_TOKEN);

export default shouldEnableSentryWebpack
  ? withSentryConfig(nextConfig, {
      silent: true,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      sourcemaps: {
        disable: !process.env.SENTRY_AUTH_TOKEN,
      },
    })
  : nextConfig;
