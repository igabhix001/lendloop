import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";
import { addCalendarDays, formatDateInTimezone } from "../convex/lib/dates";

const modules = import.meta.glob("../convex/**/*.ts");

function makeIdentity(subject: string, name: string) {
  return {
    tokenIdentifier: `https://test.clerk.accounts.dev|${subject}`,
    subject,
    issuer: "https://test.clerk.accounts.dev",
    name,
    email: `${subject}@example.test`,
  };
}

const FIXED_NOW = Date.parse("2026-12-21T12:00:00Z");
const TODAY = formatDateInTimezone(FIXED_NOW, "UTC");

describe("LendLoop backend invariants (convex-test)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
    process.env.APP_TIMEZONE = "UTC";
    delete process.env.N8N_WEBHOOK_URL;
    delete process.env.CONVEX_TO_N8N_WEBHOOK_SECRET;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function setupUsers(t: ReturnType<typeof convexTest>) {
    const owner = t.withIdentity(makeIdentity("owner", "Owner One"));
    const borrower = t.withIdentity(makeIdentity("borrower", "Borrower Two"));
    const other = t.withIdentity(makeIdentity("other", "Neighbor Three"));
    const admin = t.withIdentity(makeIdentity("admin", "Admin Four"));

    const ownerUser = await owner.mutation(api.users.upsertCurrent, {});
    const borrowerUser = await borrower.mutation(api.users.upsertCurrent, {});
    await other.mutation(api.users.upsertCurrent, {});
    const adminUser = await admin.mutation(api.users.upsertCurrent, {});
    await t.mutation(internal.users.setRole, { clerkUserId: "admin", role: "admin" });

    return { owner, borrower, other, admin, ownerUser, borrowerUser, adminUser };
  }

  it("enforces anonymous rejection, profile bootstrap safety, and revoked admin staying revoked", async () => {
    const t = convexTest(schema, modules);

    await expect(t.query(api.tools.listAuthenticated, {})).rejects.toThrow(/UNAUTHENTICATED/i);
    await expect(t.query(api.admin.listAllLoans, {})).rejects.toThrow(/UNAUTHENTICATED/i);
    await expect(
      t.mutation(api.tools.create, {
        name: "Drill",
        category: "power_tools",
        condition: "good",
        description: "Unauthorized attempt",
      }),
    ).rejects.toThrow(/UNAUTHENTICATED/i);

    // Bootstrap idempotency + revoked admin cannot restore role via upsertCurrent.
    const u = t.withIdentity(makeIdentity("user_a", "Alice"));
    const first = await u.mutation(api.users.upsertCurrent, {});
    expect(first.role).toBe("user");
    await t.mutation(internal.users.setRole, { clerkUserId: "user_a", role: "admin" });
    const promoted = await u.query(api.users.getCurrent, {});
    expect(promoted?.role).toBe("admin");
    await t.mutation(internal.users.setRole, { clerkUserId: "user_a", role: "user" });
    const resynced = await u.mutation(api.users.upsertCurrent, {});
    expect(resynced.role).toBe("user");

    // Public query on empty DB succeeds.
    expect(await t.query(api.tools.listPublicAvailable, {})).toEqual([]);
  });

  it("minimizes public catalog to EXACT { name, category } and suppresses overdue return dates for non-participants", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower, other, admin, ownerUser } = await setupUsers(t);

    await admin.mutation(api.admin.setTrustedLender, {
      userId: ownerUser._id,
      isTrustedLender: true,
    });

    const toolId = await owner.mutation(api.tools.create, {
      name: "Miter Saw",
      category: "power_tools",
      condition: "like_new",
      description: "Sliding compound saw with sharp carbide blade.",
    });

    const pub = await t.query(api.tools.listPublicAvailable, {});
    expect(pub).toHaveLength(1);
    expect(Object.keys(pub[0]!).sort()).toEqual(["category", "name"]);
    expect(pub[0]).toEqual({ name: "Miter Saw", category: "power_tools" });

    // Create an approved loan and advance past endDate so it becomes overdue.
    const loanId = await borrower.mutation(api.loans.request, {
      toolId,
      startDate: TODAY,
      endDate: addCalendarDays(TODAY, 1),
    });
    await owner.mutation(api.loans.approve, { loanId });
    vi.setSystemTime(Date.parse("2026-12-25T12:00:00Z"));
    await t.mutation(internal.clock.syncClockAndMaintainDayBoundary, {});

    // Overdue loan keeps tool HIDDEN from public catalog!
    expect(await t.query(api.tools.listPublicAvailable, {})).toEqual([]);

    // Non-participant neighbor sees currently_lent WITHOUT overdue return date or overdue flags!
    const otherView = await other.query(api.tools.listAuthenticated, {});
    expect(otherView.items[0]!.availabilityStatus).toBe("currently_lent");
    expect(otherView.items[0]!.currentReturnDate).toBeUndefined();
    expect(otherView.items[0]!.isParticipantOverdue).toBe(false);
    expect(otherView.items[0]!.hasOverdueBlock).toBe(false);

    // Owner/borrower/admin DO see overdue indicator, block flag & endDate.
    const ownerView = await owner.query(api.tools.listAuthenticated, {});
    expect(ownerView.items[0]!.isParticipantOverdue).toBe(true);
    expect(ownerView.items[0]!.hasOverdueBlock).toBe(true);
    expect(ownerView.items[0]!.currentReturnDate).toBe(addCalendarDays(TODAY, 1));
  });

  it("enforces ownership, self-borrowing, date rules, 180-day horizon, and concurrent overlap safety", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower, other } = await setupUsers(t);

    const toolId = await owner.mutation(api.tools.create, {
      name: "Pressure Washer",
      category: "garden",
      condition: "good",
      description: "2000 PSI electric washer with two spray nozzles.",
    });

    // Non-owner edit/delete denied.
    await expect(
      other.mutation(api.tools.update, {
        toolId,
        name: "Hacked",
        category: "other",
        condition: "fair",
        description: "Should fail ownership check.",
      }),
    ).rejects.toThrow(/FORBIDDEN/i);
    await expect(other.mutation(api.tools.remove, { toolId })).rejects.toThrow(/FORBIDDEN/i);

    // Self-borrow denied.
    await expect(
      owner.mutation(api.loans.request, {
        toolId,
        startDate: TODAY,
        endDate: TODAY,
      }),
    ).rejects.toThrow(/own tool/i);

    // Invalid date, > 30 days, and > 180-day horizon denied.
    await expect(
      borrower.mutation(api.loans.request, {
        toolId,
        startDate: "2026-02-29",
        endDate: "2026-02-29",
      }),
    ).rejects.toThrow(/VALIDATION_ERROR/i);

    await expect(
      borrower.mutation(api.loans.request, {
        toolId,
        startDate: TODAY,
        endDate: addCalendarDays(TODAY, 30), // 31 inclusive days!
      }),
    ).rejects.toThrow(/30 inclusive/i);

    await expect(
      borrower.mutation(api.loans.request, {
        toolId,
        startDate: addCalendarDays(TODAY, 179),
        endDate: addCalendarDays(TODAY, 181),
      }),
    ).rejects.toThrow(/180 days/i);

    // Two overlapping pending requests allowed; simultaneous approve commits EXACTLY ONE.
    const l1 = await borrower.mutation(api.loans.request, {
      toolId,
      startDate: addCalendarDays(TODAY, 2),
      endDate: addCalendarDays(TODAY, 5),
    });
    const l2 = await other.mutation(api.loans.request, {
      toolId,
      startDate: addCalendarDays(TODAY, 5), // inclusive boundary touch!
      endDate: addCalendarDays(TODAY, 7),
    });

    const results = await Promise.allSettled([
      owner.mutation(api.loans.approve, { loanId: l1 }),
      owner.mutation(api.loans.approve, { loanId: l2 }),
    ]);
    const okCount = results.filter((r) => r.status === "fulfilled").length;
    const failCount = results.filter((r) => r.status === "rejected").length;
    expect(okCount).toBe(1);
    expect(failCount).toBe(1);
  });

  it("enforces future return block, overdue approval block, owner delete block, and admin remove semantics", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower, other, admin } = await setupUsers(t);

    const toolId = await owner.mutation(api.tools.create, {
      name: "Camping Tent",
      category: "camping",
      condition: "like_new",
      description: "4-person weatherproof tent with aluminum poles.",
    });

    // Future approved reservation: available today, cannot return early, blocks owner delete.
    const futureLoanId = await borrower.mutation(api.loans.request, {
      toolId,
      startDate: addCalendarDays(TODAY, 5),
      endDate: addCalendarDays(TODAY, 7),
    });
    await owner.mutation(api.loans.approve, { loanId: futureLoanId });
    expect(await t.query(api.tools.listPublicAvailable, {})).toHaveLength(1);
    await expect(owner.mutation(api.loans.markReturned, { loanId: futureLoanId })).rejects.toThrow(
      /future reservation/i,
    );
    await expect(owner.mutation(api.tools.remove, { toolId })).rejects.toThrow(/upcoming/i);

    // Borrower cannot mark returned even once started.
    const activeLoanId = await other.mutation(api.loans.request, {
      toolId,
      startDate: TODAY,
      endDate: addCalendarDays(TODAY, 1),
    });
    await owner.mutation(api.loans.approve, { loanId: activeLoanId });
    await expect(
      other.mutation(api.loans.markReturned, { loanId: activeLoanId }),
    ).rejects.toThrow(/FORBIDDEN/i);

    // Pending request for future dates while active loan becomes overdue -> blocked!
    const pendingLater = await borrower.mutation(api.loans.request, {
      toolId,
      startDate: addCalendarDays(TODAY, 20),
      endDate: addCalendarDays(TODAY, 22),
    });
    vi.setSystemTime(Date.parse("2026-12-24T12:00:00Z"));
    await expect(owner.mutation(api.loans.approve, { loanId: pendingLater })).rejects.toThrow(
      /overdue/i,
    );

    // Non-admin rejected from admin ops.
    await expect(other.mutation(api.admin.removeListing, { toolId })).rejects.toThrow(/FORBIDDEN/i);
    await expect(other.query(api.admin.listAllLoans, {})).rejects.toThrow(/FORBIDDEN/i);

    // Admin removes listing: cancels pending, preserves & flags approved loans, writes audit log.
    const summary = await admin.mutation(api.admin.removeListing, { toolId });
    expect(summary.cancelledPendingCount).toBe(1);
    expect(summary.flaggedApprovedCount).toBe(2);

    const audit = await admin.query(api.admin.listAuditLogs, {});
    expect(audit.some((a) => a.action === "admin.remove_listing" && a.actorType === "admin")).toBe(
      true,
    );

    // Archived tool rejects new borrow requests.
    await expect(
      other.mutation(api.loans.request, {
        toolId,
        startDate: addCalendarDays(TODAY, 30),
        endDate: addCalendarDays(TODAY, 31),
      }),
    ).rejects.toThrow(/no longer available/i);
  });

  it("handles fenced outbox claims, dead-letter recovery, Workflow A idempotency, and reminder claim-before-process", async () => {
    const t = convexTest(schema, modules);
    const { owner, borrower, admin } = await setupUsers(t);

    const toolId = await owner.mutation(api.tools.create, {
      name: "Socket Kit",
      category: "hand_tools",
      condition: "good",
      description: "42-piece metric and SAE socket wrench set.",
    });
    const loanId = await borrower.mutation(api.loans.request, {
      toolId,
      startDate: TODAY,
      endDate: addCalendarDays(TODAY, 1),
    });

    // Outbox lease fencing: stale token cannot finalize after reclaim.
    const outboxId = await t.run(async (ctx) => {
      const row = await ctx.db
        .query("webhookOutbox")
        .withIndex("by_loan_id", (q) => q.eq("loanId", loanId))
        .first();
      return row!._id;
    });
    const claim1 = await t.mutation(internal.outbox.claimOutboxEvent, {
      outboxId,
      claimToken: "tok_worker_one_0000",
    });
    expect(claim1.claimed).toBe(true);
    // Simulate Workflow A atomic notification recording (idempotent by eventId).
    if (claim1.claimed) {
      const p = JSON.parse(claim1.payloadJson) as {
        eventId: string;
        eventType: string;
        recipientRef: string;
      };
      const firstRec = await t.mutation(internal.outbox.recordNotificationIdempotent, {
        requestId: "req_wfa_0000000001",
        eventId: p.eventId,
        loanId,
        eventType: p.eventType,
        recipientRef: p.recipientRef,
        summary: "Borrow request notification",
      });
      expect(firstRec.duplicate).toBe(false);
      const replay = await t.mutation(internal.outbox.recordNotificationIdempotent, {
        requestId: "req_wfa_0000000001",
        eventId: p.eventId,
        loanId,
        eventType: p.eventType,
        recipientRef: p.recipientRef,
        summary: "Borrow request notification",
      });
      expect(replay.replayed).toBe(true);
      const dup = await t.mutation(internal.outbox.recordNotificationIdempotent, {
        requestId: "req_wfa_0000000002",
        eventId: p.eventId,
        loanId,
        eventType: p.eventType,
        recipientRef: p.recipientRef,
        summary: "Borrow request notification",
      });
      expect(dup.duplicate).toBe(true);
    }

    // Wrong/stale claimToken cannot finalize delivered or failed.
    const stale = await t.mutation(internal.outbox.finalizeOutboxDelivered, {
      outboxId,
      claimToken: "tok_stale_00000000",
    });
    expect(stale.staleClaim).toBe(true);

    // Exhaust retries -> dead_letter -> admin retry succeeds & logs audit.
    await t.mutation(internal.outbox.finalizeOutboxFailed, {
      outboxId,
      claimToken: "tok_worker_one_0000",
      error: "http_503",
    });
    await t.run(async (ctx) => {
      await ctx.db.patch("webhookOutbox", outboxId, {
        status: "processing",
        attemptCount: 5,
        claimToken: "tok_final_0000000",
        leaseExpiresAt: Date.now() - 1000,
      });
    });
    const swept = await t.mutation(internal.outbox.sweepOutbox, {});
    expect(swept.deadLettered).toBe(1);
    await admin.mutation(api.admin.retryOutbox, { outboxId });

    // Reminder claim-before-process: approve loan, move past endDate, claim twice concurrently!
    await owner.mutation(api.loans.approve, { loanId });
    vi.setSystemTime(Date.parse("2026-12-25T12:00:00Z"));
    const claims = await Promise.all([
      t.mutation(internal.reminders.claimReminder, {
        requestId: "req_rmd_claim_0001",
        loanId,
        n8nExecutionId: "exec_1",
      }),
      t.mutation(internal.reminders.claimReminder, {
        requestId: "req_rmd_claim_0002",
        loanId,
        n8nExecutionId: "exec_2",
      }),
    ]);
    const won = claims.filter((c) => c.claimed);
    const skipped = claims.filter((c) => !c.claimed);
    expect(won).toHaveLength(1);
    expect(skipped).toHaveLength(1);

    // Complete reminder -> stale failure CANNOT overwrite completed "sent"!
    const fin = await t.mutation(internal.reminders.finalizeReminderResult, {
      requestId: "req_rmd_fin_000001",
      reminderId: won[0]!.reminderId!,
      loanId,
      claimToken: won[0]!.claimToken!,
      status: "sent",
      n8nExecutionId: "exec_1",
    });
    expect(fin.recorded).toBe(true);
    expect(fin.duplicate).toBe(false);

    const staleFail = await t.mutation(internal.reminders.finalizeReminderResult, {
      requestId: "req_rmd_fin_000002",
      reminderId: won[0]!.reminderId!,
      loanId,
      claimToken: won[0]!.claimToken!,
      status: "failed",
      error: "late_timeout",
    });
    expect(staleFail.duplicate).toBe(true);
    expect(staleFail.reason).toBe("already_sent");

    // Incomplete prior-day processing claim closes cleanly when day boundary advances.
    const priorLoanId = await owner.mutation(api.tools.create, {
      name: "Second Tool",
      category: "other",
      condition: "fair",
      description: "Tool for prior day claim closeout verification.",
    });
    const priorLoan = await borrower.mutation(api.loans.request, {
      toolId: priorLoanId,
      startDate: "2026-12-25",
      endDate: "2026-12-25",
    });
    await owner.mutation(api.loans.approve, { loanId: priorLoan });
    vi.setSystemTime(Date.parse("2026-12-26T12:00:00Z"));
    const cPrior = await t.mutation(internal.reminders.claimReminder, {
      requestId: "req_rmd_prior_0001",
      loanId: priorLoan,
    });
    expect(cPrior.claimed).toBe(true);
    vi.setSystemTime(Date.parse("2026-12-27T12:00:00Z"));
    const maint = await t.mutation(internal.clock.syncClockAndMaintainDayBoundary, {});
    expect(maint.closedPriorDayReminders).toBe(1);
  });
});
