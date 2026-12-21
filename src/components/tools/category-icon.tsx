import {
  Car,
  Flame,
  Hammer,
  PartyPopper,
  Sprout,
  Tent,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ToolCategory } from "@/lib/utils";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<ToolCategory, LucideIcon> = {
  power_tools: Zap,
  garden: Sprout,
  kitchen: Flame,
  camping: Tent,
  hand_tools: Hammer,
  automotive: Car,
  events: PartyPopper,
  other: Wrench,
};

export function LendLoopMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-forest)] text-[var(--color-canvas)]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 12a5 5 0 0 1 8.5-3.5L17 10" />
        <path d="M17 6v4h-4" />
        <path d="M17 12a5 5 0 0 1-8.5 3.5L7 14" />
        <path d="M7 18v-4h4" />
      </svg>
    </span>
  );
}

export function CategoryIconTile({
  category,
  size = "md",
}: {
  category: ToolCategory;
  size?: "sm" | "md";
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-[var(--color-forest)]",
        size === "sm" ? "h-9 w-9" : "h-11 w-11",
      )}
    >
      <Icon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
    </span>
  );
}
