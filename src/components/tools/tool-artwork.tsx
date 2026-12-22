import type { ToolCategory } from "@/lib/utils";
import { cn } from "@/lib/utils";

const ARTWORK_BG: Record<ToolCategory, string> = {
  power_tools: "bg-[#e9efe7]",
  garden: "bg-[#e2ece0]",
  kitchen: "bg-[#f8f0dc]",
  camping: "bg-[#e5ede9]",
  hand_tools: "bg-[#f0ece2]",
  automotive: "bg-[#e8eeed]",
  events: "bg-[#f8f1df]",
  other: "bg-[#ecefe9]",
};

/**
 * Original bespoke editorial SVG tool illustrations (decorative category art).
 * Zero external requests, crisp at any DPR, never claims to depict user listing photos.
 */
export function ToolCategoryArtwork({
  category,
  className,
}: {
  category: ToolCategory;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)]/70",
        ARTWORK_BG[category],
        className,
      )}
    >
      {/* Subtle blueprint dot grid echoing workshop graph paper */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]">
        <defs>
          <pattern id={`grid-${category}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.9" fill="#173f35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${category})`} />
      </svg>

      {category === "power_tools" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="46" ry="5" fill="#173f35" opacity="0.1" />
          <path d="M56 36h48c6 0 10 4 10 10s-4 10-10 10H64l-8 18H44l9-22a10 10 0 0 1 3-16z" fill="#173f35" />
          <rect x="64" y="42" width="22" height="5" rx="2.5" fill="#ebc76b" />
          <rect x="114" y="40" width="12" height="12" rx="2" fill="#4a574f" />
          <path d="M126 44h16l4 2-4 2h-16z" fill="#617165" />
          <rect x="38" y="70" width="24" height="10" rx="3" fill="#2c3e35" />
          <circle cx="62" cy="58" r="2.5" fill="#ebc76b" />
        </svg>
      )}

      {category === "garden" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="46" ry="5" fill="#173f35" opacity="0.1" />
          <path d="M50 74l40-36 10 10-40 36z" fill="#6e4e05" opacity="0.85" />
          <path d="M130 74l-40-36-10 10 40 36z" fill="#6e4e05" opacity="0.85" />
          <path d="M84 36l-18-24c8 2 18 10 22 20z" fill="#173f35" />
          <path d="M96 36l18-24c-8 2-18 10-22 20z" fill="#2c5f4e" />
          <circle cx="90" cy="40" r="5" fill="#ebc76b" stroke="#173f35" strokeWidth="2" />
          <path d="M136 44c0-10 10-16 14-16 0 10-6 18-14 16z" fill="#6ca07d" opacity="0.65" />
        </svg>
      )}

      {category === "kitchen" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="48" ry="5" fill="#173f35" opacity="0.1" />
          <rect x="52" y="38" width="76" height="40" rx="14" fill="#173f35" />
          <path d="M48 44h6v8h-6a4 4 0 0 1 0-8zm84 0h-6v8h6a4 4 0 0 0 0-8z" fill="#173f35" />
          <rect x="49" y="32" width="82" height="9" rx="4.5" fill="#215346" />
          <circle cx="90" cy="27" r="6" fill="#ebc76b" stroke="#173f35" strokeWidth="1.5" />
          <path d="M74 20c0-4 3-5 3-9M90 18c0-4 3-5 3-9M106 20c0-4 3-5 3-9" stroke="#6e4e05" strokeWidth="2" strokeLinecap="round" opacity="0.55" fill="none" />
        </svg>
      )}

      {category === "camping" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="58" ry="5" fill="#173f35" opacity="0.1" />
          <path d="M36 78L90 22l54 56H36z" fill="#173f35" />
          <path d="M90 22l22 56H68l22-56z" fill="#dce8d6" />
          <path d="M90 48l10 30H80l10-30z" fill="#ebc76b" />
          <circle cx="136" cy="24" r="7" fill="#ebc76b" opacity="0.9" />
        </svg>
      )}

      {category === "hand_tools" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="50" ry="5" fill="#173f35" opacity="0.1" />
          <rect x="64" y="24" width="12" height="54" rx="4" fill="#c9a25b" transform="rotate(-24 70 50)" />
          <path d="M44 26l26-10 6 12-26 10z" fill="#173f35" />
          <path d="M126 24a12 12 0 0 0-12 15l-24 28 8 8 28-24a12 12 0 0 0 11-18l-8 8-7-7 8-8z" fill="#4a574f" />
          <circle cx="102" cy="64" r="3" fill="#ebc76b" />
        </svg>
      )}

      {category === "automotive" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="52" ry="5" fill="#173f35" opacity="0.1" />
          <rect x="34" y="42" width="112" height="12" rx="6" fill="#4a574f" />
          <rect x="116" y="38" width="32" height="20" rx="6" fill="#173f35" />
          <rect x="28" y="36" width="22" height="24" rx="8" fill="#617165" />
          <circle cx="39" cy="48" r="5" fill="#ebc76b" />
          <rect x="78" y="44" width="22" height="8" rx="2" fill="#dce8d6" />
        </svg>
      )}

      {category === "events" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="54" ry="5" fill="#173f35" opacity="0.1" />
          <rect x="36" y="38" width="108" height="10" rx="3" fill="#173f35" />
          <path d="M46 48v30M134 48v30M46 58l22 20M134 58l-22 20" stroke="#617165" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 22q12 10 24 0t24 0t24 0t24 0" stroke="#ebc76b" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="64" cy="24" r="3" fill="#173f35" />
          <circle cx="112" cy="24" r="3" fill="#6e4e05" />
        </svg>
      )}

      {category === "other" && (
        <svg viewBox="0 0 180 96" className="relative h-20 w-auto">
          <ellipse cx="90" cy="82" rx="48" ry="5" fill="#173f35" opacity="0.1" />
          <rect x="46" y="38" width="88" height="40" rx="8" fill="#173f35" />
          <path d="M68 38V28a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6v10" fill="none" stroke="#173f35" strokeWidth="6" strokeLinecap="round" />
          <rect x="46" y="50" width="88" height="5" fill="#ebc76b" />
          <rect x="82" y="47" width="16" height="11" rx="3" fill="#f8f6ef" />
        </svg>
      )}
    </div>
  );
}
