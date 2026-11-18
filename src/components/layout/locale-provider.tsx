"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { getMessages, type Locale, type Messages } from "@/i18n";

interface LocaleContextValue {
  locale: Locale;
  messages: Messages;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = React.useState<Locale>(initialLocale);

  const setLocale = React.useCallback(
    (nextLocale: Locale) => {
      setLocaleState(nextLocale);
      document.cookie = `ajinkya_locale=${nextLocale}; path=/; max-age=31536000; samesite=lax`;
      router.refresh();
    },
    [router],
  );

  const toggleLocale = React.useCallback(() => {
    setLocale(locale === "en" ? "mr" : "en");
  }, [locale, setLocale]);

  const messages = React.useMemo(() => getMessages(locale), [locale]);

  return (
    <LocaleContext.Provider
      value={{ locale, messages, toggleLocale, setLocale }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = React.useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}

