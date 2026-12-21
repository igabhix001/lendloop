import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { logAudit } from "./lib/audit";
import { requireIdentity, requireUser } from "./lib/auth";
import { appError } from "./lib/errors";
import { deriveOpaqueRecipientRef, userRoleValidator } from "./lib/validators";

const currentUserReturn = v.object({
  _id: v.id("users"),
  displayName: v.string(),
  role: userRoleValidator,
  isTrustedLender: v.boolean(),
});

/** Returns current authenticated user profile, or null while awaiting initial bootstrap. */
export const getCurrent = query({
  args: {},
  returns: v.union(currentUserReturn, v.null()),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token_identifier", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return null;
    return {
      _id: user._id,
      displayName: user.displayName,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

/**
 * Authenticated bootstrap operation (cannot require an existing user record).
 * Accepts ZERO role arguments: new users always default to "user", and existing users'
 * role is NEVER modified or restored here (so a revoked admin stays "user").
 */
export const upsertCurrent = mutation({
  args: {},
  returns: currentUserReturn,
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const nowMs = Date.now();
    const rawName =
      identity.name?.trim() ||
      [identity.givenName, identity.familyName].filter(Boolean).join(" ").trim() ||
      identity.nickname?.trim() ||
      "Neighbor";
    const displayName = rawName.slice(0, 80);
    const email = identity.email?.trim() || undefined;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_token_identifier", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (existing) {
      await ctx.db.patch("users", existing._id, {
        displayName,
        email,
        updatedAt: nowMs,
      });
      return {
        _id: existing._id,
        displayName,
        role: existing.role,
        isTrustedLender: existing.isTrustedLender,
      };
    }

    const recipientRef = await deriveOpaqueRecipientRef(identity.tokenIdentifier);
    const userId = await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      clerkUserId: identity.subject,
      recipientRef,
      displayName,
      email,
      role: "user",
      isTrustedLender: false,
      createdAt: nowMs,
      updatedAt: nowMs,
    });

    return {
      _id: userId,
      displayName,
      role: "user" as const,
      isTrustedLender: false,
    };
  },
});

/** Internal-only role promotion/demotion invoked via Convex CLI or Dashboard. */
export const setRole = internalMutation({
  args: {
    clerkUserId: v.string(),
    role: userRoleValidator,
  },
  returns: v.object({
    userId: v.id("users"),
    previousRole: userRoleValidator,
    role: userRoleValidator,
  }),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_user_id", (q) => q.eq("clerkUserId", args.clerkUserId.trim()))
      .unique();
    if (!user) {
      throw appError("NOT_FOUND", `No user found for clerkUserId=${args.clerkUserId}`);
    }
    const previousRole = user.role;
    const nowMs = Date.now();
    await ctx.db.patch("users", user._id, {
      role: args.role,
      updatedAt: nowMs,
    });
    await logAudit(ctx, {
      actorType: "system",
      actorLabel: "cli:internal.users.setRole",
      action: "system.role_changed",
      targetType: "user",
      targetId: user._id,
      metadata: { previousRole, nextRole: args.role },
      nowMs,
    });
    return { userId: user._id, previousRole, role: args.role };
  },
});

/** Authenticated profile summary helper (never exposes other users' emails or IDs). */
export const getMyRole = query({
  args: {},
  returns: userRoleValidator,
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return user.role;
  },
});
