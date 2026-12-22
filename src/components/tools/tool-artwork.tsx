"use client";

import {
  CalendarBlank,
  CookingPot,
  Drop,
  Hammer,
  Scissors,
  Screwdriver,
  Table,
  Tent,
  Toolbox,
  Wrench,
} from "@phosphor-icons/react";
import type { ToolCategory } from "@/lib/utils";
import { cn } from "@/lib/utils";

const ARTWORK_STYLE: Record<ToolCategory, { bg: string; color: string; dot: string }> = {
  power_tools: { bg: "bg-[#e7efe5]", color: "text-[#173f35]", dot: "#173f35" },
  garden: { bg: "bg-[#e0ebdd]", color: "text-[#173f35]", dot: "#173f35" },
  kitchen: { bg: "bg-[#faf0d9]", color: "text-[#6e4e05]", dot: "#6e4e05" },
  camping: { bg: "bg-[#e2ece7]", color: "text-[#173f35]", dot: "#173f35" },
  hand_tools: { bg: "bg-[#f0ebe1]", color: "text-[#3a362d]", dot: "#4a4236" },
  automotive: { bg: "bg-[#e6eceb]", color: "text-[#1d3c39]", dot: "#1d3c39" },
  events: { bg: "bg-[#faf1dd]", color: "text-[#6f4a07]", dot: "#6f4a07" },
  other: { bg: "bg-[#ecefe9]", color: "text-[#3e4842]", dot: "#3e4842" },
};

function renderPhosphorTool(category: ToolCategory, name?: string) {
  const n = name?.toLowerCase() ?? "";
  const props = { size: 52, weight: "duotone" as const };

  if (n.includes("washer") || n.includes("pressure") || n.includes("sprayer")) {
    return <Drop {...props} />;
  }
  if (n.includes("drill") || n.includes("jigsaw") || n.includes("saw") || n.includes("sander")) {
    return <Screwdriver {...props} />;
  }
  if (n.includes("wrench") || n.includes("ratchet")) {
    return <Wrench {...props} />;
  }
  if (n.includes("socket") || n.includes("hex") || n.includes("kit")) {
    return <Toolbox {...props} />;
  }
  if (n.includes("shear") || n.includes("trimmer") || n.includes("prun")) {
    return <Scissors {...props} />;
  }
  if (n.includes("oven") || n.includes("pot") || n.includes("pan")) {
    return <CookingPot {...props} />;
  }
  if (n.includes("tent") || n.includes("camp")) {
    return <Tent {...props} />;
  }
  if (n.includes("table") || n.includes("bench")) {
    return <Table {...props} />;
  }
  if (n.includes("hammer") || n.includes("mallet")) {
    return <Hammer {...props} />;
  }

  switch (category) {
    case "power_tools":
      return <Screwdriver {...props} />;
    case "garden":
      return <Scissors {...props} />;
    case "kitchen":
      return <CookingPot {...props} />;
    case "camping":
      return <Tent {...props} />;
    case "hand_tools":
      return <Toolbox {...props} />;
    case "automotive":
      return <Wrench {...props} />;
    case "events":
      return <CalendarBlank {...props} />;
    default:
      return <Hammer {...props} />;
  }
}

/**
 * Displays real designer-crafted Phosphor Icons (MIT license, duotone weight)
 * inside a subtle blueprint dot-grid header frame — zero hand-coded SVG blobs.
 */
export function ToolCategoryArtwork({
  category,
  name,
  className,
}: {
  category: ToolCategory;
  name?: string;
  className?: string;
}) {
  const style = ARTWORK_STYLE[category];
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)]/75",
        style.bg,
        className,
      )}
      style={{
        backgroundImage: `radial-gradient(${style.dot}22 1px, transparent 1px)`,
        backgroundSize: "14px 14px",
      }}
    >
      <span
        className={cn(
          "inline-flex h-[72px] w-[72px] items-center justify-center rounded-2xl border border-white/75 bg-white/75 shadow-[0_6px_18px_-8px_rgb(23_63_53/0.2)] backdrop-blur-[2px]",
          style.color,
        )}
      >
        {renderPhosphorTool(category, name)}
      </span>
    </div>
  );
}
