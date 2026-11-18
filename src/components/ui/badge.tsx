import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-semibold tracking-wide uppercase",
  {
    variants: {
      tone: {
        neutral:
          "border-border bg-surface-raised text-text-secondary",
        saffron:
          "border-primary bg-primary text-primary-foreground",
        emerald:
          "border-emerald-700/35 bg-[var(--success-bg)] text-success",
        amber:
          "border-amber-700/35 bg-[var(--warning-bg)] text-warning",
        rose:
          "border-rose-700/35 bg-[var(--danger-bg)] text-danger",
        ladies:
          "border-[var(--seat-ladies-border)] bg-[var(--seat-ladies-bg)] text-[var(--seat-ladies-fg)]",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, className }))} {...props} />;
}
