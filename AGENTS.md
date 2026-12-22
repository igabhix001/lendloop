# AGENTS.md — LendLoop Project Engineering Instructions

Persistent rules and context for coding agents working in this repository.

## 1. Project Identity & Status
- **Product:** LendLoop — neighborhood tool-lending board with n8n automation (Fluence International, Inc. take-home assignment).
- **Source of truth:** `docs/REQUIREMENTS.md` and `docs/REQUIREMENTS_TRACEABILITY.md` (official brief separated from enhancements/non-goals).
- **Status:** Release-acceptance complete — full app, live Convex + n8n Cloud integration, real Clerk-authenticated browser E2E, fresh-clone check, and CI green. Temporary spike artifacts removed.

## 2. Verified Stack & Environment Facts (`2026-12-21`)
- **Tooling:** `Node v22.14.0`, `pnpm 11.25.0`, `git 2.53.0`, `gh` logged in (`igabhix001`), `Docker 29.8.2`, `Compose v5.6.0`, `ngrok 3.39.11`.
- **Target packages (registry verified):** `next@16.5.3`, `react@19.3.1`, `@clerk/nextjs@7.15.3`, `convex@1.52.0`, `convex-test@0.0.76`, `vitest@5.1.2`, `@playwright/test@1.66.1`, `tailwindcss@4.3.5`, `lucide-react@1.94.0`.
- **Next.js 16 gotcha:** Clerk middleware lives in **`src/proxy.ts`**, NOT `middleware.ts`.
- **Clerk:** Dedicated dev app `app_3NnBQckPl2SwpCk0VC0qDHZpkld` (`LendLoop`), dev instance `ins_3NnBQcS8HgcFvpCR2ET9SYidLP9`. Never print `CLERK_SECRET_KEY` or JWTs.
- **Convex:** CLI `1.52.0` authenticated locally. Create/use dedicated `lendloop` project only. Never touch unrelated projects.
- **n8n:** Pinned Docker tags `n8nio/n8n:2.50.17` and `n8nio/runners:2.50.17`. Always follow the installed `n8n-skills` routing protocol (`PROTOCOL.md`) and relevant n8n skills before creating/updating workflows. In n8n 2.x, `N8N_BLOCK_ENV_ACCESS_IN_NODE=true` by default — keep it enabled.
- **Vercel:** Connected (`igabhix001`, Hobby plan). Dedicated `lendloop` project (`prj_aATRFcYo2wJ3oUxyGm0oys1U5ppm`) created and linked to `main`; never touch unrelated projects.

## 3. Non-Negotiable Domain, Security & Architecture Invariants
1. **Convex is the authorization source of truth.** UI waits for `useConvexAuth()`. Use `identity.tokenIdentifier` as the authoritative user key. Every non-public query/mutation calls `requireUser(ctx)` or `requireAdmin(ctx)`.
2. **Role safety:** `users.upsertCurrent` takes zero role args, defaults new users to `"user"`, and **never** writes or restores `role` on existing users. Role changes happen exclusively via `internal.users.setRole`.
3. **Public catalog minimization:** `tools.listPublicAvailable` has an explicit `returns` validator and emits **EXACTLY `{ name, category }`** — no `_id`, no owner, no description, no condition, no trusted badge.
4. **Custody & availability invariants:**
   - `overdue` (`status === "approved" && endDate < todayInTz`) is **derived**, never stored, and remains **unavailable (`currently_lent`) until returned**.
   - Future approved reservations (`startDate > todayInTz`) do NOT make a tool unavailable today, **but** block overlapping approvals.
   - An unreturned overdue loan blocks **ALL** new approvals on that tool until returned.
   - `loans.approve` revalidates listing state, ownership, dates (`endDate >= todayInTz` — stale pending blocked), and runs a **non-truncated `.collect()`** overlap check over `approved` loans inside Convex OCC.
   - Cannot return a future reservation before `startDate`. Only lender/admin may return.
   - Owner `tools.remove` is **blocked** if ANY approved unreturned loan exists (active, overdue, or future). Admin `removeListing` preserves all approved loans, cancels pending requests, and flags unreturned obligations.
5. **Dates & timezone:** Inclusive ISO `YYYY-MM-DD`, strict calendar validation, max 30 inclusive days, single validated `APP_TIMEZONE` formatted with `Intl.DateTimeFormat.formatToParts`, plus reactive `appClock` singleton updated at midnight.
6. **Outbox & sync ack:** `webhookOutbox` stores `leaseExpiresAt`, `claimToken`, `lastAttemptAt`, `failedAt`, `attemptCount` (`maxAttempts = 5` incl. initial). Only the holder of the current valid `claimToken` may finalize. Workflow A returns `200` only after durable completion (single source of truth).
7. **Reminders:** Atomic claim-before-process `reminderRecords` with Convex-derived `reminderDate` & `dedupeKey`. Never trust workflow-supplied dates.
8. **HMAC-SHA256 `v1`:** Signed `POST` endpoints only. Canonical string: `v1\n<ts>\n<requestId>\n<METHOD>\n<path>\n<sha256(rawBody)>`. Separate directional secrets, `±300s` skew, constant-time compare, `Content-Type` + `64 KiB` cap, transactional `requestId` replay guard distinct from logical `eventId`/`dedupeKey`.
9. **Audit & privacy:** `auditLogs` supports `user | admin | system` actors. Mock-mode webhooks use opaque `recipientRef` (no emails/display names). Never log headers, bodies, signatures, or secrets.
10. **Tunnel isolation:** `ngrok` exposes ONLY the restricted proxy route for exact `POST /webhook/lendloop-request-event` (`lendloop-spike-echo` removed post-spike) — never the n8n editor, REST API, MCP endpoint, or Docker socket.
11. **Zero secrets in repo/exports & no paid resources without explicit approval.**

## 4. Repository Structure
```text
src/app/               # /, /tools, /my-listings, /my-requests, /incoming, /admin, /sign-in, /sign-up
src/components/        # ui/, layout/, catalog/, tools/, loans/, admin/
src/lib/               # date formatting, validation, formatting helpers
src/proxy.ts           # Clerk Next.js 16 middleware
convex/                # schema.ts, auth.config.ts, clock.ts, users.ts, tools.ts, loans.ts,
                       # admin.ts, outbox.ts, reminders.ts, automation.ts, http.ts, crons.ts, seed.ts, lib/
docker/                # Caddyfile (webhook-only proxy) + runner config if needed
n8n/workflows/         # Sanitized exported JSONs (Workflow A, B, C)
docs/                  # Requirements, traceability, architecture, ADRs, security, spike, design, testing, readiness
tests/                 # Vitest (convex-test + HMAC vectors) + Playwright E2E
```

## 5. Verification Commands
- `pnpm lint` | `pnpm typecheck` | `pnpm test` | `pnpm test:e2e` | `pnpm build`
- `docker compose up -d` | `npx convex dev`
- Always inspect real output before marking a step done.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
