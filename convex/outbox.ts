import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction, internalMutation } from "./_generated/server";
import {
  MAX_OUTBOX_ATTEMPTS,
  OUTBOX_BACKOFF_MS,
  OUTBOX_FETCH_TIMEOUT_MS,
  OUTBOX_LEASE_MS,
  REPLAY_NONCE_TTL_MS,
} from "./lib/constants";
import { HMAC_HEADERS, HMAC_VERSION, signCanonicalRequest } from "./lib/hmac";

function sanitizeError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/[\r\n]+/g, " ").slice(0, 300);
}

/** Atomically claims a due outbox row with a fencing UUID token and lease expiry. */
export const claimOutboxEvent = internalMutation({
  args: {
    outboxId: v.id("webhookOutbox"),
    claimToken: v.string(),
  },
  returns: v.union(
    v.object({
      claimed: v.literal(true),
      eventId: v.string(),
      payloadJson: v.string(),
      attemptCount: v.number(),
    }),
    v.object({
      claimed: v.literal(false),
      reason: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const row = await ctx.db.get("webhookOutbox", args.outboxId);
    if (!row) return { claimed: false as const, reason: "not_found" };
    if (row.status === "delivered" || row.status === "dead_letter") {
      return { claimed: false as const, reason: row.status };
    }
    const nowMs = Date.now();
    if (row.status === "processing" && row.leaseExpiresAt && row.leaseExpiresAt > nowMs) {
      return { claimed: false as const, reason: "lease_active" };
    }
    if (row.status === "pending" && row.nextAttemptAt > nowMs) {
      return { claimed: false as const, reason: "not_due" };
    }
    if (row.attemptCount >= MAX_OUTBOX_ATTEMPTS) {
      await ctx.db.patch("webhookOutbox", row._id, {
        status: "dead_letter",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: row.failedAt ?? nowMs,
        lastError: row.lastError ?? "max_attempts_exhausted",
      });
      return { claimed: false as const, reason: "dead_letter" };
    }

    const nextAttemptCount = row.attemptCount + 1;
    await ctx.db.patch("webhookOutbox", row._id, {
      status: "processing",
      attemptCount: nextAttemptCount,
      claimToken: args.claimToken,
      leaseExpiresAt: nowMs + OUTBOX_LEASE_MS,
      lastAttemptAt: nowMs,
    });
    return {
      claimed: true as const,
      eventId: row.eventId,
      payloadJson: row.payloadJson,
      attemptCount: nextAttemptCount,
    };
  },
});

/** Only the holder of the active fencing claimToken may finalize delivery. */
export const finalizeOutboxDelivered = internalMutation({
  args: {
    outboxId: v.id("webhookOutbox"),
    claimToken: v.string(),
  },
  returns: v.object({ applied: v.boolean(), staleClaim: v.boolean() }),
  handler: async (ctx, args) => {
    const row = await ctx.db.get("webhookOutbox", args.outboxId);
    if (!row) return { applied: false, staleClaim: true };
    if (row.status === "delivered") {
      return { applied: false, staleClaim: false };
    }
    if (row.status !== "processing" || row.claimToken !== args.claimToken) {
      return { applied: false, staleClaim: true };
    }

    const nowMs = Date.now();
    await ctx.db.patch("webhookOutbox", row._id, {
      status: "delivered",
      claimToken: undefined,
      leaseExpiresAt: undefined,
      deliveredAt: nowMs,
      lastError: undefined,
    });

    const eventKey = `outbox:${row.eventId}:status`;
    const timeline = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_key", (q) => q.eq("eventKey", eventKey))
      .unique();
    if (timeline) {
      await ctx.db.patch("automationEvents", timeline._id, {
        kind: "notification_sent",
        summary: "Request notification sent",
        updatedAt: nowMs,
      });
    }
    return { applied: true, staleClaim: false };
  },
});

/** Only the holder of the active fencing claimToken may record failure or dead-letter. */
export const finalizeOutboxFailed = internalMutation({
  args: {
    outboxId: v.id("webhookOutbox"),
    claimToken: v.string(),
    error: v.string(),
  },
  returns: v.object({
    applied: v.boolean(),
    staleClaim: v.boolean(),
    deadLettered: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const row = await ctx.db.get("webhookOutbox", args.outboxId);
    if (!row || row.status === "delivered") {
      return { applied: false, staleClaim: false, deadLettered: false };
    }
    if (row.status !== "processing" || row.claimToken !== args.claimToken) {
      return { applied: false, staleClaim: true, deadLettered: false };
    }

    const nowMs = Date.now();
    const safeError = sanitizeError(args.error);
    const eventKey = `outbox:${row.eventId}:status`;
    const timeline = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_key", (q) => q.eq("eventKey", eventKey))
      .unique();

    if (row.attemptCount >= MAX_OUTBOX_ATTEMPTS) {
      await ctx.db.patch("webhookOutbox", row._id, {
        status: "dead_letter",
        claimToken: undefined,
        leaseExpiresAt: undefined,
        failedAt: nowMs,
        lastError: safeError,
      });
      if (timeline && timeline.kind !== "notification_sent") {
        await ctx.db.patch("automationEvents", timeline._id, {
          kind: "notification_failed",
          summary: "Request notification failed (retries exhausted)",
          updatedAt: nowMs,
        });
      }
      return { applied: true, staleClaim: false, deadLettered: true };
    }

    const backoffMs =
      OUTBOX_BACKOFF_MS[Math.min(row.attemptCount - 1, OUTBOX_BACKOFF_MS.length - 1)]!;
    await ctx.db.patch("webhookOutbox", row._id, {
      status: "pending",
      claimToken: undefined,
      leaseExpiresAt: undefined,
      nextAttemptAt: nowMs + backoffMs,
      lastError: safeError,
    });
    if (timeline && timeline.kind !== "notification_sent") {
      await ctx.db.patch("automationEvents", timeline._id, {
        kind: "notification_queued",
        summary: `Notification retry scheduled (attempt ${row.attemptCount}/${MAX_OUTBOX_ATTEMPTS})`,
        updatedAt: nowMs,
      });
    }
    await ctx.scheduler.runAfter(backoffMs, internal.outbox.deliver, { outboxId: row._id });
    return { applied: true, staleClaim: false, deadLettered: false };
  },
});

/**
 * Signed outbound delivery action for Workflow A.
 * Expects synchronous completion ack: HTTP 200 JSON { status: "completed", eventId }.
 * 202 Accepted or mismatched body is treated as a retryable failure.
 */
export const deliver = internalAction({
  args: { outboxId: v.id("webhookOutbox") },
  returns: v.object({ outcome: v.string() }),
  handler: async (ctx, args): Promise<{ outcome: string }> => {
    const claimToken = crypto.randomUUID();
    const claim:
      | { claimed: true; eventId: string; payloadJson: string; attemptCount: number }
      | { claimed: false; reason: string } = await ctx.runMutation(
      internal.outbox.claimOutboxEvent,
      {
        outboxId: args.outboxId,
        claimToken,
      },
    );
    if (!claim.claimed) {
      return { outcome: `skipped:${claim.reason}` };
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    const secret = process.env.CONVEX_TO_N8N_WEBHOOK_SECRET;
    if (!webhookUrl || !secret) {
      await ctx.runMutation(internal.outbox.finalizeOutboxFailed, {
        outboxId: args.outboxId,
        claimToken,
        error: "missing_webhook_configuration",
      });
      return { outcome: "failed:missing_config" };
    }

    let path: string;
    try {
      path = new URL(webhookUrl).pathname;
    } catch {
      await ctx.runMutation(internal.outbox.finalizeOutboxFailed, {
        outboxId: args.outboxId,
        claimToken,
        error: "invalid_webhook_url",
      });
      return { outcome: "failed:invalid_url" };
    }

    const timestamp = String(Math.floor(Date.now() / 1000));
    const requestId = `req_${crypto.randomUUID().replace(/-/g, "")}`;
    const signed = await signCanonicalRequest({
      secret,
      timestamp,
      requestId,
      method: "POST",
      path,
      rawBody: claim.payloadJson,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OUTBOX_FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        redirect: "error",
        headers: {
          "content-type": "application/json",
          [HMAC_HEADERS.version]: HMAC_VERSION,
          [HMAC_HEADERS.timestamp]: timestamp,
          [HMAC_HEADERS.requestId]: requestId,
          [HMAC_HEADERS.eventId]: claim.eventId,
          [HMAC_HEADERS.signature]: signed.signatureHeader,
        },
        body: claim.payloadJson,
        signal: controller.signal,
      });
      const text = await res.text();
      if (!res.ok) {
        await ctx.runMutation(internal.outbox.finalizeOutboxFailed, {
          outboxId: args.outboxId,
          claimToken,
          error: `http_${res.status}`,
        });
        return { outcome: `failed:http_${res.status}` };
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      const ack = parsed as { status?: unknown; eventId?: unknown } | null;
      if (ack?.status !== "completed" || ack?.eventId !== claim.eventId) {
        await ctx.runMutation(internal.outbox.finalizeOutboxFailed, {
          outboxId: args.outboxId,
          claimToken,
          error: "invalid_sync_completion_ack",
        });
        return { outcome: "failed:invalid_ack" };
      }

      const fin: { applied: boolean; staleClaim: boolean } = await ctx.runMutation(
        internal.outbox.finalizeOutboxDelivered,
        {
          outboxId: args.outboxId,
          claimToken,
        },
      );
      return { outcome: fin.staleClaim ? "stale_claim" : "delivered" };
    } catch (err) {
      await ctx.runMutation(internal.outbox.finalizeOutboxFailed, {
        outboxId: args.outboxId,
        claimToken,
        error: sanitizeError(err),
      });
      return { outcome: "failed:network_or_timeout" };
    } finally {
      clearTimeout(timer);
    }
  },
});

/**
 * Atomic idempotent mock-notification recording endpoint backing Workflow A.
 * Replaces check-then-insert n8n Data Tables with Convex serializable OCC uniqueness.
 */
export const recordNotificationIdempotent = internalMutation({
  args: {
    requestId: v.string(),
    eventId: v.string(),
    loanId: v.string(),
    eventType: v.string(),
    recipientRef: v.string(),
    summary: v.string(),
  },
  returns: v.object({
    replayed: v.boolean(),
    invalidReference: v.boolean(),
    duplicate: v.boolean(),
    notificationId: v.optional(v.string()),
    eventId: v.string(),
  }),
  handler: async (ctx, args) => {
    const nowMs = Date.now();
    const existingNonce = await ctx.db
      .query("replayNonces")
      .withIndex("by_direction_and_request_id", (q) =>
        q.eq("direction", "n8n_to_convex").eq("requestId", args.requestId),
      )
      .unique();
    if (existingNonce) {
      return {
        replayed: true,
        invalidReference: false,
        duplicate: false,
        eventId: args.eventId,
      };
    }
    await ctx.db.insert("replayNonces", {
      direction: "n8n_to_convex",
      requestId: args.requestId,
      expiresAt: nowMs + REPLAY_NONCE_TTL_MS,
    });

    const outbox = await ctx.db
      .query("webhookOutbox")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (!outbox || outbox.loanId !== args.loanId || outbox.eventType !== args.eventType) {
      return {
        replayed: false,
        invalidReference: true,
        duplicate: false,
        eventId: args.eventId,
      };
    }

    let expectedRecipientRef: string | undefined;
    try {
      const payload = JSON.parse(outbox.payloadJson) as { recipientRef?: unknown };
      if (typeof payload.recipientRef === "string") {
        expectedRecipientRef = payload.recipientRef;
      }
    } catch {
      expectedRecipientRef = undefined;
    }
    if (!expectedRecipientRef || expectedRecipientRef !== args.recipientRef) {
      return {
        replayed: false,
        invalidReference: true,
        duplicate: false,
        eventId: args.eventId,
      };
    }

    const dedupeKey = `wfA:${args.eventId}`;
    const existingLog = await ctx.db
      .query("notificationLogs")
      .withIndex("by_dedupe_key", (q) => q.eq("dedupeKey", dedupeKey))
      .unique();
    if (existingLog) {
      return {
        replayed: false,
        invalidReference: false,
        duplicate: true,
        notificationId: existingLog._id,
        eventId: args.eventId,
      };
    }

    const notificationId = await ctx.db.insert("notificationLogs", {
      dedupeKey,
      channel: "mock_log",
      workflow: "request_notification",
      eventType: args.eventType,
      loanId: outbox.loanId,
      recipientRef: args.recipientRef,
      summary: args.summary.trim().slice(0, 160),
      createdAt: nowMs,
    });

    return {
      replayed: false,
      invalidReference: false,
      duplicate: false,
      notificationId,
      eventId: args.eventId,
    };
  },
});

/** Crash-recovery sweep for due pending rows AND expired processing leases. */
export const sweepOutbox = internalMutation({
  args: {},
  returns: v.object({ rescheduled: v.number(), deadLettered: v.number() }),
  handler: async (ctx) => {
    const nowMs = Date.now();
    const expiredLeases = await ctx.db
      .query("webhookOutbox")
      .withIndex("by_status_and_lease", (q) =>
        q.eq("status", "processing").lte("leaseExpiresAt", nowMs),
      )
      .take(50);

    let rescheduled = 0;
    let deadLettered = 0;

    for (const row of expiredLeases) {
      if (row.attemptCount >= MAX_OUTBOX_ATTEMPTS) {
        await ctx.db.patch("webhookOutbox", row._id, {
          status: "dead_letter",
          claimToken: undefined,
          leaseExpiresAt: undefined,
          failedAt: nowMs,
          lastError: row.lastError ?? "lease_expired_max_attempts",
        });
        const timeline = await ctx.db
          .query("automationEvents")
          .withIndex("by_event_key", (q) => q.eq("eventKey", `outbox:${row.eventId}:status`))
          .unique();
        if (timeline && timeline.kind !== "notification_sent") {
          await ctx.db.patch("automationEvents", timeline._id, {
            kind: "notification_failed",
            summary: "Request notification failed (retries exhausted)",
            updatedAt: nowMs,
          });
        }
        deadLettered += 1;
      } else {
        await ctx.db.patch("webhookOutbox", row._id, {
          status: "pending",
          claimToken: undefined,
          leaseExpiresAt: undefined,
          nextAttemptAt: nowMs,
          lastError: row.lastError ?? "lease_expired_recovered",
        });
        await ctx.scheduler.runAfter(0, internal.outbox.deliver, { outboxId: row._id });
        rescheduled += 1;
      }
    }

    const duePending = await ctx.db
      .query("webhookOutbox")
      .withIndex("by_status_and_next_attempt", (q) =>
        q.eq("status", "pending").lte("nextAttemptAt", nowMs),
      )
      .take(50);

    for (const row of duePending) {
      await ctx.scheduler.runAfter(0, internal.outbox.deliver, { outboxId: row._id });
      rescheduled += 1;
    }

    return { rescheduled, deadLettered };
  },
});

/** Daily cleanup of expired transport replay nonces. */
export const cleanupReplayNonces = internalMutation({
  args: {},
  returns: v.object({ deleted: v.number() }),
  handler: async (ctx) => {
    const nowMs = Date.now();
    const expired = await ctx.db
      .query("replayNonces")
      .withIndex("by_expires_at", (q) => q.lt("expiresAt", nowMs))
      .take(200);
    for (const nonce of expired) {
      await ctx.db.delete("replayNonces", nonce._id);
    }
    return { deleted: expired.length };
  },
});
