"use client";

import { useMutation, useQuery } from "convex/react";
import { BadgeCheck, RefreshCw, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { useCurrentUser } from "@/components/layout/auth-ready-gate";
import { LoanStatusBadge } from "@/components/loans/loan-status-badge";
import { Alert, Skeleton } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CATEGORY_LABELS,
  extractErrorMessage,
  formatRelativeTime,
  formatShortDate,
} from "@/lib/utils";

function AdminConsole() {
  const loans = useQuery(api.admin.listAllLoans);
  const listings = useQuery(api.admin.listAllListings);
  const lenders = useQuery(api.admin.listLenders);
  const outboxIssues = useQuery(api.admin.listOutboxIssues);
  const reminderIssues = useQuery(api.admin.listReminderIssues);
  const auditLogs = useQuery(api.admin.listAuditLogs);

  const removeListing = useMutation(api.admin.removeListing);
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const retryOutbox = useMutation(api.admin.retryOutbox);
  const markReturned = useMutation(api.loans.markReturned);

  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<unknown>, fallback: string) {
    setError(null);
    setBusyKey(key);
    try {
      await fn();
    } catch (err) {
      setError(extractErrorMessage(err, fallback));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-ink)]">
          Admin console
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Backend-enforced administrative controls for loans, listings, Trusted Lenders, automation
          dead letters, and audit history.
        </p>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <Tabs defaultValue="loans" className="space-y-4">
        <TabsList>
          <TabsTrigger value="loans">All loans ({loans?.items.length ?? 0})</TabsTrigger>
          <TabsTrigger value="listings">Listings ({listings?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="lenders">Lenders ({lenders?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="automation">
            Automation ({(outboxIssues?.length ?? 0) + (reminderIssues?.length ?? 0)})
          </TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="loans">
          {loans === undefined ? (
            <Skeleton className="h-40 w-full" />
          ) : loans.items.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
              No loans recorded yet.
            </Card>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)] text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tool</th>
                    <th className="px-4 py-3 font-medium">Borrower / Lender</th>
                    <th className="px-4 py-3 font-medium">Dates</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {loans.items.map((loan) => (
                    <tr key={loan._id} className="hover:bg-[var(--color-surface-subtle)]/40">
                      <td className="px-4 py-3 font-medium text-[var(--color-ink)]">
                        {loan.toolName}
                        {loan.flaggedForAdminReview && (
                          <div className="mt-1">
                            <Badge tone="amber">Flagged for review</Badge>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)]">
                        <div>B: {loan.borrowerDisplayName}</div>
                        <div>L: {loan.lenderDisplayName}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--color-ink)]">
                        {formatShortDate(loan.startDate)} → {formatShortDate(loan.endDate)}
                      </td>
                      <td className="px-4 py-3">
                        <LoanStatusBadge status={loan.status} isOverdue={loan.isOverdue} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {loan.status === "approved" && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={!loan.canForceReturn || busyKey !== null}
                            onClick={() =>
                              run(
                                `ret:${loan._id}`,
                                () => markReturned({ loanId: loan._id }),
                                "Force-return failed.",
                              )
                            }
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            {loan.canForceReturn ? "Force return" : "Future loan"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="listings">
          {listings === undefined ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {listings.map((tool) => (
                <div key={tool._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[var(--color-ink)]">
                        {tool.name}
                      </span>
                      {tool.archivedAt !== undefined && <Badge tone="stone">Archived</Badge>}
                      {tool.unreturnedApprovedCount > 0 && (
                        <Badge tone="amber">{tool.unreturnedApprovedCount} unreturned</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {CATEGORY_LABELS[tool.category]} · Owner: {tool.ownerDisplayName}
                    </p>
                  </div>
                  {tool.archivedAt === undefined && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-[var(--color-rose-ink)] hover:bg-[var(--color-rose-bg)]"
                      disabled={busyKey !== null}
                      onClick={() =>
                        run(
                          `rm:${tool._id}`,
                          () => removeListing({ toolId: tool._id }),
                          "Could not remove listing.",
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove listing
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="lenders">
          {lenders === undefined ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {lenders.map((u) => (
                <div key={u._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--color-ink)]">
                        {u.displayName}
                      </span>
                      {u.role === "admin" && <Badge tone="outline">Admin</Badge>}
                      {u.isTrustedLender && (
                        <Badge tone="sage">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Trusted Lender
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                      {u.listingCount} active listing{u.listingCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Button
                    variant={u.isTrustedLender ? "outline" : "secondary"}
                    size="sm"
                    disabled={busyKey !== null}
                    onClick={() =>
                      run(
                        `trust:${u._id}`,
                        () =>
                          setTrusted({
                            userId: u._id,
                            isTrustedLender: !u.isTrustedLender,
                          }),
                        "Could not update Trusted Lender badge.",
                      )
                    }
                  >
                    {u.isTrustedLender ? "Remove Trusted badge" : "Mark Trusted Lender"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="automation" className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Outbox dead letters &amp; pending retries
            </h2>
            {outboxIssues === undefined ? (
              <Skeleton className="h-24 w-full" />
            ) : outboxIssues.length === 0 ? (
              <Card className="p-6 text-sm text-[var(--color-ink-muted)]">
                Zero failed or stalled webhook deliveries.
              </Card>
            ) : (
              <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                {outboxIssues.map((row) => (
                  <div key={row._id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={row.status === "dead_letter" ? "rose" : "amber"}>
                          {row.status}
                        </Badge>
                        <span className="font-mono text-xs text-[var(--color-ink)]">
                          {row.eventType}
                        </span>
                        <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                          attempts: {row.attemptCount}/5
                        </span>
                      </div>
                      <p className="truncate font-mono text-xs text-[var(--color-ink-muted)]">
                        {row.eventId}
                        {row.lastError ? ` · ${row.lastError}` : ""}
                      </p>
                    </div>
                    {row.status === "dead_letter" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() =>
                          run(
                            `retry:${row._id}`,
                            () => retryOutbox({ outboxId: row._id }),
                            "Could not retry outbox event.",
                          )
                        }
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry delivery
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Failed overdue reminders
            </h2>
            {reminderIssues === undefined ? (
              <Skeleton className="h-24 w-full" />
            ) : reminderIssues.length === 0 ? (
              <Card className="p-6 text-sm text-[var(--color-ink-muted)]">
                Zero failed reminder records.
              </Card>
            ) : (
              <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                {reminderIssues.map((r) => (
                  <div key={r._id} className="space-y-1 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="rose">failed</Badge>
                      <span className="font-mono text-xs text-[var(--color-ink)]">
                        {r.dedupeKey}
                      </span>
                      <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                        attempts: {r.attemptCount}/3
                      </span>
                    </div>
                    {r.lastError && (
                      <p className="text-xs text-[var(--color-ink-muted)]">{r.lastError}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="audit">
          {auditLogs === undefined ? (
            <Skeleton className="h-40 w-full" />
          ) : auditLogs.length === 0 ? (
            <Card className="p-6 text-sm text-[var(--color-ink-muted)]">
              No audit entries recorded yet.
            </Card>
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {auditLogs.map((log) => (
                <div key={log._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="outline">{log.actorType}</Badge>
                      <span className="font-mono text-xs font-medium text-[var(--color-ink)]">
                        {log.action}
                      </span>
                    </div>
                    <p className="truncate font-mono text-xs text-[var(--color-ink-muted)]">
                      target: {log.targetType}:{log.targetId} · {log.metadataJson}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                    {formatRelativeTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function AdminPage() {
  const user = useCurrentUser();
  if (user.role !== "admin") {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <ShieldAlert className="mx-auto h-6 w-6 text-[var(--color-rose-ink)]" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-semibold text-[var(--color-ink)]">
          Administrator access required
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          This console is restricted to LendLoop administrators. Access is also enforced on the
          Convex backend.
        </p>
      </Card>
    );
  }
  return <AdminConsole />;
}
