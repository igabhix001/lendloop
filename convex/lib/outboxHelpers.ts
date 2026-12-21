import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type OutboxEventType =
  | "loan.requested"
  | "loan.approved"
  | "loan.declined"
  | "loan.cancelled"
  | "loan.expired"
  | "loan.returned";

export interface MinimalWebhookPayload {
  eventId: string;
  eventType: OutboxEventType;
  loanId: string;
  toolId: string;
  toolName: string;
  status: Doc<"loans">["status"];
  startDate: string;
  endDate: string;
  recipientRole: "lender" | "borrower";
  recipientRef: string;
}

const EVENT_LABELS: Record<OutboxEventType, string> = {
  "loan.requested": "Request notification queued",
  "loan.approved": "Approval notification queued",
  "loan.declined": "Decline notification queued",
  "loan.cancelled": "Cancellation notification queued",
  "loan.expired": "Expiry notification queued",
  "loan.returned": "Return notification queued",
};

/**
 * Atomically inserts a durable outbox record, an initial queued timeline entry,
 * and schedules immediate outbound delivery (committed only if the mutation commits).
 */
export async function enqueueLoanEvent(
  ctx: MutationCtx,
  params: {
    loan: Doc<"loans">;
    eventType: OutboxEventType;
    recipientRole: "lender" | "borrower";
    recipientUser: Doc<"users">;
    nowMs: number;
  },
): Promise<{ outboxId: Id<"webhookOutbox">; eventId: string }> {
  const eventId = `loan:${params.loan._id}:${params.eventType}:v${params.loan.version}`;
  const payload: MinimalWebhookPayload = {
    eventId,
    eventType: params.eventType,
    loanId: params.loan._id,
    toolId: params.loan.toolId,
    toolName: params.loan.toolNameSnapshot,
    status: params.loan.status,
    startDate: params.loan.startDate,
    endDate: params.loan.endDate,
    recipientRole: params.recipientRole,
    recipientRef: params.recipientUser.recipientRef,
  };

  const outboxId = await ctx.db.insert("webhookOutbox", {
    eventId,
    eventType: params.eventType,
    loanId: params.loan._id,
    payloadJson: JSON.stringify(payload),
    status: "pending",
    attemptCount: 0,
    nextAttemptAt: params.nowMs,
    createdAt: params.nowMs,
  });

  await ctx.db.insert("automationEvents", {
    loanId: params.loan._id,
    eventKey: `outbox:${eventId}:status`,
    kind: "notification_queued",
    summary: EVENT_LABELS[params.eventType],
    createdAt: params.nowMs,
    updatedAt: params.nowMs,
  });

  await ctx.scheduler.runAfter(0, internal.outbox.deliver, { outboxId });
  return { outboxId, eventId };
}
