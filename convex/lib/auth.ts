import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { appError } from "./errors";

type DbCtx = QueryCtx | MutationCtx;

export async function requireIdentity(ctx: DbCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw appError("UNAUTHENTICATED", "Sign in required to access this resource.");
  }
  return identity;
}

/**
 * Resolves the authoritative Convex user record by verified identity.tokenIdentifier.
 * Fails closed if Clerk auth succeeded but bootstrap profile upsert has not run yet.
 */
export async function requireUser(ctx: DbCtx): Promise<Doc<"users">> {
  const identity = await requireIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_token_identifier", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user) {
    throw appError(
      "PROFILE_NOT_INITIALIZED",
      "Your profile is still being initialized. Please retry in a moment.",
    );
  }
  return user;
}

export async function requireAdmin(ctx: DbCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw appError("FORBIDDEN", "Administrator access is required.");
  }
  return user;
}
