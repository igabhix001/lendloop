"use client";

import { useMutation, useQuery } from "convex/react";
import { Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { extractErrorMessage, formatShortDate } from "@/lib/utils";
import { AutomationActivityTimeline } from "@/components/loans/automation-activity-timeline";
import { LoanStatusBadge } from "@/components/loans/loan-status-badge";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function IncomingRequestsPage() {
  const data = useQuery(api.loans.listIncomingRequests);
  const approveLoan = useMutation(api.loans.approve);
  const declineLoan = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function runAction(key: string, fn: () => Promise<unknown>, fallback: string) {
    setActionError(null);
    setBusyId(key);
    try {
      await fn();
    } catch (err) {
      setActionError(extractErrorMessage(err, fallback));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
          Incoming requests
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Approve or decline requests on your tools and confirm returns once items are back in hand.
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
            No incoming borrow requests yet.
          </p>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            When neighbors request one of your tools, it will appear here right away.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.items.map((loan) => (
            <Card key={loan._id} className="space-y-4 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
                    {formatShortDate(loan.startDate)} – {formatShortDate(loan.endDate)} · Borrower:{" "}
                    {loan.counterpartyDisplayName}
                  </p>
                  {loan.note && (
                    <p className="text-xs text-[var(--color-ink)]">Note: {loan.note}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {loan.status === "pending" && (
                    <>
                      <Button
                        size="sm"
                        disabled={
                          busyId !== null || loan.isStalePending || loan.toolArchived
                        }
                        onClick={() =>
                          runAction(
                            `approve:${loan._id}`,
                            () => approveLoan({ loanId: loan._id }),
                            "Could not approve request.",
                          )
                        }
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {busyId === `approve:${loan._id}` ? "Approving…" : "Approve"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() =>
                          runAction(
                            `decline:${loan._id}`,
                            () => declineLoan({ loanId: loan._id }),
                            "Could not decline request.",
                          )
                        }
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Decline
                      </Button>
                    </>
                  )}
                  {loan.status === "approved" && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyId !== null || !loan.canMarkReturned}
                      title={
                        !loan.canMarkReturned
                          ? `Cannot mark returned before ${loan.startDate}`
                          : undefined
                      }
                      onClick={() =>
                        runAction(
                          `return:${loan._id}`,
                          () => markReturned({ loanId: loan._id }),
                          "Could not mark loan returned.",
                        )
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {busyId === `return:${loan._id}`
                        ? "Updating…"
                        : loan.canMarkReturned
                          ? "Mark returned"
                          : `Starts ${formatShortDate(loan.startDate)}`}
                    </Button>
                  )}
                </div>
              </div>

              {loan.isStalePending && (
                <Alert tone="info">
                  This pending request&apos;s end date has passed and it cannot be approved. Decline
                  it or wait for the automatic expiry sweep.
                </Alert>
              )}
              {loan.blockedByOverdueCustody && (
                <Alert tone="warn">
                  An earlier loan for this tool is overdue. Mark the overdue loan returned before
                  handing off this reservation.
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
