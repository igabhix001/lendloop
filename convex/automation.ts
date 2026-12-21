import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireUser } from "./lib/auth";
import { appError } from "./lib/errors";
import { automationEventKindValidator } from "./lib/validators";

/** Scoped automation activity timeline for a specific loan (borrower, lender, or admin). */
export const getLoanActivity = query({
  args: { loanId: v.id("loans") },
  returns: v.array(
    v.object({
      _id: v.id("automationEvents"),
      kind: automationEventKindValidator,
      summary: v.string(),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw appError("NOT_FOUND", "Loan not found.");
    }
    const allowed =
      loan.borrowerId === user._id ||
      loan.lenderId === user._id ||
      user.role === "admin";
    if (!allowed) {
      throw appError("FORBIDDEN", "You cannot view automation activity for this loan.");
    }

    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_loan_and_created", (q) => q.eq("loanId", loan._id))
      .order("desc")
      .take(20);

    return events.map((e) => ({
      _id: e._id,
      kind: e.kind,
      summary: e.summary,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
    }));
  },
});
