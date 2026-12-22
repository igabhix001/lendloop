import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { readReactiveToday } from "./clock";
import { requireUser } from "./lib/auth";
import { getServerToday } from "./lib/dates";
import { appError } from "./lib/errors";
import { enqueueLoanEvent } from "./lib/outboxHelpers";
import {
  requireTrimmedString,
  toolCategoryValidator,
  toolConditionValidator,
} from "./lib/validators";

async function getApprovedLoansForTool(ctx: QueryCtx | MutationCtx, toolId: Doc<"tools">["_id"]) {
  // Non-truncated read over unreturned approved loans only (bounded by MAX_FUTURE_BOOKING_DAYS).
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
}

function summarizeToolCustody(approvedLoans: Doc<"loans">[], today: string) {
  let hasActive = false;
  let hasOverdue = false;
  let activeLoan: Doc<"loans"> | null = null;
  const bookedWindows: Array<{ startDate: string; endDate: string }> = [];

  for (const loan of approvedLoans) {
    if (loan.endDate < today) {
      hasOverdue = true;
      hasActive = true;
      activeLoan = loan;
    } else if (loan.startDate <= today) {
      hasActive = true;
      activeLoan = loan;
    } else {
      bookedWindows.push({ startDate: loan.startDate, endDate: loan.endDate });
    }
  }
  bookedWindows.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return {
    hasActive,
    hasOverdue,
    activeLoan,
    bookedWindows,
  };
}

/**
 * PUBLIC read-only catalog of currently available tools.
 * STRICT data minimization: emits EXACTLY { name, category } — zero _id, owner,
 * description, condition, timestamps, or trusted badge.
 */
export const listPublicAvailable = query({
  args: {},
  returns: v.array(
    v.object({
      name: v.string(),
      category: toolCategoryValidator,
    }),
  ),
  handler: async (ctx) => {
    const { today } = await readReactiveToday(ctx);
    const activeTools = await ctx.db
      .query("tools")
      .withIndex("by_archived_and_category", (q) => q.eq("archivedAt", undefined))
      .take(100);

    const available: Array<{ name: string; category: Doc<"tools">["category"] }> = [];
    for (const tool of activeTools) {
      const approved = await getApprovedLoansForTool(ctx, tool._id);
      const { hasActive } = summarizeToolCustody(approved, today);
      if (!hasActive) {
        available.push({ name: tool.name, category: tool.category });
      }
    }
    return available;
  },
});

/**
 * Authenticated tool catalog with live availability status, future booked windows,
 * owner display name, and Trusted Lender badge.
 * Privacy note: suppresses currentReturnDate and hasOverdueBlock when overdue for
 * unrelated neighbors so overdue custody status cannot be inferred by non-participants.
 */
