import enMessages from "./en.json";
import mrMessages from "./mr.json";

export type Locale = "en" | "mr";
export type Messages = typeof enMessages;

const MESSAGE_MAP: Record<Locale, Messages> = {
  en: enMessages,
  mr: mrMessages,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGE_MAP[locale];
}

export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = values[key];
    return val !== undefined ? String(val) : `{${key}}`;
  });
}

