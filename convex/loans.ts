import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { readReactiveToday } from "./clock";
import { logAudit } from "./lib/audit";
import { requireUser } from "./lib/auth";
import { MAX_FUTURE_BOOKING_DAYS, MAX_LOAN_INCLUSIVE_DAYS } from "./lib/constants";
import {
  addCalendarDays,
  datesOverlapInclusive,
  getServerToday,
  inclusiveCalendarDays,
  isValidIsoDate,
} from "./lib/dates";
import { appError } from "./lib/errors";
import { enqueueLoanEvent } from "./lib/outboxHelpers";
import { loanStatusValidator, normalizeOptionalNote } from "./lib/validators";

const loanRowValidator = v.object({
  _id: v.id("loans"),
  toolId: v.id("tools"),
  toolName: v.string(),
  toolArchived: v.boolean(),
  startDate: v.string(),
  endDate: v.string(),
  status: loanStatusValidator,
  isOverdue: v.boolean(),
  isStalePending: v.boolean(),
  blockedByOverdueCustody: v.boolean(),
  canMarkReturned: v.boolean(),
  flaggedForAdminReview: v.boolean(),
  flagReason: v.optional(v.string()),
  note: v.optional(v.string()),
  decisionNote: v.optional(v.string()),
  counterpartyDisplayName: v.string(),
  createdAt: v.number(),
  returnedAt: v.optional(v.number()),
  recentAutomation: v.array(
    v.object({
      kind: v.string(),
      summary: v.string(),
      updatedAt: v.number(),
    }),
  ),
});

async function buildLoanView(
  ctx: { db: Parameters<typeof requireUser>[0]["db"] },
  loan: Doc<"loans">,
  counterpartyId: Doc<"users">["_id"],
  today: string,
  hasAnyOverdueOnTool: boolean,
  isLenderOrAdmin: boolean,
) {
  const [tool, counterparty, recentEvents] = await Promise.all([
    ctx.db.get("tools", loan.toolId),
    ctx.db.get("users", counterpartyId),
    ctx.db
      .query("automationEvents")
      .withIndex("by_loan_and_created", (q) => q.eq("loanId", loan._id))
      .order("desc")
      .take(4),
  ]);

  const isOverdue = loan.status === "approved" && loan.endDate < today;
  const isStalePending = loan.status === "pending" && loan.endDate < today;
  const blockedByOverdueCustody =
    loan.status === "approved" && loan.startDate > today && hasAnyOverdueOnTool;
  const canMarkReturned =
    isLenderOrAdmin && loan.status === "approved" && loan.startDate <= today;

  return {
    _id: loan._id,
    toolId: loan.toolId,
    toolName: tool?.name ?? loan.toolNameSnapshot,
    toolArchived: tool ? tool.archivedAt !== undefined : true,
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    isOverdue,
    isStalePending,
    blockedByOverdueCustody,
    canMarkReturned,
    flaggedForAdminReview: Boolean(loan.flaggedForAdminReview),
    flagReason: loan.flagReason,
    note: loan.note,
    decisionNote: loan.decisionNote,
    counterpartyDisplayName: counterparty?.displayName ?? "Neighbor",
    createdAt: loan.createdAt,
    returnedAt: loan.returnedAt,
    recentAutomation: recentEvents.map((e) => ({
      kind: e.kind,
      summary: e.summary,
      updatedAt: e.updatedAt,
    })),
  };
}

async function toolHasOverdueApprovedLoan(
  ctx: { db: Parameters<typeof requireUser>[0]["db"] },
  toolId: Doc<"tools">["_id"],
  today: string,
): Promise<boolean> {
  const approved = await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) => q.eq("toolId", toolId).eq("status", "approved"))
    .collect();
  return approved.some((l) => l.endDate < today);
}

