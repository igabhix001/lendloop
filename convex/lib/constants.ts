export const TOOL_CATEGORIES = [
  "power_tools",
  "garden",
  "kitchen",
  "camping",
  "hand_tools",
  "automotive",
  "events",
  "other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  power_tools: "Power tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  hand_tools: "Hand tools",
  automotive: "Automotive",
  events: "Events",
  other: "Other",
};

export const TOOL_CONDITIONS = ["like_new", "good", "fair", "heavily_used"] as const;
export type ToolCondition = (typeof TOOL_CONDITIONS)[number];

export const TOOL_CONDITION_LABELS: Record<ToolCondition, string> = {
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  heavily_used: "Heavily used",
};

export const MAX_LOAN_INCLUSIVE_DAYS = 30;
/** Bounds future approved reservation growth per tool so overlap checks stay small without truncation. */
export const MAX_FUTURE_BOOKING_DAYS = 180;

export const MAX_OUTBOX_ATTEMPTS = 5; // 1 initial + 4 retries
export const OUTBOX_BACKOFF_MS = [30_000, 120_000, 600_000, 1_800_000] as const;
export const OUTBOX_LEASE_MS = 90_000;
export const OUTBOX_FETCH_TIMEOUT_MS = 15_000;

export const MAX_REMINDER_ATTEMPTS = 3;
export const REMINDER_LEASE_MS = 90_000;
export const REPLAY_NONCE_TTL_MS = 900_000; // 15m TTL gives margin beyond +/-300s skew

export const LOAN_STATUSES = [
  "pending",
  "approved",
  "declined",
  "cancelled",
  "expired",
  "returned",
] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];
