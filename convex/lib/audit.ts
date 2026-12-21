import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type AuditAction =
  | "admin.remove_listing"
  | "admin.force_return"
  | "admin.set_trusted_lender"
  | "admin.retry_outbox"
  | "system.role_changed"
  | "system.pending_expired";

export type AuditTargetType = "tool" | "loan" | "user" | "outbox";

export async function logAudit(
  ctx: MutationCtx,
  params: {
    actorType: "user" | "admin" | "system";
    actorUserId?: Id<"users">;
    actorLabel: string;
    action: AuditAction;
    targetType: AuditTargetType;
    targetId: string;
    metadata: Record<string, string | number | boolean | null>;
    nowMs?: number;
  },
): Promise<void> {
  await ctx.db.insert("auditLogs", {
    actorType: params.actorType,
    actorUserId: params.actorUserId,
    actorLabel: params.actorLabel,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    metadataJson: JSON.stringify(params.metadata),
    createdAt: params.nowMs ?? Date.now(),
  });
}