export const listMyRequests = query({
  args: {},
  returns: v.object({
    today: v.string(),
    items: v.array(loanRowValidator),
  }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { today } = await readReactiveToday(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower_and_created", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(100);

    const overdueCache = new Map<Doc<"tools">["_id"], boolean>();
    const items = [];
    for (const loan of loans) {
      let hasOverdue = overdueCache.get(loan.toolId);
      if (hasOverdue === undefined) {
        hasOverdue = await toolHasOverdueApprovedLoan(ctx, loan.toolId, today);
        overdueCache.set(loan.toolId, hasOverdue);
      }
      items.push(
        await buildLoanView(ctx, loan, loan.lenderId, today, hasOverdue, false),
      );
    }
    return { today, items };
  },
});

export const listIncomingRequests = query({
  args: {},
  returns: v.object({
    today: v.string(),
    items: v.array(loanRowValidator),
  }),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const { today } = await readReactiveToday(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender_and_created", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .take(100);

    const overdueCache = new Map<Doc<"tools">["_id"], boolean>();
    const items = [];
    for (const loan of loans) {
      let hasOverdue = overdueCache.get(loan.toolId);
      if (hasOverdue === undefined) {
        hasOverdue = await toolHasOverdueApprovedLoan(ctx, loan.toolId, today);
        overdueCache.set(loan.toolId, hasOverdue);
      }
      items.push(
        await buildLoanView(ctx, loan, loan.borrowerId, today, hasOverdue, true),
      );
    }
    return { today, items };
  },
});

export const request = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  returns: v.id("loans"),
  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool) {
      throw appError("NOT_FOUND", "Tool listing not found.");
    }
    if (tool.archivedAt !== undefined) {
      throw appError("CONFLICT", "This tool listing is no longer available.");
    }
    if (tool.ownerId === borrower._id) {
      throw appError("CONFLICT", "You cannot request to borrow your own tool.");
    }

    const startDate = args.startDate.trim();
    const endDate = args.endDate.trim();
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      throw appError("VALIDATION_ERROR", "Please select valid calendar dates.", "dates");
    }

    const { today } = getServerToday();
    if (startDate < today) {
      throw appError("VALIDATION_ERROR", "Start date cannot be in the past.", "startDate");
    }
    if (endDate < startDate) {
      throw appError(
        "VALIDATION_ERROR",
        "End date must be on or after the start date.",
        "endDate",
      );
    }
    const maxHorizonDate = addCalendarDays(today, MAX_FUTURE_BOOKING_DAYS);
    if (endDate > maxHorizonDate) {
      throw appError(
        "VALIDATION_ERROR",
        `Reservations cannot extend beyond ${MAX_FUTURE_BOOKING_DAYS} days from today (${maxHorizonDate}).`,
        "endDate",
      );
    }
    const duration = inclusiveCalendarDays(startDate, endDate);
    if (duration > MAX_LOAN_INCLUSIVE_DAYS) {
      throw appError(
        "VALIDATION_ERROR",
        `Loans cannot exceed ${MAX_LOAN_INCLUSIVE_DAYS} inclusive calendar days.`,
        "endDate",
      );
    }

    const note = normalizeOptionalNote(args.note, "note", 300);
    const lender = await ctx.db.get("users", tool.ownerId);
    if (!lender) {
      throw appError("NOT_FOUND", "Tool lender account not found.");
    }

    const nowMs = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      toolNameSnapshot: tool.name,
      borrowerId: borrower._id,
      lenderId: tool.ownerId,
      startDate,
      endDate,
      status: "pending",
      note,
      version: 1,
      createdAt: nowMs,
      updatedAt: nowMs,
    });

    const loan = (await ctx.db.get("loans", loanId))!;
    await enqueueLoanEvent(ctx, {
      loan,
      eventType: "loan.requested",
      recipientRole: "lender",
      recipientUser: lender,
      nowMs,
    });
    return loanId;
  },
});

export const approve = mutation({
  args: {
    loanId: v.id("loans"),
    decisionNote: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw appError("NOT_FOUND", "Loan request not found.");
    }
    if (loan.lenderId !== lender._id) {
      throw appError("FORBIDDEN", "Only the tool owner can approve this request.");
    }
    if (loan.status !== "pending") {
      throw appError("CONFLICT", `Cannot approve a loan in "${loan.status}" status.`);
    }

    const tool = await ctx.db.get("tools", loan.toolId);
    if (!tool || tool.archivedAt !== undefined) {
      throw appError("CONFLICT", "Cannot approve a request for an archived listing.");
    }
    if (tool.ownerId !== lender._id) {
      throw appError("FORBIDDEN", "Ownership verification failed for this tool.");
    }

    const { today } = getServerToday();
    // Revalidate dates inside the approval transaction: stale pending requests cannot be approved.
    if (loan.endDate < today) {
      throw appError(
        "CONFLICT",
        "This request has expired because its end date has already passed.",
      );
    }
    const maxHorizonDate = addCalendarDays(today, MAX_FUTURE_BOOKING_DAYS);
    if (loan.endDate > maxHorizonDate) {
      throw appError(
        "CONFLICT",
        `Cannot approve a reservation extending beyond ${MAX_FUTURE_BOOKING_DAYS} days from today.`,
      );
    }

    // Non-truncated .collect() over unreturned approved loans (bounded by MAX_FUTURE_BOOKING_DAYS).
    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", loan.toolId).eq("status", "approved"),
      )
      .collect();

    const overdueLoan = approvedLoans.find((other) => other.endDate < today);
    if (overdueLoan) {
      throw appError(
        "CONFLICT",
        "This tool has an unreturned overdue loan and cannot accept new approvals until returned.",
      );
    }

    const overlapping = approvedLoans.find((other) =>
      datesOverlapInclusive(loan.startDate, loan.endDate, other.startDate, other.endDate),
    );
    if (overlapping) {
      throw appError(
        "CONFLICT",
        `Dates overlap an existing approved reservation (${overlapping.startDate} to ${overlapping.endDate}).`,
      );
    }

    const nowMs = Date.now();
    const decisionNote = normalizeOptionalNote(args.decisionNote, "decisionNote", 300);
    await ctx.db.patch("loans", loan._id, {
      status: "approved",
      decisionNote,
      decidedAt: nowMs,
      version: loan.version + 1,
      updatedAt: nowMs,
    });

    const updated = (await ctx.db.get("loans", loan._id))!;
    const borrower = await ctx.db.get("users", loan.borrowerId);
    if (borrower) {
      await enqueueLoanEvent(ctx, {
        loan: updated,
        eventType: "loan.approved",
        recipientRole: "borrower",
        recipientUser: borrower,
        nowMs,
      });
    }
    return null;
  },
});

