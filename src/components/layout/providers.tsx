"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import type { Locale } from "@/i18n";
import { LocaleProvider } from "./locale-provider";
import { ThemeProvider } from "./theme-provider";

export function Providers({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LocaleProvider initialLocale={initialLocale}>
          {children}
        </LocaleProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

