"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocale } from "@/components/layout/locale-provider";
import type { FaqEntry } from "@/config/yatra-circuit";
import { cn } from "@/lib/utils";

export function FaqAccordion({ items }: { items: FaqEntry[] }) {
  const { locale } = useLocale();
  const reducedMotion = useReducedMotion();
  const [openId, setOpenId] = React.useState<string | null>(
    items[0]?.id ?? null,
  );

  return (
    <div className="divide-y divide-border rounded-md border border-border bg-surface">
      {items.map((item) => {
        const isOpen = openId === item.id;
        const question = locale === "mr" ? item.questionMr : item.questionEn;
        const answer = locale === "mr" ? item.answerMr : item.answerEn;

        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`faq-panel-${item.id}`}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-left text-base font-semibold text-foreground hover:bg-surface-raised/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span>{question}</span>
              <ChevronDown
                className={cn(
                  "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen ? "rotate-180" : undefined,
                )}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`faq-panel-${item.id}`}
                  initial={
                    reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                  }
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="px-5 pb-4 text-base text-text-secondary"
                >
                  {answer}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

