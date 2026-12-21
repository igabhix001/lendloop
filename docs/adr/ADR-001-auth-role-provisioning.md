# ADR-001: Clerk Authentication & Safe Role Provisioning

- **Status:** Proposed (pending Clerk + Convex spike verification)
- **Date:** 2026-12-21 (revised after Principal Engineer review)

## Problem
LendLoop uses Clerk for auth and Convex for backend logic with two roles (`user`, `admin`). Reading roles from client args, Clerk `unsafeMetadata`, or automatically re-promoting revoked admins during profile sync risks privilege escalation and sticky revoked privileges.

## Selected Approach
- Configure `convex/auth.config.ts` with `CLERK_JWT_ISSUER_DOMAIN` and `applicationID: "convex"`.
- Place Clerk middleware in **`src/proxy.ts`** (Next.js 16 convention) for UX route handling only — Convex remains the security boundary.
- Store **`tokenIdentifier`** (from `identity.tokenIdentifier`) as the authoritative unique identity key (`by_token_identifier`), while keeping `clerkUserId` (`identity.subject`) solely for operator reference under the single trusted Clerk issuer assumption.
- **Provisioning:** `users.upsertCurrent` is transactional and idempotent, accepts zero role arguments, creates new users strictly as `"user"`, generates an opaque `recipientRef`, and **never modifies or restores `role` on existing users** (so a demoted admin stays `"user"`).
- **Promotion / demotion:** Exclusively via `internal.users.setRole` invoked from the Convex CLI/dashboard (`npx convex run` verified for queries in spike; `internal.users.setRole` mutation CLI invocation verified in Phase 4).
- **UI readiness:** Authenticated screens wait for Convex authentication readiness (`useConvexAuth()` / `<Authenticated>`), not just Clerk's `isSignedIn`, before invoking protected queries.

## Trade-offs
- **Pros:** Zero client escalation surface, no auto-re-promotion of revoked admins, clean multi-issuer safety via `tokenIdentifier`.
- **Cons:** Promoting an admin requires a one-line CLI/dashboard command instead of an env var flag.

## Failure Modes
- Missing Clerk `convex` JWT template or mismatched `CLERK_JWT_ISSUER_DOMAIN` yields `null` identity -> fail closed (`UNAUTHENTICATED`).
- Brief window after Clerk sign-in before `upsertCurrent` completes -> protected mutations return a recoverable `PROFILE_NOT_INITIALIZED` / `UNAUTHENTICATED` state; UI calls `upsertCurrent` automatically on `<Authenticated>` mount.
