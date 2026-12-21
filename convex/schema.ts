import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  auditActionValidator,
  automationEventKindValidator,
  loanStatusValidator,
  outboxEventTypeValidator,
  toolCategoryValidator,
  toolConditionValidator,
  userRoleValidator,
} from "./lib/validators";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    clerkUserId: v.string(),
    recipientRef: v.string(),
    displayName: v.string(),
    email: v.optional(v.string()),
    role: userRoleValidator,
    isTrustedLender: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_token_identifier", ["tokenIdentifier"])
    .index("by_clerk_user_id", ["clerkUserId"])
    .index("by_recipient_ref", ["recipientRef"])
    .index("by_role", ["role"]),

  tools: defineTable({
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
    ownerId: v.id("users"),
    archivedAt: v.optional(v.number()),
    archivedBy: v.optional(v.id("users")),
    archiveReason: v.optional(
      v.union(v.literal("owner_deleted"), v.literal("admin_removed")),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_archived_and_category", ["archivedAt", "category"])
    .index("by_owner_and_archived", ["ownerId", "archivedAt"])
    .index("by_created_at", ["createdAt"]),

  loans: defineTable({
    toolId: v.id("tools"),
    toolNameSnapshot: v.string(),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatusValidator,
    note: v.optional(v.string()),
    decisionNote: v.optional(v.string()),
    decidedAt: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    returnedBy: v.optional(v.id("users")),
    flaggedForAdminReview: v.optional(v.boolean()),
    flagReason: v.optional(v.string()),
    version: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    // Full non-truncated slice for status === "approved" on a single tool (bounded by horizon).
    .index("by_tool_and_status", ["toolId", "status", "endDate"])
    .index("by_borrower_and_created", ["borrowerId", "createdAt"])
    .index("by_lender_and_created", ["lenderId", "createdAt"])
    .index("by_status_and_end_date", ["status", "endDate"])
    .index("by_created_at", ["createdAt"]),

  webhookOutbox: defineTable({
    eventId: v.string(),
    eventType: outboxEventTypeValidator,
    loanId: v.id("loans"),
    payloadJson: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("delivered"),
      v.literal("dead_letter"),
    ),
    attemptCount: v.number(),
    nextAttemptAt: v.number(),
    claimToken: v.optional(v.string()),
    leaseExpiresAt: v.optional(v.number()),
    lastAttemptAt: v.optional(v.number()),
    failedAt: v.optional(v.number()),
    deliveredAt: v.optional(v.number()),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_event_id", ["eventId"])
    .index("by_status_and_next_attempt", ["status", "nextAttemptAt"])
    .index("by_status_and_lease", ["status", "leaseExpiresAt"])
    .index("by_loan_id", ["loanId"]),

  reminderRecords: defineTable({
    dedupeKey: v.string(),
    loanId: v.id("loans"),
    reminderDate: v.string(),
    status: v.union(v.literal("processing"), v.literal("sent"), v.literal("failed")),
    claimToken: v.optional(v.string()),
    leaseExpiresAt: v.optional(v.number()),
    attemptCount: v.number(),
    lastAttemptAt: v.optional(v.number()),
    sentAt: v.optional(v.number()),
    failedAt: v.optional(v.number()),
    n8nExecutionId: v.optional(v.string()),
    lastError: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_dedupe_key", ["dedupeKey"])
    .index("by_status_and_lease", ["status", "leaseExpiresAt"])
    .index("by_status_and_date", ["status", "reminderDate"])
    .index("by_loan_and_created", ["loanId", "createdAt"]),

  /** Atomic idempotent durable mock-notification sink for both Workflow A and Workflow B. */
  notificationLogs: defineTable({
    dedupeKey: v.string(),
    channel: v.literal("mock_log"),
    workflow: v.union(v.literal("request_notification"), v.literal("overdue_reminder")),
    eventType: v.string(),
    loanId: v.id("loans"),
    recipientRef: v.string(),
    summary: v.string(),
    createdAt: v.number(),
  })
    .index("by_dedupe_key", ["dedupeKey"])
    .index("by_loan_and_created", ["loanId", "createdAt"]),

  automationEvents: defineTable({
    loanId: v.id("loans"),
    eventKey: v.string(),
    kind: automationEventKindValidator,
    summary: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_loan_and_created", ["loanId", "createdAt"])
    .index("by_event_key", ["eventKey"]),

  auditLogs: defineTable({
    actorType: v.union(v.literal("user"), v.literal("admin"), v.literal("system")),
    actorUserId: v.optional(v.id("users")),
    actorLabel: v.string(),
    action: auditActionValidator,
    targetType: v.union(
      v.literal("tool"),
      v.literal("loan"),
      v.literal("user"),
      v.literal("outbox"),
    ),
    targetId: v.string(),
    metadataJson: v.string(),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  replayNonces: defineTable({
    direction: v.literal("n8n_to_convex"),
    requestId: v.string(),
    expiresAt: v.number(),
  })
    .index("by_direction_and_request_id", ["direction", "requestId"])
    .index("by_expires_at", ["expiresAt"]),

  appClock: defineTable({
    key: v.literal("canonical"),
    today: v.string(),
    timezone: v.string(),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  // Temporary spike tables retained strictly until live bidirectional n8n round-trip completes.
  spikeReplayNonces: defineTable({
    direction: v.literal("n8n_to_convex"),
    requestId: v.string(),
    expiresAt: v.number(),
  })
    .index("by_direction_and_request_id", ["direction", "requestId"])
    .index("by_expires_at", ["expiresAt"]),

  spikeEvents: defineTable({
    eventId: v.string(),
    summary: v.string(),
    createdAt: v.number(),
  }).index("by_event_id", ["eventId"]),
});
