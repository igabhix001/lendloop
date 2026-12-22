import {
  CalendarDays,
  CookingPot,
  Drill,
  Hammer,
  Scissors,
  Table,
  Tent,
  Toolbox,
  Wrench,
} from "lucide-react";
import type { ToolCategory } from "@/lib/utils";
import { cn } from "@/lib/utils";

const CATEGORY_TINTS: Record<ToolCategory, string> = {
  power_tools: "bg-[#e3ede0] text-[#173f35] border-[#c6dac2]",
  garden: "bg-[#dce8d6] text-[#173f35] border-[#bfd3b6]",
  kitchen: "bg-[#faf0d7] text-[#6e4e05] border-[#e8d5a2]",
  camping: "bg-[#e2ebe6] text-[#173f35] border-[#c5d7cd]",
  hand_tools: "bg-[#efeae0] text-[#3a362d] border-[#dcd3c2]",
  automotive: "bg-[#e7eceb] text-[#223c3a] border-[#ccd6d4]",
  events: "bg-[#fbf1d9] text-[#6f4a07] border-[#ead7a6]",
  other: "bg-[#eef0ea] text-[#3e4842] border-[#d3d9d0]",
};

/**
 * Selects an accurate Lucide icon strictly from public { category, name }
 * fields (zero extra data needed) so tools like Torque Wrench, Dutch Oven,
 * Folding Table, Hedge Shears, and Cordless Drill show unmistakable icons.
 */
function renderToolIcon(category: ToolCategory, name: string | undefined, className: string) {
  const n = name?.toLowerCase() ?? "";
  if (n.includes("drill") || n.includes("jigsaw") || n.includes("saw") || n.includes("sander")) {
    return <Drill className={className} />;
  }
  if (n.includes("wrench") || n.includes("ratchet")) {
    return <Wrench className={className} />;
  }
  if (n.includes("socket") || n.includes("hex") || n.includes("kit")) {
    return <Toolbox className={className} />;
  }
  if (n.includes("shear") || n.includes("trimmer") || n.includes("prun") || n.includes("clip")) {
    return <Scissors className={className} />;
  }
  if (n.includes("oven") || n.includes("pot") || n.includes("pan") || n.includes("cook")) {
    return <CookingPot className={className} />;
  }
  if (n.includes("tent") || n.includes("camp") || n.includes("tarp")) {
    return <Tent className={className} />;
  }
  if (n.includes("table") || n.includes("bench") || n.includes("desk")) {
    return <Table className={className} />;
  }
  if (n.includes("chair") || n.includes("event") || n.includes("party")) {
    return <CalendarDays className={className} />;
  }
  if (n.includes("hammer") || n.includes("mallet")) {
    return <Hammer className={className} />;
  }
  switch (category) {
    case "power_tools":
      return <Drill className={className} />;
    case "garden":
      return <Scissors className={className} />;
    case "kitchen":
      return <CookingPot className={className} />;
    case "camping":
      return <Tent className={className} />;
    case "hand_tools":
      return <Toolbox className={className} />;
    case "automotive":
      return <Wrench className={className} />;
    case "events":
      return <Table className={className} />;
    default:
      return <Hammer className={className} />;
  }
}

/**
 * Renders the user's exact LendLoop offset-placard logo.svg geometry,
 * harmonized for light ivory and dark forest backgrounds.
 */
export function LendLoopWordmark({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const shadowFill = tone === "dark" ? "#ebc76b" : "#173f35";
  const cardFill = tone === "dark" ? "#f8f6ef" : "#ffffff";
  const inkFill = tone === "dark" ? "#102620" : "#1a241e";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 258 78"
      role="img"
      aria-label="LendLoop"
      className={cn("h-9 w-auto shrink-0 sm:h-10", className)}
    >
      <rect y="11" width="246" height="66" fill={shadowFill} />
      <rect
        x="13"
        y="2.5"
        width="243"
        height="61"
        fill={cardFill}
        stroke={inkFill}
        strokeWidth="4.5"
      />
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

export function LendLoopLogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--color-ink)] bg-[var(--color-surface)] shadow-[3px_3px_0_0_var(--color-forest)]",
        className,
      )}
    >
      <span className="font-sans text-[11px] font-extrabold tracking-tight text-[var(--color-ink)]">
        LL
      </span>
    </span>
  );
}

export function LendLoopMark({ className }: { className?: string }) {
  return <LendLoopLogoMark className={className} />;
}

export function CategoryIconTile({
  category,
  name,
  size = "md",
}: {
  category: ToolCategory;
  name?: string;
  size?: "sm" | "md" | "lg";
}) {
  const iconClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5.5 w-5.5" : "h-5 w-5";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl border",
        CATEGORY_TINTS[category],
        size === "sm" ? "h-9 w-9" : size === "lg" ? "h-12 w-12" : "h-11 w-11",
      )}
    >
      {renderToolIcon(category, name, iconClass)}
    </span>
  );
}

export function EmptyShelfIllustration({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 84"
      aria-hidden="true"
      className={cn("mx-auto h-20 w-auto", className)}
    >
      <ellipse cx="60" cy="74" rx="44" ry="5" fill="#dce8d6" opacity="0.65" />
      <rect x="20" y="54" width="80" height="7" rx="3.5" fill="#173f35" />
      <rect x="26" y="61" width="6" height="10" rx="2" fill="#173f35" opacity="0.85" />
      <rect x="88" y="61" width="6" height="10" rx="2" fill="#173f35" opacity="0.85" />
      <rect x="28" y="34" width="20" height="20" rx="5" fill="#eff1ea" stroke="#617165" strokeWidth="1.5" />
      <circle cx="38" cy="44" r="5" fill="none" stroke="#173f35" strokeWidth="1.8" strokeDasharray="20 8" strokeLinecap="round" />
      <path d="M56 54V36c0-2.5 2-4.5 4.5-4.5h12c2.5 0 4.5 2 4.5 4.5v18" fill="#fcf1d4" stroke="#6e4e05" strokeWidth="1.5" />
      <path d="M62 31.5V26c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5v5.5" fill="none" stroke="#6e4e05" strokeWidth="1.5" />
      <circle cx="91" cy="39" r="9" fill="#dce8d6" />
      <path d="M91 54V39m0 0c-3.5 0-5.5-2.5-5.5-5.5 3.5 0 5.5 2 5.5 5.5zm0-2c3.5 0 5.5-2.5 5.5-5.5-3.5 0-5.5 2-5.5 5.5z" fill="none" stroke="#173f35" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
