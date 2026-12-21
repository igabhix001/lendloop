import { v } from "convex/values";
import { internalMutation, query, type QueryCtx } from "./_generated/server";
import { logAudit } from "./lib/audit";
import { getServerToday } from "./lib/dates";
import { enqueueLoanEvent } from "./lib/outboxHelpers";

/**
 * Queries read appClock.today so Convex reactivity refreshes availability and overdue
 * badges at the canonical APP_TIMEZONE day boundary (updated by 15-min cron, covering
 * fractional UTC offsets such as +05:30 / +05:45 with <= 15m UI delay).
 * Business mutations NEVER rely on appClock; they always compute getServerToday().
 */
export async function readReactiveToday(ctx: QueryCtx): Promise<{ today: string; timezone: string }> {
  const row = await ctx.db
    .query("appClock")
    .withIndex("by_key", (q) => q.eq("key", "canonical"))
    .unique();
  if (row) {
    return { today: row.today, timezone: row.timezone };
  }
  return getServerToday();
}

export const getCanonicalToday = query({
  args: {},
  returns: v.object({
    today: v.string(),
    timezone: v.string(),
  }),
  handler: async (ctx) => readReactiveToday(ctx),
});

/**
 * Advances appClock, finalizes incomplete prior-day reminder claims, and expires stale
 * pending requests (endDate < today). Runs every 15 minutes so fractional UTC offsets
 * roll over cleanly within <= 15 minutes.
 */
export const syncClockAndMaintainDayBoundary = internalMutation({
  args: {},
  returns: v.object({
    today: v.string(),
    timezone: v.string(),
    clockAdvanced: v.boolean(),
    expiredPendingCount: v.number(),
    closedPriorDayReminders: v.number(),
  }),
  handler: async (ctx) => {
    const nowMs = Date.now();
    const { today, timezone } = getServerToday(nowMs);
    const existing = await ctx.db
      .query("appClock")
      .withIndex("by_key", (q) => q.eq("key", "canonical"))
      .unique();

    let clockAdvanced = false;
    if (!existing) {
      await ctx.db.insert("appClock", {
        key: "canonical",
        today,
        timezone,
        updatedAt: nowMs,
      });
      clockAdvanced = true;
    } else if (existing.today !== today || existing.timezone !== timezone) {
      await ctx.db.patch("appClock", existing._id, {
        today,
        timezone,
        updatedAt: nowMs,
      });
      clockAdvanced = true;
    }

    // Expire stale pending requests (bounded batch per tick; next 15m tick continues if large).
    const stalePending = await ctx.db
      .query("loans")
      .withIndex("by_status_and_end_date", (q) => q.eq("status", "pending").lt("endDate", today))
      .take(100);

    let expiredPendingCount = 0;
    for (const loan of stalePending) {
      const nextVersion = loan.version + 1;
      await ctx.db.patch("loans", loan._id, {
        status: "expired",
        version: nextVersion,
        updatedAt: nowMs,
      });
      const updated = await ctx.db.get("loans", loan._id);
      const borrower = await ctx.db.get("users", loan.borrowerId);
      if (updated && borrower) {
        await enqueueLoanEvent(ctx, {
          loan: updated,
          eventType: "loan.expired",
          recipientRole: "borrower",
          recipientUser: borrower,
          nowMs,
        });
      }
      await logAudit(ctx, {
        actorType: "system",
        actorLabel: "cron:syncClockAndMaintainDayBoundary",
        action: "system.pending_expired",
        targetType: "loan",
        targetId: loan._id,
        metadata: { endDate: loan.endDate, canonicalToday: today },
        nowMs,
      });
      expiredPendingCount += 1;
    }

    // Finalize any incomplete prior-day reminder claims left in processing state.
    const priorDayProcessing = await ctx.db
      .query("reminderRecords")
      .withIndex("by_status_and_date", (q) =>
        q.eq("status", "processing").lt("reminderDate", today),
      )
      .take(100);

    let closedPriorDayReminders = 0;
    for (const rec of priorDayProcessing) {
      await ctx.db.patch("reminderRecords", rec._id, {
        status: "failed",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: nowMs,
        lastError: "expired_prior_day",
      });
      closedPriorDayReminders += 1;
    }

    return { today, timezone, clockAdvanced, expiredPendingCount, closedPriorDayReminders };
  },
});