export const listAuthenticated = query({
  args: {
    category: v.optional(toolCategoryValidator),
  },
  returns: v.object({
    today: v.string(),
    timezone: v.string(),
    items: v.array(
      v.object({
        _id: v.id("tools"),
        name: v.string(),
        category: toolCategoryValidator,
        condition: toolConditionValidator,
        description: v.string(),
        ownerDisplayName: v.string(),
        ownerIsTrustedLender: v.boolean(),
        isOwner: v.boolean(),
        availabilityStatus: v.union(v.literal("available"), v.literal("currently_lent")),
        hasOverdueBlock: v.boolean(),
        currentReturnDate: v.optional(v.string()),
        isParticipantOverdue: v.boolean(),
        bookedWindows: v.array(v.object({ startDate: v.string(), endDate: v.string() })),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const { today, timezone } = await readReactiveToday(ctx);

    const tools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_archived_and_category", (q) =>
            q.eq("archivedAt", undefined).eq("category", args.category!),
          )
          .take(200)
      : await ctx.db
          .query("tools")
          .withIndex("by_archived_and_category", (q) => q.eq("archivedAt", undefined))
          .take(200);

    const ownerCache = new Map<Doc<"users">["_id"], Doc<"users"> | null>();
    const items = [];

    for (const tool of tools) {
      let owner = ownerCache.get(tool.ownerId);
      if (owner === undefined) {
        owner = await ctx.db.get("users", tool.ownerId);
        ownerCache.set(tool.ownerId, owner);
      }
      const approved = await getApprovedLoansForTool(ctx, tool._id);
      const custody = summarizeToolCustody(approved, today);

      const isOwner = tool.ownerId === user._id;
      const isActiveBorrower = custody.activeLoan?.borrowerId === user._id;
      const isParticipant = isOwner || isActiveBorrower || user.role === "admin";

      // Non-participants see "currently_lent" without overdue date leakage.
      const currentReturnDate =
        custody.hasActive && custody.activeLoan && (!custody.hasOverdue || isParticipant)
          ? custody.activeLoan.endDate
          : undefined;

      items.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        ownerDisplayName: owner?.displayName ?? "Neighbor",
        ownerIsTrustedLender: owner?.isTrustedLender ?? false,
        isOwner,
        availabilityStatus: custody.hasActive
          ? ("currently_lent" as const)
          : ("available" as const),
        hasOverdueBlock: custody.hasOverdue && isParticipant,
        currentReturnDate,
        isParticipantOverdue: custody.hasOverdue && isParticipant,
        bookedWindows: custody.bookedWindows,
      });
    }

    return { today, timezone, items };
  },
});

export const listMyListings = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("tools"),
      name: v.string(),
      category: toolCategoryValidator,
      condition: toolConditionValidator,
      description: v.string(),
      archivedAt: v.optional(v.number()),
      archiveReason: v.optional(
        v.union(v.literal("owner_deleted"), v.literal("admin_removed")),
      ),
      unreturnedApprovedCount: v.number(),
      hasOverdueLoan: v.boolean(),
      availabilityStatus: v.union(
        v.literal("available"),
        v.literal("currently_lent"),
        v.literal("archived"),
      ),
    }),
  ),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { today } = await readReactiveToday(ctx);
    const active = await ctx.db
      .query("tools")
      .withIndex("by_owner_and_archived", (q) =>
        q.eq("ownerId", user._id).eq("archivedAt", undefined),
      )
      .take(100);
    // Fetch all owner listings including archived using bounded take for history visibility.
    const allOwned = await ctx.db
      .query("tools")
      .withIndex("by_owner_and_archived", (q) => q.eq("ownerId", user._id))
      .take(150);

    const seen = new Set<string>();
    const combined: Doc<"tools">[] = [];
    for (const t of [...active, ...allOwned]) {
      if (!seen.has(t._id)) {
        seen.add(t._id);
        combined.push(t);
      }
    }
    combined.sort((a, b) => b.createdAt - a.createdAt);

    const result = [];
    for (const tool of combined) {
      const approved = await getApprovedLoansForTool(ctx, tool._id);
      const custody = summarizeToolCustody(approved, today);
      result.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        archivedAt: tool.archivedAt,
        archiveReason: tool.archiveReason,
        unreturnedApprovedCount: approved.length,
        hasOverdueLoan: custody.hasOverdue,
        availabilityStatus: tool.archivedAt !== undefined
          ? ("archived" as const)
          : custody.hasActive
            ? ("currently_lent" as const)
            : ("available" as const),
      });
    }
    return result;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
  },
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const name = requireTrimmedString(args.name, "name", 3, 80);
    const description = requireTrimmedString(args.description, "description", 10, 500);
    const nowMs = Date.now();
    return await ctx.db.insert("tools", {
      name,
      category: args.category,
      condition: args.condition,
      description,
      ownerId: user._id,
      createdAt: nowMs,
      updatedAt: nowMs,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool) {
      throw appError("NOT_FOUND", "Tool listing not found.");
    }
    if (tool.ownerId !== user._id) {
      throw appError("FORBIDDEN", "You can only edit your own listings.");
    }
    if (tool.archivedAt !== undefined) {
      throw appError("CONFLICT", "Archived listings cannot be edited.");
    }
    const name = requireTrimmedString(args.name, "name", 3, 80);
    const description = requireTrimmedString(args.description, "description", 10, 500);
    await ctx.db.patch("tools", tool._id, {
      name,
      category: args.category,
      condition: args.condition,
      description,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.object({ mode: v.union(v.literal("hard_deleted"), v.literal("archived")) }),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool) {
      throw appError("NOT_FOUND", "Tool listing not found.");
    }
    if (tool.ownerId !== user._id) {
      throw appError("FORBIDDEN", "You can only delete your own listings.");
    }
    if (tool.archivedAt !== undefined) {
      throw appError("CONFLICT", "This listing is already archived.");
    }

    // Block owner deletion if ANY approved unreturned loan exists (active, overdue, OR future).
    const approvedLoans = await getApprovedLoansForTool(ctx, tool._id);
    if (approvedLoans.length > 0) {
      const { today } = getServerToday();
      const hasOverdue = approvedLoans.some((l) => l.endDate < today);
      const hasFuture = approvedLoans.some((l) => l.startDate > today);
      const detail = hasOverdue
        ? "an overdue unreturned loan exists"
        : hasFuture
          ? "an active or upcoming approved reservation exists"
          : "an active unreturned loan exists";
      throw appError(
        "CONFLICT",
        `Cannot delete this listing while ${detail}. Complete all returns first.`,
      );
    }

    const pendingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", tool._id).eq("status", "pending"))
      .collect();

    // Check whether any historical loan references this tool.
    const anyLoan = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", tool._id))
      .first();

    if (!anyLoan) {
      await ctx.db.delete("tools", tool._id);
      return { mode: "hard_deleted" as const };
    }

    const nowMs = Date.now();
    await ctx.db.patch("tools", tool._id, {
      archivedAt: nowMs,
      archivedBy: user._id,
      archiveReason: "owner_deleted",
      updatedAt: nowMs,
    });

    for (const pending of pendingLoans) {
      const nextVersion = pending.version + 1;
      await ctx.db.patch("loans", pending._id, {
        status: "cancelled",
        version: nextVersion,
        updatedAt: nowMs,
      });
      const updated = await ctx.db.get("loans", pending._id);
      const borrower = await ctx.db.get("users", pending.borrowerId);
      if (updated && borrower) {
        await enqueueLoanEvent(ctx, {
          loan: updated,
          eventType: "loan.cancelled",
          recipientRole: "borrower",
          recipientUser: borrower,
          nowMs,
        });
      }
    }

    return { mode: "archived" as const };
  },
});