export const decline = mutation({
  args: {
    loanId: v.id("loans"),
    decisionNote: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw appError("NOT_FOUND", "Loan request not found.");
    }
    if (loan.lenderId !== lender._id) {
      throw appError("FORBIDDEN", "Only the tool owner can decline this request.");
    }
    if (loan.status !== "pending") {
      throw appError("CONFLICT", `Cannot decline a loan in "${loan.status}" status.`);
    }

    const nowMs = Date.now();
    const decisionNote = normalizeOptionalNote(args.decisionNote, "decisionNote", 300);
    await ctx.db.patch("loans", loan._id, {
      status: "declined",
      decisionNote,
      decidedAt: nowMs,
      version: loan.version + 1,
      updatedAt: nowMs,
    });

    const updated = (await ctx.db.get("loans", loan._id))!;
    const borrower = await ctx.db.get("users", loan.borrowerId);
    if (borrower) {
      await enqueueLoanEvent(ctx, {
        loan: updated,
        eventType: "loan.declined",
        recipientRole: "borrower",
        recipientUser: borrower,
        nowMs,
      });
    }
    return null;
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw appError("NOT_FOUND", "Loan request not found.");
    }
    if (loan.borrowerId !== borrower._id) {
      throw appError("FORBIDDEN", "Only the borrower can cancel this request.");
    }
    if (loan.status !== "pending") {
      throw appError("CONFLICT", `Cannot cancel a loan in "${loan.status}" status.`);
    }

    const nowMs = Date.now();
    await ctx.db.patch("loans", loan._id, {
      status: "cancelled",
      version: loan.version + 1,
      updatedAt: nowMs,
    });

    const updated = (await ctx.db.get("loans", loan._id))!;
    const lender = await ctx.db.get("users", loan.lenderId);
    if (lender) {
      await enqueueLoanEvent(ctx, {
        loan: updated,
        eventType: "loan.cancelled",
        recipientRole: "lender",
        recipientUser: lender,
        nowMs,
      });
    }
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const actor = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw appError("NOT_FOUND", "Loan not found.");
    }
    const isLender = loan.lenderId === actor._id;
    const isAdmin = actor.role === "admin";
    if (!isLender && !isAdmin) {
      throw appError("FORBIDDEN", "Only the lender or an administrator can mark a loan returned.");
    }
    if (loan.status !== "approved") {
      throw appError("CONFLICT", `Cannot mark a "${loan.status}" loan as returned.`);
    }

    const { today } = getServerToday();
    if (today < loan.startDate) {
      throw appError(
        "CONFLICT",
        `Cannot return a future reservation before its start date (${loan.startDate}).`,
      );
    }

    const nowMs = Date.now();
    await ctx.db.patch("loans", loan._id, {
      status: "returned",
      returnedAt: nowMs,
      returnedBy: actor._id,
      version: loan.version + 1,
      updatedAt: nowMs,
    });

    if (isAdmin && !isLender) {
      await logAudit(ctx, {
        actorType: "admin",
        actorUserId: actor._id,
        actorLabel: `admin:${actor._id}`,
        action: "admin.force_return",
        targetType: "loan",
        targetId: loan._id,
        metadata: { toolId: loan.toolId, startDate: loan.startDate, endDate: loan.endDate },
        nowMs,
      });
    }

    const updated = (await ctx.db.get("loans", loan._id))!;
    const borrower = await ctx.db.get("users", loan.borrowerId);
    if (borrower) {
      await enqueueLoanEvent(ctx, {
        loan: updated,
        eventType: "loan.returned",
        recipientRole: "borrower",
        recipientUser: borrower,
        nowMs,
      });
    }
    return null;
  },
});
