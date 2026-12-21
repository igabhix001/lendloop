import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { verifySignedPostRequest } from "./lib/hmac";

const http = httpRouter();

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

// Temporary spike endpoint retained strictly until live bidirectional n8n round-trip completes.
const SPIKE_PATH = "/api/n8n/spike-echo";
http.route({
  path: SPIKE_PATH,
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verification = await verifySignedPostRequest({
      request,
      secret: process.env.N8N_TO_CONVEX_WEBHOOK_SECRET,
      expectedPath: SPIKE_PATH,
    });
    if (!verification.ok) {
      return jsonResponse({ error: verification.code }, verification.status);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(verification.rawBodyText);
    } catch {
      return jsonResponse({ error: "INVALID_JSON" }, 400);
    }
    const obj = asRecord(parsed);
    const eventId = typeof obj?.eventId === "string" ? obj.eventId.trim() : "";
    const summary = typeof obj?.summary === "string" ? obj.summary.trim() : "";
    if (eventId.length < 4 || eventId.length > 100 || summary.length < 1 || summary.length > 120) {
      return jsonResponse({ error: "VALIDATION_ERROR" }, 400);
    }
    const result = await ctx.runMutation(internal.spike.recordSignedSpikeEvent, {
      requestId: verification.requestId,
      eventId,
      summary,
      nowMs: Date.now(),
    });
    if (result.replayed) {
      return jsonResponse({ error: "REPLAY_DETECTED", eventId: result.eventId }, 409);
    }
    return jsonResponse({ ok: true, eventId: result.eventId, duplicate: result.duplicate }, 200);
  }),
});

// Workflow A atomic idempotent mock-notification recording endpoint.
const NOTIF_RECORD_PATH = "/api/n8n/notification-record";
http.route({
  path: NOTIF_RECORD_PATH,
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verification = await verifySignedPostRequest({
      request,
      secret: process.env.N8N_TO_CONVEX_WEBHOOK_SECRET,
      expectedPath: NOTIF_RECORD_PATH,
    });
    if (!verification.ok) {
      return jsonResponse({ error: verification.code }, verification.status);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(verification.rawBodyText);
    } catch {
      return jsonResponse({ error: "INVALID_JSON" }, 400);
    }
    const obj = asRecord(parsed);
    const eventId = typeof obj?.eventId === "string" ? obj.eventId.trim() : "";
    const loanId = typeof obj?.loanId === "string" ? obj.loanId.trim() : "";
    const eventType = typeof obj?.eventType === "string" ? obj.eventType.trim() : "";
    const recipientRef = typeof obj?.recipientRef === "string" ? obj.recipientRef.trim() : "";
    const summary = typeof obj?.summary === "string" ? obj.summary.trim() : "";

    if (
      eventId.length < 6 ||
      eventId.length > 160 ||
      loanId.length < 4 ||
      loanId.length > 100 ||
      eventType.length < 4 ||
      eventType.length > 60 ||
      recipientRef.length < 4 ||
      recipientRef.length > 80 ||
      summary.length < 3 ||
      summary.length > 160
    ) {
      return jsonResponse({ error: "VALIDATION_ERROR" }, 400);
    }

    const result = await ctx.runMutation(internal.outbox.recordNotificationIdempotent, {
      requestId: verification.requestId,
      eventId,
      loanId,
      eventType,
      recipientRef,
      summary,
    });
    if (result.replayed) {
      return jsonResponse({ error: "REPLAY_DETECTED" }, 409);
    }
    if (result.invalidReference) {
      return jsonResponse({ error: "INVALID_REFERENCE" }, 404);
    }
    return jsonResponse(
      {
        status: "completed",
        eventId: result.eventId,
        notificationId: result.notificationId,
        duplicate: result.duplicate,
      },
      200,
    );
  }),
});

// Workflow B step 1: paginated overdue loans (server derives canonical date).
const OVERDUE_PATH = "/api/n8n/overdue-loans";
http.route({
  path: OVERDUE_PATH,
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verification = await verifySignedPostRequest({
      request,
      secret: process.env.N8N_TO_CONVEX_WEBHOOK_SECRET,
      expectedPath: OVERDUE_PATH,
    });
    if (!verification.ok) {
      return jsonResponse({ error: verification.code }, verification.status);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(verification.rawBodyText);
    } catch {
      return jsonResponse({ error: "INVALID_JSON" }, 400);
    }
    const obj = asRecord(parsed);
    const cursor =
      obj?.cursor === null || obj?.cursor === undefined
        ? null
        : typeof obj.cursor === "string"
          ? obj.cursor
          : undefined;
    const limit =
      obj?.limit === undefined
        ? 50
        : typeof obj.limit === "number" && Number.isFinite(obj.limit)
          ? obj.limit
          : NaN;

    if (cursor === undefined || Number.isNaN(limit) || limit < 1 || limit > 100) {
      return jsonResponse({ error: "VALIDATION_ERROR" }, 400);
    }

    const result = await ctx.runMutation(internal.reminders.listOverduePage, {
      requestId: verification.requestId,
      cursor,
      limit,
    });
    if (result.replayed) {
      return jsonResponse({ error: "REPLAY_DETECTED" }, 409);
    }
    return jsonResponse(
      {
        asOfDate: result.asOfDate,
        nextCursor: result.nextCursor,
        items: result.items,
      },
      200,
    );
  }),
});

