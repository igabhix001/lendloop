import { v } from "convex/values";
import { appError } from "./errors";

export const toolCategoryValidator = v.union(
  v.literal("power_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("hand_tools"),
  v.literal("automotive"),
  v.literal("events"),
  v.literal("other"),
);

export const toolConditionValidator = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("heavily_used"),
);

export const userRoleValidator = v.union(v.literal("user"), v.literal("admin"));

export const loanStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("expired"),
  v.literal("returned"),
);

export const outboxEventTypeValidator = v.union(
  v.literal("loan.requested"),
  v.literal("loan.approved"),
  v.literal("loan.declined"),
  v.literal("loan.cancelled"),
  v.literal("loan.expired"),
  v.literal("loan.returned"),
);

export const automationEventKindValidator = v.union(
  v.literal("notification_queued"),
  v.literal("notification_sent"),
  v.literal("notification_failed"),
  v.literal("reminder_sent"),
  v.literal("reminder_failed"),
);

export const auditActionValidator = v.union(
  v.literal("admin.remove_listing"),
  v.literal("admin.force_return"),
  v.literal("admin.set_trusted_lender"),
  v.literal("admin.retry_outbox"),
  v.literal("system.role_changed"),
  v.literal("system.pending_expired"),
);

export function requireTrimmedString(
  raw: string,
  field: string,
  minLen: number,
  maxLen: number,
): string {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw appError(
      "VALIDATION_ERROR",
      `${field} must be between ${minLen} and ${maxLen} characters.`,
      field,
    );
  }
  return trimmed;
}

export function normalizeOptionalNote(
  raw: string | undefined,
  field: string,
  maxLen: number,
): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  if (trimmed.length > maxLen) {
    throw appError("VALIDATION_ERROR", `${field} must be at most ${maxLen} characters.`, field);
  }
  return trimmed;
}

export function sanitizeCorrelationId(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!/^[A-Za-z0-9_.:-]{4,80}$/.test(trimmed)) return undefined;
  return trimmed;
}

export async function deriveOpaqueRecipientRef(tokenIdentifier: string): Promise<string> {
  const bytes = new TextEncoder().encode(`lendloop-rcpt-v1:${tokenIdentifier}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `rcpt_${hex}`;
}
