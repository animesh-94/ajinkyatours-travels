import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/btn inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "btn-shimmer bg-[#E84C1C] text-white border border-[#E84C1C] shadow-xs hover:bg-[#CC3810] hover:border-[#CC3810] hover:shadow-[0_10px_22px_-8px_rgba(232,76,28,0.45)]",
        secondary:
          "btn-tactile bg-surface text-foreground border border-border shadow-2xs hover:border-zinc-300 hover:bg-surface-raised hover:shadow-xs",
        ghost:
          "btn-tactile bg-transparent text-text-secondary hover:bg-surface-raised hover:text-foreground border border-transparent",
        destructive:
          "btn-shimmer bg-red-700 text-white border border-red-700 shadow-xs hover:bg-red-800 hover:border-red-800 hover:shadow-[0_10px_22px_-8px_rgba(185,28,28,0.4)]",
      },
      size: {
        default: "min-h-[44px] px-4 py-2",
        sm: "min-h-[40px] px-3.5 py-1.5 text-sm",
        lg: "min-h-[48px] px-6 py-2.5",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
