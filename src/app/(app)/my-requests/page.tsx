"use client";

import { useMutation, useQuery } from "convex/react";
import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { extractErrorMessage, formatInclusiveDays, formatShortDate } from "@/lib/utils";
import { AutomationActivityTimeline } from "@/components/loans/automation-activity-timeline";
import { LoanStatusBadge } from "@/components/loans/loan-status-badge";
import { EmptyShelfIllustration } from "@/components/tools/category-icon";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function MyRequestsPage() {
  const data = useQuery(api.loans.listMyRequests);
  const cancelLoan = useMutation(api.loans.cancel);
  const [busyId, setBusyId] = useState<Id<"loans"> | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const pendingCount = items.filter((l) => l.status === "pending").length;
  const approvedCount = items.filter((l) => l.status === "approved" && !l.isOverdue).length;
  const overdueCount = items.filter((l) => l.isOverdue).length;

  async function handleCancel(loanId: Id<"loans">) {
    setActionError(null);
    setBusyId(loanId);
    try {
      await cancelLoan({ loanId });
    } catch (err) {
      setActionError(extractErrorMessage(err, "Could not cancel request."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[1.95rem] font-medium leading-tight tracking-[-0.025em] text-[var(--color-ink)]">
          My requests
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Track tools you&apos;ve requested to borrow and live automation updates. Lenders confirm
          returns once tools are handed back.
        </p>
      </div>

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
              Pending
            </p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                pendingCount > 0
                  ? "text-[var(--color-amber-ink)]"
                  : "text-[var(--color-ink-muted)]"
              }`}
            >
              {pendingCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
              Approved
            </p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                approvedCount > 0 ? "text-[var(--color-forest)]" : "text-[var(--color-ink-muted)]"
              }`}
            >
              {approvedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
              Overdue
            </p>
            <p
              className={`mt-1 text-xl font-semibold tabular-nums ${
                overdueCount > 0
                  ? "text-[var(--color-rose-ink)]"
                  : "text-[var(--color-ink-muted)]"
              }`}
            >
              {overdueCount}
            </p>
          </div>
        </div>
      )}

      {actionError && <Alert tone="error">{actionError}</Alert>}

      {data === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="space-y-3 rounded-2xl p-5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl px-6 py-12 text-center">
          <EmptyShelfIllustration />
          <p className="mt-4 text-sm font-semibold text-[var(--color-ink)]">
            No borrow requests yet.
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--color-ink-muted)]">
            Browse available tools in your neighborhood to make your first request.
          </p>
          <Button asChild size="sm" className="mt-5">
            <Link href="/tools">Browse tools</Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((loan) => {
            const days = formatInclusiveDays(loan.startDate, loan.endDate);
            return (
              <Card key={loan._id} className="space-y-4 rounded-2xl p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[0.95rem] font-semibold text-[var(--color-ink)]">
                        {loan.toolName}
                      </h2>
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        isStalePending={loan.isStalePending}
                        blockedByOverdueCustody={loan.blockedByOverdueCustody}
                      />
                      {loan.flaggedForAdminReview && (
                        <Badge tone="amber">Under admin review</Badge>
                      )}
                      {loan.toolArchived && <Badge tone="stone">Listing archived</Badge>}
                    </div>
                    <p className="inline-flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5 text-[var(--color-forest)]" aria-hidden="true" />
                      <span className="font-medium text-[var(--color-ink)] tabular-nums">
                        {formatShortDate(loan.startDate)} – {formatShortDate(loan.endDate)}
                      </span>
                      <span>({days}d)</span>
                      <span aria-hidden="true">·</span>
                      <span>Lender: {loan.counterpartyDisplayName}</span>
                    </p>
                    {loan.note && (
                      <p className="rounded-lg bg-[var(--color-surface-subtle)]/70 px-3 py-1.5 text-xs text-[var(--color-ink-muted)]">
                        Your note: {loan.note}
                      </p>
                    )}
                    {loan.decisionNote && (
                      <p className="text-xs text-[var(--color-ink)]">
                        Owner reply: {loan.decisionNote}
                      </p>
                    )}
                  </div>

                  {loan.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === loan._id}
                      onClick={() => handleCancel(loan._id)}
                    >
                      {busyId === loan._id ? "Cancelling…" : "Cancel request"}
                    </Button>
                  )}
                </div>

                {loan.isOverdue && (
                  <Alert tone="error">
                    This loan is past its return date ({loan.endDate}). Please return it to{" "}
                    {loan.counterpartyDisplayName} so they can mark it returned.
                  </Alert>
                )}
                {loan.blockedByOverdueCustody && (
                  <Alert tone="warn">
                    This tool has an earlier unreturned loan. Handoff for your upcoming reservation
                    depends on its return.
                  </Alert>
                )}

                <div className="border-t border-[var(--color-border)]/80 pt-3.5">
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
                    Recent automation activity
                  </p>
                  <AutomationActivityTimeline events={loan.recentAutomation} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