// Workflow B step 2: atomic claim-before-process reminder.
const CLAIM_PATH = "/api/n8n/reminder-claim";
http.route({
  path: CLAIM_PATH,
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verification = await verifySignedPostRequest({
      request,
      secret: process.env.N8N_TO_CONVEX_WEBHOOK_SECRET,
      expectedPath: CLAIM_PATH,
    });
    if (!verification.ok) {
      return jsonResponse({ error: verification.code }, verification.status);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(verification.rawBodyText);
    } catch {
      return jsonResponse({ error: "INVALID_JSON" }, 400);
    }
    const obj = asRecord(parsed);
    const loanId = typeof obj?.loanId === "string" ? obj.loanId.trim() : "";
    const n8nExecutionId =
      typeof obj?.n8nExecutionId === "string" ? obj.n8nExecutionId.trim() : undefined;

    if (loanId.length < 4 || loanId.length > 100) {
      return jsonResponse({ error: "VALIDATION_ERROR" }, 400);
    }

    const result = await ctx.runMutation(internal.reminders.claimReminder, {
      requestId: verification.requestId,
      loanId,
      n8nExecutionId,
    });
    if (result.replayed) {
      return jsonResponse({ error: "REPLAY_DETECTED" }, 409);
    }
    return jsonResponse(
      {
        claimed: result.claimed,
        reason: result.reason,
        reminderId: result.reminderId,
        claimToken: result.claimToken,
        dedupeKey: result.dedupeKey,
        reminderDate: result.reminderDate,
        recipientRef: result.recipientRef,
        toolName: result.toolName,
        daysOverdue: result.daysOverdue,
      },
      200,
    );
  }),
});

// Workflow B step 3: fenced result write-back.
const RESULT_PATH = "/api/n8n/reminder-result";
http.route({
  path: RESULT_PATH,
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const verification = await verifySignedPostRequest({
      request,
      secret: process.env.N8N_TO_CONVEX_WEBHOOK_SECRET,
      expectedPath: RESULT_PATH,
    });
    if (!verification.ok) {
      return jsonResponse({ error: verification.code }, verification.status);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(verification.rawBodyText);
    } catch {
      return jsonResponse({ error: "INVALID_JSON" }, 400);
    }
    const obj = asRecord(parsed);
    const reminderId = typeof obj?.reminderId === "string" ? obj.reminderId.trim() : "";
    const loanId = typeof obj?.loanId === "string" ? obj.loanId.trim() : "";
    const claimToken = typeof obj?.claimToken === "string" ? obj.claimToken.trim() : "";
    const status = obj?.status;
    const n8nExecutionId =
      typeof obj?.n8nExecutionId === "string" ? obj.n8nExecutionId.trim() : undefined;
    const error = typeof obj?.error === "string" ? obj.error.trim() : undefined;

    if (
      reminderId.length < 4 ||
      loanId.length < 4 ||
      claimToken.length < 16 ||
      (status !== "sent" && status !== "failed")
    ) {
      return jsonResponse({ error: "VALIDATION_ERROR" }, 400);
    }

    const result = await ctx.runMutation(internal.reminders.finalizeReminderResult, {
      requestId: verification.requestId,
      reminderId,
      loanId,
      claimToken,
      status,
      n8nExecutionId,
      error,
    });
    if (result.replayed) {
      return jsonResponse({ error: "REPLAY_DETECTED" }, 409);
    }
    if (result.invalidReference) {
      return jsonResponse({ error: "INVALID_REFERENCE", reason: result.reason }, 404);
    }
    if (result.staleClaim) {
      return jsonResponse({ error: "STALE_CLAIM", reason: result.reason }, 409);
    }
    return jsonResponse(
      {
        recorded: result.recorded,
        duplicate: result.duplicate,
        reason: result.reason,
      },
      200,
    );
  }),
});

export default http;
