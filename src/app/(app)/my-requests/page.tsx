"use client";

import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { extractErrorMessage, formatShortDate } from "@/lib/utils";
import { AutomationActivityTimeline } from "@/components/loans/automation-activity-timeline";
import { LoanStatusBadge } from "@/components/loans/loan-status-badge";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function MyRequestsPage() {
  const data = useQuery(api.loans.listMyRequests);
  const cancelLoan = useMutation(api.loans.cancel);
  const [busyId, setBusyId] = useState<Id<"loans"> | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
          My requests
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Track tools you&apos;ve requested to borrow. Lenders confirm returns once tools are handed
          back.
        </p>
      </div>

      {actionError && <Alert tone="error">{actionError}</Alert>}

      {data === undefined ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="space-y-3 p-5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-[var(--color-ink)]">
            No borrow requests yet.
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Browse available tools in your neighborhood to make your first request.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/tools">Browse tools</Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.items.map((loan) => (
            <Card key={loan._id} className="space-y-4 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[var(--color-ink)]">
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
                  <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                    {formatShortDate(loan.startDate)} – {formatShortDate(loan.endDate)} · Lender:{" "}
                    {loan.counterpartyDisplayName}
                  </p>
                  {loan.note && (
                    <p className="text-xs text-[var(--color-ink-muted)]">Your note: {loan.note}</p>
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

              <div className="border-t border-[var(--color-border)] pt-3">
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
                  Recent automation activity
                </p>
                <AutomationActivityTimeline events={loan.recentAutomation} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
