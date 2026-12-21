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

export function LendLoopWordmark({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const shadowFill = tone === "dark" ? "var(--color-forest)" : "var(--color-ink)";
  const cardFill = tone === "dark" ? "var(--color-canvas)" : "var(--color-surface)";
  const inkFill = tone === "dark" ? "var(--color-forest-deep)" : "var(--color-ink)";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 258 78"
      role="img"
      aria-label="LendLoop"
      className={cn("h-9 w-auto shrink-0", className)}
    >
      <rect y="11" width="246" height="66" fill={shadowFill} />
      <rect x="13" y="2.5" width="243" height="61" fill={cardFill} stroke={inkFill} strokeWidth="4.5" />
      <g
        fill={inkFill}
        transform="translate(134.5 33) scale(0.9) translate(-134.5 -33) translate(27 47)"
      >
        <path transform="translate(0.000 0) scale(0.0194631 -0.0194631)" d="M135 0H1083V253H440V1490H135Z" />
        <path transform="translate(22.772 0) scale(0.0194631 -0.0194631)" d="M135 0H1134V253H440V628H1080V877H440V1237H1132V1490H135Z" />
        <path transform="translate(47.217 0) scale(0.0194631 -0.0194631)" d="M135 0H447V685C447 773 438 933 427 1113C519 927 574 818 657 684L1085 0H1426V1490H1114V775C1114 677 1122 517 1133 371C1068 526 1005 639 946 736L475 1490H135Z" />
        <path transform="translate(77.833 0) scale(0.0194631 -0.0194631)" d="M659 0C1112 0 1385 280 1385 746C1385 1210 1112 1490 664 1490H135V0ZM440 263V1227H646C931 1227 1081 1079 1081 746C1081 411 931 263 644 263Z" />
        <path transform="translate(106.852 0) scale(0.0194631 -0.0194631)" d="M135 0H1083V253H440V1490H135Z" />
        <path transform="translate(129.624 0) scale(0.0194631 -0.0194631)" d="M789 -20C1184 -20 1484 259 1484 744C1484 1231 1184 1510 789 1510C394 1510 94 1231 94 744C94 260 394 -20 789 -20ZM789 251C558 251 404 425 404 744C404 1064 558 1239 789 1239C1020 1239 1174 1065 1174 744C1174 425 1020 251 789 251Z" />
        <path transform="translate(160.570 0) scale(0.0194631 -0.0194631)" d="M789 -20C1184 -20 1484 259 1484 744C1484 1231 1184 1510 789 1510C394 1510 94 1231 94 744C94 260 394 -20 789 -20ZM789 251C558 251 404 425 404 744C404 1064 558 1239 789 1239C1020 1239 1174 1065 1174 744C1174 425 1020 251 789 251Z" />
        <path transform="translate(191.517 0) scale(0.0194631 -0.0194631)" d="M135 0H440V487H709C1052 487 1249 692 1249 987C1249 1280 1055 1490 716 1490H135ZM440 733V1238H659C846 1238 934 1137 934 987C934 837 846 733 660 733Z" />
      </g>
    </svg>
  );
}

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
