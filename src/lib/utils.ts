import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CATEGORY_OPTIONS = [
  { value: "power_tools", label: "Power tools" },
  { value: "garden", label: "Garden" },
  { value: "kitchen", label: "Kitchen" },
  { value: "camping", label: "Camping" },
  { value: "hand_tools", label: "Hand tools" },
  { value: "automotive", label: "Automotive" },
  { value: "events", label: "Events" },
  { value: "other", label: "Other" },
] as const;

export type ToolCategory = (typeof CATEGORY_OPTIONS)[number]["value"];

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  power_tools: "Power tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  hand_tools: "Hand tools",
  automotive: "Automotive",
  events: "Events",
  other: "Other",
};

export const CONDITION_OPTIONS = [
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "heavily_used", label: "Heavily used" },
] as const;

export type ToolCondition = (typeof CONDITION_OPTIONS)[number]["value"];

export const CONDITION_LABELS: Record<ToolCondition, string> = {
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  heavily_used: "Heavily used",
};

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatInclusiveDays(startDate: string, endDate: string): number {
  const s = startDate.split("-").map(Number);
  const e = endDate.split("-").map(Number);
  if (s.length !== 3 || e.length !== 3) return 0;
  const ms = Date.UTC(e[0]!, e[1]! - 1, e[2]!) - Date.UTC(s[0]!, s[1]! - 1, s[2]!);
  return Math.round(ms / 86_400_000) + 1;
}

export function formatRelativeTime(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.round((nowMs - timestampMs) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "1 day ago";
  return `${diffDay} days ago`;
}

export function extractErrorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (err && typeof err === "object") {
    const data = (err as { data?: unknown }).data;
    if (data && typeof data === "object" && "message" in data) {
      const msg = (data as { message?: unknown }).message;
      if (typeof msg === "string" && msg.trim().length > 0) return msg;
    }
    if ("message" in err && typeof (err as { message?: unknown }).message === "string") {
      const raw = (err as { message: string }).message;
      const match = /"message":"([^"]+)"/.exec(raw);
      if (match?.[1]) return match[1];
      if (!raw.includes("Uncaught ConvexError")) return raw;
    }
  }
  return fallback;
}
