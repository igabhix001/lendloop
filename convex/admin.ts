import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { readReactiveToday } from "./clock";
import { logAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { appError } from "./lib/errors";
import { enqueueLoanEvent } from "./lib/outboxHelpers";
import { loanStatusValidator, toolCategoryValidator } from "./lib/validators";

export const listAllLoans = query({
  args: {},
  returns: v.object({
    today: v.string(),
    items: v.array(
      v.object({
        _id: v.id("loans"),
        toolId: v.id("tools"),
        toolName: v.string(),
        toolArchived: v.boolean(),
        borrowerDisplayName: v.string(),
        lenderDisplayName: v.string(),
        startDate: v.string(),
        endDate: v.string(),
        status: loanStatusValidator,
        isOverdue: v.boolean(),
        canForceReturn: v.boolean(),
        flaggedForAdminReview: v.boolean(),
        flagReason: v.optional(v.string()),
        recentAutomation: v.array(
          v.object({ kind: v.string(), summary: v.string(), updatedAt: v.number() }),
        ),
      }),
    ),
  }),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const { today } = await readReactiveToday(ctx);
    const loans = await ctx.db.query("loans").withIndex("by_created_at").order("desc").take(200);

    const items = [];
    for (const loan of loans) {
      const [tool, borrower, lender, recent] = await Promise.all([
        ctx.db.get("tools", loan.toolId),
        ctx.db.get("users", loan.borrowerId),
        ctx.db.get("users", loan.lenderId),
        ctx.db
          .query("automationEvents")
          .withIndex("by_loan_and_created", (q) => q.eq("loanId", loan._id))
          .order("desc")
          .take(3),
      ]);
      items.push({
        _id: loan._id,
        toolId: loan.toolId,
        toolName: tool?.name ?? loan.toolNameSnapshot,
        toolArchived: tool ? tool.archivedAt !== undefined : true,
        borrowerDisplayName: borrower?.displayName ?? "Neighbor",
        lenderDisplayName: lender?.displayName ?? "Neighbor",
        startDate: loan.startDate,
        endDate: loan.endDate,
        status: loan.status,
        isOverdue: loan.status === "approved" && loan.endDate < today,
        canForceReturn: loan.status === "approved" && loan.startDate <= today,
        flaggedForAdminReview: Boolean(loan.flaggedForAdminReview),
        flagReason: loan.flagReason,
        recentAutomation: recent.map((e) => ({
          kind: e.kind,
          summary: e.summary,
          updatedAt: e.updatedAt,
        })),
      });
    }
    return { today, items };
  },
});

export const listAllListings = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("tools"),
      name: v.string(),
      category: toolCategoryValidator,
      ownerDisplayName: v.string(),
      ownerIsTrustedLender: v.boolean(),
      archivedAt: v.optional(v.number()),
      archiveReason: v.optional(
        v.union(v.literal("owner_deleted"), v.literal("admin_removed")),
      ),
      unreturnedApprovedCount: v.number(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const tools = await ctx.db.query("tools").withIndex("by_created_at").order("desc").take(200);
    const result = [];
    for (const tool of tools) {
      const [owner, approved] = await Promise.all([
        ctx.db.get("users", tool.ownerId),
        ctx.db
          .query("loans")
          .withIndex("by_tool_and_status", (q) =>
            q.eq("toolId", tool._id).eq("status", "approved"),
          )
          .collect(),
      ]);
      result.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        ownerDisplayName: owner?.displayName ?? "Neighbor",
        ownerIsTrustedLender: owner?.isTrustedLender ?? false,
        archivedAt: tool.archivedAt,
        archiveReason: tool.archiveReason,
        unreturnedApprovedCount: approved.length,
      });
    }
    return result;
  },
});

export const listLenders = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("users"),
      displayName: v.string(),
      role: v.union(v.literal("user"), v.literal("admin")),
      isTrustedLender: v.boolean(),
      listingCount: v.number(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(200);
    const result = [];
    for (const user of users) {
      const owned = await ctx.db
        .query("tools")
        .withIndex("by_owner_and_archived", (q) =>
          q.eq("ownerId", user._id).eq("archivedAt", undefined),
        )
        .take(50);
      result.push({
        _id: user._id,
        displayName: user.displayName,
        role: user.role,
        isTrustedLender: user.isTrustedLender,
        listingCount: owned.length,
      });
    }
    result.sort((a, b) => a.displayName.localeCompare(b.displayName));
    return result;
  },
});

/**
 * Admin listing removal: ALWAYS soft-deletes, preserves ALL approved loans,
 * cancels pending requests (emitting loan.cancelled outbox events), and flags
 * every unreturned approved loan for admin review.
 */
