import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        sage: "bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]",
        amber: "bg-[var(--color-amber-bg)] text-[var(--color-amber-ink)]",
        rose: "bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]",
        stone: "bg-[var(--color-stone-bg)] text-[var(--color-stone-ink)]",
        outline:
          "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]",
      },
    },
    defaultVariants: {
      tone: "stone",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
