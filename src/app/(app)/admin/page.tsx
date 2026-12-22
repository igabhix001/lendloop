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
import { SlidingNumber } from "@/components/ui/crafted-primitives";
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

  const overdueCount = (loans?.items ?? []).filter((l) => l.isOverdue).length;
  const activeListingCount = (listings ?? []).filter((t) => t.archivedAt === undefined).length;
  const trustedCount = (lenders ?? []).filter((u) => u.isTrustedLender).length;
  const issueCount = (outboxIssues?.length ?? 0) + (reminderIssues?.length ?? 0);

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
        <h1 className="font-display text-[1.95rem] font-medium leading-tight tracking-[-0.025em] text-[var(--color-ink)]">
          Admin console
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Backend-enforced administrative controls for loans, listings, Trusted Lenders, automation
          dead letters, and audit history.
        </p>
      </div>

      {/* Real-data operational KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Total loans
          </p>
          <p className="mt-1 text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {loans ? <SlidingNumber value={loans.items.length} /> : "—"}
          </p>
          <p
            className={`mt-0.5 text-xs tabular-nums ${
              overdueCount > 0
                ? "font-medium text-[var(--color-rose-ink)]"
                : "text-[var(--color-ink-muted)]"
            }`}
          >
            {overdueCount > 0 ? `${overdueCount} overdue` : "None overdue"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Active listings
          </p>
          <p className="mt-1 text-2xl font-semibold text-[var(--color-forest)] tabular-nums">
            {listings ? <SlidingNumber value={activeListingCount} /> : "—"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
            {listings ? `${listings.length} total incl. archived` : "Loading…"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Trusted lenders
          </p>
          <p className="mt-1 text-2xl font-semibold text-[var(--color-ink)] tabular-nums">
            {lenders ? <SlidingNumber value={trustedCount} /> : "—"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
            {lenders ? `of ${lenders.length} accounts` : "Loading…"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            Automation alerts
          </p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              issueCount > 0 ? "text-[var(--color-rose-ink)]" : "text-[var(--color-forest)]"
            }`}
          >
            {outboxIssues && reminderIssues ? <SlidingNumber value={issueCount} /> : "—"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
            {issueCount > 0 ? "Needs retry or review" : "All webhooks healthy"}
          </p>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <Tabs defaultValue="loans" className="space-y-4">
        <TabsList>
          <TabsTrigger value="loans">All loans ({loans?.items.length ?? 0})</TabsTrigger>
          <TabsTrigger value="listings">Listings ({listings?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="lenders">Lenders ({lenders?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="automation">Automation ({issueCount})</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="loans">
          {loans === undefined ? (
            <Skeleton className="h-44 w-full rounded-2xl" />
          ) : loans.items.length === 0 ? (
            <Card className="rounded-2xl p-8 text-center text-sm text-[var(--color-ink-muted)]">
              No loans recorded yet.
            </Card>
          ) : (
            <>
              {/* Mobile card stack (< md) — zero horizontal table clipping */}
              <div className="space-y-3 md:hidden">
                {loans.items.map((loan) => (
                  <Card key={loan._id} className="space-y-3 rounded-2xl p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[var(--color-ink)]">
                          {loan.toolName}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-[var(--color-ink-muted)]">
                          {formatShortDate(loan.startDate)} → {formatShortDate(loan.endDate)}
                        </p>
                      </div>
                      <LoanStatusBadge status={loan.status} isOverdue={loan.isOverdue} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)]/70 pt-2.5 text-xs text-[var(--color-ink-muted)]">
                      <div>
                        <span>B: {loan.borrowerDisplayName}</span>
                        <span className="mx-1.5">·</span>
                        <span>L: {loan.lenderDisplayName}</span>
                      </div>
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
                    </div>
                    {loan.flaggedForAdminReview && (
                      <Badge tone="amber">Flagged for review</Badge>
                    )}
                  </Card>
                ))}
              </div>

              {/* Desktop hairline table (>= md) */}
              <div className="hidden overflow-x-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] md:block">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface-subtle)]/80 text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Tool</th>
                      <th className="px-4 py-3 font-semibold">Borrower / Lender</th>
                      <th className="px-4 py-3 font-semibold">Dates</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {loans.items.map((loan) => (
                      <tr key={loan._id} className="transition-colors hover:bg-[var(--color-surface-subtle)]/40">
                        <td className="px-4 py-3.5 font-medium text-[var(--color-ink)]">
                          {loan.toolName}
                          {loan.flaggedForAdminReview && (
                            <div className="mt-1">
                              <Badge tone="amber">Flagged for review</Badge>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--color-ink-muted)]">
                          <div>B: {loan.borrowerDisplayName}</div>
                          <div>L: {loan.lenderDisplayName}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--color-ink)]">
                          {formatShortDate(loan.startDate)} → {formatShortDate(loan.endDate)}
                        </td>
                        <td className="px-4 py-3.5">
                          <LoanStatusBadge status={loan.status} isOverdue={loan.isOverdue} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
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
            </>
          )}
        </TabsContent>

        <TabsContent value="listings">
          {listings === undefined ? (
            <Skeleton className="h-44 w-full rounded-2xl" />
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {listings.map((tool) => (
                <div
                  key={tool._id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--color-surface-subtle)]/35"
                >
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
            <Skeleton className="h-44 w-full rounded-2xl" />
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {lenders.map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--color-surface-subtle)]/35"
                >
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

        <TabsContent value="automation" className="space-y-5">
          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Outbox dead letters &amp; pending retries
            </h2>
            {outboxIssues === undefined ? (
              <Skeleton className="h-24 w-full rounded-2xl" />
            ) : outboxIssues.length === 0 ? (
              <Card className="rounded-2xl p-6 text-sm text-[var(--color-ink-muted)]">
                Zero failed or stalled webhook deliveries.
              </Card>
            ) : (
              <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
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

          <div className="space-y-2.5">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Failed overdue reminders
            </h2>
            {reminderIssues === undefined ? (
              <Skeleton className="h-24 w-full rounded-2xl" />
            ) : reminderIssues.length === 0 ? (
              <Card className="rounded-2xl p-6 text-sm text-[var(--color-ink-muted)]">
                Zero failed reminder records.
              </Card>
            ) : (
              <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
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
            <Skeleton className="h-44 w-full rounded-2xl" />
          ) : auditLogs.length === 0 ? (
            <Card className="rounded-2xl p-6 text-sm text-[var(--color-ink-muted)]">
              No audit entries recorded yet.
            </Card>
          ) : (
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {auditLogs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-[var(--color-surface-subtle)]/35"
                >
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
      <Card className="mx-auto max-w-md rounded-2xl p-8 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-rose-bg)] text-[var(--color-rose-ink)]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-[var(--color-ink)]">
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
