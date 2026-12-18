"use client";

import * as React from "react";
import * as Sentry from "@sentry/nextjs";
import { SITE_CONFIG } from "@/config/site";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FBF7EE] p-6 text-[#1C1917]">
        <div className="w-full max-w-md rounded-xl border border-[#E7E0D2] bg-white p-6 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B83214]">
            System Recovery
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-[#1C1917]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#57453A]">
            Our technical team has been notified automatically. You can retry or
            reach our Dadar, Mumbai dispatch desk on{" "}
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="font-semibold text-[#B83214] underline"
            >
              {SITE_CONFIG.supportPhone}
            </a>
            .
          </p>
          {error.digest ? (
            <p className="mt-2 font-mono text-[11px] text-zinc-400">
              Reference: {error.digest}
            </p>
          ) : null}
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="btn-shimmer cursor-pointer rounded-lg bg-[#E84C1C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#CC3810]"
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="btn-tactile rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 no-underline hover:bg-zinc-50"
            >
              Back to home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

