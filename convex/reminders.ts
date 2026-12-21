import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import {
  MAX_REMINDER_ATTEMPTS,
  REMINDER_LEASE_MS,
  REPLAY_NONCE_TTL_MS,
} from "./lib/constants";
import { getServerToday, inclusiveCalendarDays } from "./lib/dates";
import { sanitizeCorrelationId } from "./lib/validators";

async function recordReplayNonce(
  ctx: MutationCtx,
  requestId: string,
  nowMs: number,
): Promise<boolean> {
  const existing = await ctx.db
    .query("replayNonces")
    .withIndex("by_direction_and_request_id", (q) =>
      q.eq("direction", "n8n_to_convex").eq("requestId", requestId),
    )
    .unique();
  if (existing) return true;
  await ctx.db.insert("replayNonces", {
    direction: "n8n_to_convex",
    requestId,
    expiresAt: nowMs + REPLAY_NONCE_TTL_MS,
  });
  return false;
}

/**
 * Paginated overdue loan listing for Workflow B.
 * Server derives canonical today from APP_TIMEZONE — never trusts client/workflow date.
 */
export const listOverduePage = internalMutation({
  args: {
    requestId: v.string(),
    cursor: v.union(v.string(), v.null()),
    limit: v.number(),
  },
  returns: v.object({
    replayed: v.boolean(),
    asOfDate: v.string(),
    nextCursor: v.union(v.string(), v.null()),
    items: v.array(
      v.object({
        loanId: v.id("loans"),
        toolName: v.string(),
        endDate: v.string(),
        daysOverdue: v.number(),
        recipientRef: v.string(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const nowMs = Date.now();
    const replayed = await recordReplayNonce(ctx, args.requestId, nowMs);
    const { today } = getServerToday(nowMs);
    if (replayed) {
      return { replayed: true, asOfDate: today, nextCursor: null, items: [] };
    }

    const numItems = Math.max(1, Math.min(100, Math.floor(args.limit)));
    const page = await ctx.db
      .query("loans")
      .withIndex("by_status_and_end_date", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      )
      .paginate({ cursor: args.cursor, numItems });

    const items = [];
    for (const loan of page.page) {
      const borrower = await ctx.db.get("users", loan.borrowerId);
      if (!borrower) continue;
      // inclusiveCalendarDays(endDate, today) - 1 = exact days past endDate.
      const daysOverdue = inclusiveCalendarDays(loan.endDate, today) - 1;
      items.push({
        loanId: loan._id,
        toolName: loan.toolNameSnapshot,
        endDate: loan.endDate,
        daysOverdue,
        recipientRef: borrower.recipientRef,
      });
    }

    return {
      replayed: false,
      asOfDate: today,
      nextCursor: page.isDone ? null : page.continueCursor,
      items,
    };
  },
});

/**
 * Atomic claim-before-process for Workflow B overdue reminders.
 * Convex authoritatively derives reminderDate & dedupeKey and rechecks loan eligibility.
 */
export const claimReminder = internalMutation({
  args: {
    requestId: v.string(),
    loanId: v.string(),
    n8nExecutionId: v.optional(v.string()),
  },
  returns: v.object({
    replayed: v.boolean(),
    claimed: v.boolean(),
    reason: v.optional(v.string()),
    reminderId: v.optional(v.id("reminderRecords")),
    claimToken: v.optional(v.string()),
    dedupeKey: v.optional(v.string()),
    reminderDate: v.optional(v.string()),
    recipientRef: v.optional(v.string()),
    toolName: v.optional(v.string()),
    daysOverdue: v.optional(v.number()),
  }),
  handler: async (ctx, args) => {
    const nowMs = Date.now();
    if (await recordReplayNonce(ctx, args.requestId, nowMs)) {
      return { replayed: true, claimed: false, reason: "replayed" };
    }

    const loanId = ctx.db.normalizeId("loans", args.loanId);
    if (!loanId) {
      return { replayed: false, claimed: false, reason: "invalid_loan_id" };
    }
    const loan = await ctx.db.get("loans", loanId);
    const { today } = getServerToday(nowMs);
    if (!loan || loan.status !== "approved" || loan.endDate >= today) {
      return { replayed: false, claimed: false, reason: "not_overdue" };
    }
    const borrower = await ctx.db.get("users", loan.borrowerId);
    if (!borrower) {
      return { replayed: false, claimed: false, reason: "borrower_not_found" };
    }

    const dedupeKey = `overdue:${loan._id}:${today}`;
    const executionId = sanitizeCorrelationId(args.n8nExecutionId);
    const existing = await ctx.db
      .query("reminderRecords")
      .withIndex("by_dedupe_key", (q) => q.eq("dedupeKey", dedupeKey))
      .unique();

    const claimToken = `rmd_${crypto.randomUUID().replace(/-/g, "")}`;

    if (existing) {
      if (existing.status === "sent") {
        return { replayed: false, claimed: false, reason: "already_sent" };
      }
      if (
        existing.status === "processing" &&
        existing.leaseExpiresAt &&
        existing.leaseExpiresAt > nowMs
      ) {
        return { replayed: false, claimed: false, reason: "in_progress" };
      }
      if (existing.attemptCount >= MAX_REMINDER_ATTEMPTS) {
        return { replayed: false, claimed: false, reason: "max_attempts_exhausted" };
      }
      await ctx.db.patch("reminderRecords", existing._id, {
        status: "processing",
        claimToken,
        leaseExpiresAt: nowMs + REMINDER_LEASE_MS,
        attemptCount: existing.attemptCount + 1,
        lastAttemptAt: nowMs,
        n8nExecutionId: executionId,
        lastError: undefined,
      });
      return {
        replayed: false,
        claimed: true,
        reminderId: existing._id,
        claimToken,
        dedupeKey,
        reminderDate: today,
        recipientRef: borrower.recipientRef,
        toolName: loan.toolNameSnapshot,
        daysOverdue: inclusiveCalendarDays(loan.endDate, today) - 1,
      };
    }

    const reminderId = await ctx.db.insert("reminderRecords", {
      dedupeKey,
      loanId: loan._id,
      reminderDate: today,
      status: "processing",
      claimToken,
      leaseExpiresAt: nowMs + REMINDER_LEASE_MS,
      attemptCount: 1,
      lastAttemptAt: nowMs,
      n8nExecutionId: executionId,
      createdAt: nowMs,
    });

    return {
      replayed: false,
      claimed: true,
      reminderId,
      claimToken,
      dedupeKey,
      reminderDate: today,
      recipientRef: borrower.recipientRef,
      toolName: loan.toolNameSnapshot,
      daysOverdue: inclusiveCalendarDays(loan.endDate, today) - 1,
    };
  },
});

/**
 * Finalizes a claimed reminder record with strict fencing token & reference checks.
 * Rechecks loan overdue eligibility before recording a mock notification log.
 * Stale failure callbacks NEVER overwrite a completed "sent" notification.
 */
export const finalizeReminderResult = internalMutation({
  args: {
    requestId: v.string(),
    reminderId: v.string(),
    loanId: v.string(),
    claimToken: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    n8nExecutionId: v.optional(v.string()),
    error: v.optional(v.string()),
  },
  returns: v.object({
    replayed: v.boolean(),
    invalidReference: v.boolean(),
    staleClaim: v.boolean(),
    recorded: v.boolean(),
    duplicate: v.boolean(),
    reason: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const nowMs = Date.now();
    if (await recordReplayNonce(ctx, args.requestId, nowMs)) {
      return {
        replayed: true,
        invalidReference: false,
        staleClaim: false,
        recorded: false,
        duplicate: false,
      };
    }

    const reminderId = ctx.db.normalizeId("reminderRecords", args.reminderId);
    const loanId = ctx.db.normalizeId("loans", args.loanId);
    if (!reminderId || !loanId) {
      return {
        replayed: false,
        invalidReference: true,
        staleClaim: false,
        recorded: false,
        duplicate: false,
        reason: "invalid_id",
      };
    }

    const rec = await ctx.db.get("reminderRecords", reminderId);
    if (!rec || rec.loanId !== loanId) {
      return {
        replayed: false,
        invalidReference: true,
        staleClaim: false,
        recorded: false,
        duplicate: false,
        reason: "reference_mismatch",
      };
    }

    // Never allow a stale failure (or duplicate completion) to overwrite a completed "sent" row.
    if (rec.status === "sent") {
      return {
        replayed: false,
        invalidReference: false,
        staleClaim: false,
        recorded: true,
        duplicate: true,
        reason: "already_sent",
      };
    }

    if (rec.status !== "processing" || rec.claimToken !== args.claimToken) {
      return {
        replayed: false,
        invalidReference: false,
        staleClaim: true,
        recorded: false,
        duplicate: false,
        reason: "stale_claim",
      };
    }

    const executionId = sanitizeCorrelationId(args.n8nExecutionId);
    const { today } = getServerToday(nowMs);
    const loan = await ctx.db.get("loans", loanId);

    if (args.status === "failed") {
      const safeErr = (args.error ?? "reminder_delivery_failed")
        .replace(/[\r\n]+/g, " ")
        .slice(0, 240);
      await ctx.db.patch("reminderRecords", rec._id, {
        status: "failed",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: nowMs,
        n8nExecutionId: executionId,
        lastError: safeErr,
      });
      await ctx.db.insert("automationEvents", {
        loanId: rec.loanId,
        eventKey: `reminder:${rec.dedupeKey}:failed:${rec.attemptCount}`,
        kind: "reminder_failed",
        summary: `Overdue reminder failed (attempt ${rec.attemptCount}/${MAX_REMINDER_ATTEMPTS})`,
        createdAt: nowMs,
        updatedAt: nowMs,
      });
      return {
        replayed: false,
        invalidReference: false,
        staleClaim: false,
        recorded: true,
        duplicate: false,
      };
    }

    // Recheck loan overdue eligibility before completing the durable notification log.
    if (!loan || loan.status !== "approved" || loan.endDate >= today) {
      await ctx.db.patch("reminderRecords", rec._id, {
        status: "failed",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: nowMs,
        n8nExecutionId: executionId,
        lastError: "loan_no_longer_overdue",
      });
      return {
        replayed: false,
        invalidReference: false,
        staleClaim: false,
        recorded: false,
        duplicate: false,
        reason: "loan_no_longer_overdue",
      };
    }

    const borrower = await ctx.db.get("users", loan.borrowerId);
    const daysOverdue = inclusiveCalendarDays(loan.endDate, today) - 1;

    await ctx.db.patch("reminderRecords", rec._id, {
      status: "sent",
      claimToken: undefined,
      leaseExpiresAt: undefined,
      sentAt: nowMs,
      n8nExecutionId: executionId,
      lastError: undefined,
    });

    const existingLog = await ctx.db
      .query("notificationLogs")
      .withIndex("by_dedupe_key", (q) => q.eq("dedupeKey", rec.dedupeKey))
      .unique();
    if (!existingLog) {
      await ctx.db.insert("notificationLogs", {
        dedupeKey: rec.dedupeKey,
        channel: "mock_log",
        workflow: "overdue_reminder",
        eventType: "loan.overdue_reminder",
        loanId: rec.loanId,
        recipientRef: borrower?.recipientRef ?? "rcpt_unknown",
        summary: `Overdue reminder sent (${daysOverdue} day${daysOverdue === 1 ? "" : "s"} overdue)`,
        createdAt: nowMs,
      });
    }

    const evtKey = `reminder:${rec.dedupeKey}:sent`;
    const existingEvt = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_key", (q) => q.eq("eventKey", evtKey))
      .unique();
    if (!existingEvt) {
      await ctx.db.insert("automationEvents", {
        loanId: rec.loanId,
        eventKey: evtKey,
        kind: "reminder_sent",
        summary: "Reminder sent",
        createdAt: nowMs,
        updatedAt: nowMs,
      });
    }

    return {
      replayed: false,
      invalidReference: false,
      staleClaim: false,
      recorded: true,
      duplicate: Boolean(existingLog),
    };
  },
});

/** Releases expired processing reminder leases so bounded same-day retries can reclaim them. */
export const sweepReminders = internalMutation({
  args: {},
  returns: v.object({ expiredLeases: v.number() }),
  handler: async (ctx) => {
    const nowMs = Date.now();
    const stuck = await ctx.db
      .query("reminderRecords")
      .withIndex("by_status_and_lease", (q) =>
        q.eq("status", "processing").lte("leaseExpiresAt", nowMs),
      )
      .take(100);
    for (const rec of stuck) {
      await ctx.db.patch("reminderRecords", rec._id, {
        status: "failed",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: nowMs,
        lastError: "lease_expired",
      });
    }
    return { expiredLeases: stuck.length };
  },
});