export const removeListing = mutation({
  args: { toolId: v.id("tools") },
  returns: v.object({
    cancelledPendingCount: v.number(),
    flaggedApprovedCount: v.number(),
  }),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool) {
      throw appError("NOT_FOUND", "Tool listing not found.");
    }
    if (tool.archivedAt !== undefined) {
      throw appError("CONFLICT", "Listing is already archived.");
    }

    const nowMs = Date.now();
    await ctx.db.patch("tools", tool._id, {
      archivedAt: nowMs,
      archivedBy: admin._id,
      archiveReason: "admin_removed",
      updatedAt: nowMs,
    });

    const pendingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", tool._id).eq("status", "pending"))
      .collect();

    for (const pending of pendingLoans) {
      await ctx.db.patch("loans", pending._id, {
        status: "cancelled",
        version: pending.version + 1,
        updatedAt: nowMs,
      });
      const updated = (await ctx.db.get("loans", pending._id))!;
      const borrower = await ctx.db.get("users", pending.borrowerId);
      if (borrower) {
        await enqueueLoanEvent(ctx, {
          loan: updated,
          eventType: "loan.cancelled",
          recipientRole: "borrower",
          recipientUser: borrower,
          nowMs,
        });
      }
    }

    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", tool._id).eq("status", "approved"))
      .collect();

    for (const approved of approvedLoans) {
      await ctx.db.patch("loans", approved._id, {
        flaggedForAdminReview: true,
        flagReason: "Listing removed by administrator with active or upcoming obligation.",
        updatedAt: nowMs,
      });
    }

    await logAudit(ctx, {
      actorType: "admin",
      actorUserId: admin._id,
      actorLabel: `admin:${admin._id}`,
      action: "admin.remove_listing",
      targetType: "tool",
      targetId: tool._id,
      metadata: {
        cancelledPendingCount: pendingLoans.length,
        flaggedApprovedCount: approvedLoans.length,
      },
      nowMs,
    });

    return {
      cancelledPendingCount: pendingLoans.length,
      flaggedApprovedCount: approvedLoans.length,
    };
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    isTrustedLender: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get("users", args.userId);
    if (!target) {
      throw appError("NOT_FOUND", "User not found.");
    }
    const nowMs = Date.now();
    await ctx.db.patch("users", target._id, {
      isTrustedLender: args.isTrustedLender,
      updatedAt: nowMs,
    });
    await logAudit(ctx, {
      actorType: "admin",
      actorUserId: admin._id,
      actorLabel: `admin:${admin._id}`,
      action: "admin.set_trusted_lender",
      targetType: "user",
      targetId: target._id,
      metadata: {
        previous: target.isTrustedLender,
        next: args.isTrustedLender,
      },
      nowMs,
    });
    return null;
  },
});

export const listOutboxIssues = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("webhookOutbox"),
      eventId: v.string(),
      eventType: v.string(),
      loanId: v.id("loans"),
      status: v.union(
        v.literal("pending"),
        v.literal("processing"),
        v.literal("delivered"),
        v.literal("dead_letter"),
      ),
      attemptCount: v.number(),
      lastError: v.optional(v.string()),
      failedAt: v.optional(v.number()),
      lastAttemptAt: v.optional(v.number()),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const dead = await ctx.db
      .query("webhookOutbox")
      .withIndex("by_status_and_next_attempt", (q) => q.eq("status", "dead_letter"))
      .order("desc")
      .take(50);
    const pending = await ctx.db
      .query("webhookOutbox")
      .withIndex("by_status_and_next_attempt", (q) => q.eq("status", "pending"))
      .order("desc")
      .take(25);
    return [...dead, ...pending].map((row) => ({
      _id: row._id,
      eventId: row.eventId,
      eventType: row.eventType,
      loanId: row.loanId,
      status: row.status,
      attemptCount: row.attemptCount,
      lastError: row.lastError,
      failedAt: row.failedAt,
      lastAttemptAt: row.lastAttemptAt,
      createdAt: row.createdAt,
    }));
  },
});

export const retryOutbox = mutation({
  args: { outboxId: v.id("webhookOutbox") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const row = await ctx.db.get("webhookOutbox", args.outboxId);
    if (!row) {
      throw appError("NOT_FOUND", "Outbox record not found.");
    }
    if (row.status !== "dead_letter") {
      throw appError("CONFLICT", "Only dead-letter events can be manually retried.");
    }
    const nowMs = Date.now();
    await ctx.db.patch("webhookOutbox", row._id, {
      status: "pending",
      attemptCount: 0,
      nextAttemptAt: nowMs,
      claimToken: undefined,
      leaseExpiresAt: undefined,
      failedAt: undefined,
      lastError: undefined,
    });
    await logAudit(ctx, {
      actorType: "admin",
      actorUserId: admin._id,
      actorLabel: `admin:${admin._id}`,
      action: "admin.retry_outbox",
      targetType: "outbox",
      targetId: row._id,
      metadata: { eventId: row.eventId, eventType: row.eventType },
      nowMs,
    });
    await ctx.scheduler.runAfter(0, internal.outbox.deliver, { outboxId: row._id });
    return null;
  },
});

export const listReminderIssues = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("reminderRecords"),
      dedupeKey: v.string(),
      loanId: v.id("loans"),
      reminderDate: v.string(),
      status: v.union(v.literal("processing"), v.literal("sent"), v.literal("failed")),
      attemptCount: v.number(),
      lastError: v.optional(v.string()),
      failedAt: v.optional(v.number()),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const failed = await ctx.db
      .query("reminderRecords")
      .withIndex("by_status_and_date", (q) => q.eq("status", "failed"))
      .order("desc")
      .take(50);
    return failed.map((r) => ({
      _id: r._id,
      dedupeKey: r.dedupeKey,
      loanId: r.loanId,
      reminderDate: r.reminderDate,
      status: r.status,
      attemptCount: r.attemptCount,
      lastError: r.lastError,
      failedAt: r.failedAt,
    }));
  },
});

export const listAuditLogs = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("auditLogs"),
      actorType: v.union(v.literal("user"), v.literal("admin"), v.literal("system")),
      actorLabel: v.string(),
      action: v.string(),
      targetType: v.string(),
      targetId: v.string(),
      metadataJson: v.string(),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const logs = await ctx.db
      .query("auditLogs")
      .withIndex("by_created_at")
      .order("desc")
      .take(100);
    return logs.map((l) => ({
      _id: l._id,
      actorType: l.actorType,
      actorLabel: l.actorLabel,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      metadataJson: l.metadataJson,
      createdAt: l.createdAt,
    }));
  },
});
