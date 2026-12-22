"use client";

import Image from "next/image";
import type { ToolCategory } from "@/lib/utils";
import { cn } from "@/lib/utils";

/**
 * Resolves an illustrative, locally optimized editorial WebP photograph
 * strictly from public { category, name } fields.
 * Never claims to depict a specific user-submitted item's physical condition.
 */
export function resolveToolPhoto(category: ToolCategory, name?: string): string {
  const n = name?.toLowerCase() ?? "";
  if (n.includes("torque") || n.includes("wrench")) return "/images/tools/torque-wrench.webp";
  if (n.includes("tent")) return "/images/tools/dome-tent.webp";
  if (n.includes("table") || n.includes("banquet")) return "/images/tools/banquet-table.webp";
  if (n.includes("washer") || n.includes("pressure")) return "/images/tools/pressure-washer.webp";
  if (n.includes("jigsaw")) return "/images/tools/cordless-jigsaw.webp";
  if (n.includes("sander")) return "/images/tools/orbital-sander.webp";
  if (n.includes("drill")) return "/images/tools/hammer-drill.webp";
  if (n.includes("socket") || n.includes("hex")) return "/images/tools/hex-socket-kit.webp";
  if (n.includes("shear") || n.includes("trimmer") || n.includes("garden")) {
    return "/images/story-garden.webp";
  }
  if (n.includes("oven") || n.includes("pot") || n.includes("dutch")) {
    return "/images/story-kitchen.webp";
  }

  switch (category) {
    case "power_tools":
      return "/images/tools/hammer-drill.webp";
    case "garden":
      return "/images/story-garden.webp";
    case "kitchen":
      return "/images/story-kitchen.webp";
    case "camping":
      return "/images/tools/dome-tent.webp";
    case "automotive":
      return "/images/tools/torque-wrench.webp";
    case "events":
      return "/images/tools/banquet-table.webp";
    default:
      return "/images/story-repair.webp";
  }
}

/**
 * Full-bleed Airbnb / Library-of-Things style photo header for /tools cards.
 * Uses Next.js <Image> AVIF/WebP optimization and subtle hover scale.
 */
export function ToolCategoryArtwork({
  category,
  name,
  className,
  children,
}: {
  category: ToolCategory;
  name?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const src = resolveToolPhoto(category, name);
  return (
    <div
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-surface-warm)]",
        className,
      )}
    >
      <Image
        src={src}
        alt={`Illustrative ${name ?? category} photo`}
        fill
        loading="lazy"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#102620]/30 to-transparent"
      />
      {children}
    </div>
  );
}
