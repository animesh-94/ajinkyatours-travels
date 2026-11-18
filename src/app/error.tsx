"use client";

import * as React from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export default function AppError({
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
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-12">
      <div className="w-full rounded-xl border border-[#E7E0D2] bg-white p-6 text-center shadow-xs sm:p-8">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF2E6] text-[#E84C1C]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-3 font-serif text-2xl font-bold text-[#1C1917]">
          Unable to load this view
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#57453A]">
          We logged this error for investigation. Try reloading the section or
          contact our helpline at{" "}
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
            Error ID: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-shimmer inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E84C1C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#CC3810]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className="btn-tactile inline-flex items-center rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 no-underline hover:bg-zinc-50"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

