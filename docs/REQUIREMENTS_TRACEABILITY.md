# LendLoop — Requirements Traceability Matrix

Status legend: `Planned` | `Spike Verified` | `Implemented` | `Unit-Tested` | `Verified (E2E)` | `Live Integration Pending`

> Updated `2026-12-22`. Distinguishes code implementation and `convex-test` coverage from live Clerk-authenticated E2E and live n8n Cloud round-trip tests (pending manual Crypto credentials in `lendloop-dev.app.n8n.cloud`).

## 1. Employer Mandatory Requirements

| ID | Requirement | Acceptance Criteria | Location | Tests | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| EMP-PUB-01 | Brand name `LendLoop` & tagline | Displayed prominently on `/` | `src/app/page.tsx` | `tests/e2e/public-landing.spec.ts` | Verified (E2E) |
| EMP-PUB-02 | Live read-only available tools catalog | Fetched from Convex `tools.listPublicAvailable`; no auth; refreshes at day boundary & on loan return | `convex/tools.ts`, `convex/clock.ts`, `src/components/catalog/` | `convex-test` + `tests/e2e/public-landing.spec.ts` | Verified (E2E) |
| EMP-PUB-03 | Public catalog exposes ONLY `name` and `category` | Explicit Convex `returns` validator + projection returning `{ name, category }`; zero `_id`, owner, email, description, condition, trusted flag | `convex/tools.ts` | `convex-test` exact keys + E2E non-leak check | Verified (E2E) |
| EMP-PUB-04 | "Sign in to lend or borrow" wired to Clerk | Opens Clerk sign-in (`/sign-in`) and lands on `/tools` after Convex auth readiness | `src/components/layout/`, `src/app/sign-in/` | `/sign-in` rendered visually; real JWT login pending | Implemented |
| EMP-AUTH-01 | Browse all tools w/ availability status & category filter | Distinguishes `available`, `currently_lent` (incl. overdue), future booked windows; filterable by category; hides archived | `convex/tools.ts`, `src/app/(app)/tools/` | `convex-test` availability matrix | Unit-Tested |
| EMP-AUTH-02 | Create listing (`name`, `category`, `condition`, `short description`) | Strict validation; `ownerId` from verified `tokenIdentifier` user record | `convex/tools.ts` (`create`) | `convex-test` validation & anon reject | Unit-Tested |
| EMP-AUTH-03 | Edit & delete own listings only | Non-owner `FORBIDDEN`; owner delete blocked if ANY approved unreturned loan exists (active, overdue, future); soft-delete if history exists | `convex/tools.ts` (`update`, `remove`) | `convex-test` ownership + active/overdue/future delete block | Unit-Tested |
| EMP-AUTH-04 | Request to borrow for a date range | Valid real calendar dates, `startDate >= today`, inclusive max 30 days, 180-day horizon, `!selfBorrow`, tool not archived | `convex/loans.ts` (`request`) | `convex-test` + `tests/dates.test.ts` | Unit-Tested |
| EMP-AUTH-05 | Approve or decline incoming requests (lender only) | Non-lender `FORBIDDEN`; stale pending rejected; archived tool rejected; unreturned overdue blocks new approvals; non-truncated overlap check under OCC | `convex/loans.ts` (`approve`, `decline`) | `convex-test` concurrency + overdue-block + inclusive overlap + stale | Unit-Tested |
| EMP-AUTH-06 | Mark loan as returned | Lender or Admin only; rejects returning future reservation before `startDate`; updates availability & clears overdue immediately | `convex/loans.ts` (`markReturned`) | `convex-test` borrower reject + future reject + overdue return + admin force-return | Unit-Tested |
| EMP-AUTH-07 | "My listings", "My requests", "Incoming requests" views | Dedicated routes backed by indexed scoped Convex queries | `src/app/(app)/my-listings/`, `my-requests/`, `incoming/` | `convex-test` scoping (auth E2E pending) | Implemented |
| EMP-RBAC-01 | Admin: view all loans | Direct non-admin Convex call rejected (`FORBIDDEN`) | `convex/admin.ts` (`listAllLoans`) | `convex-test` direct authz | Unit-Tested |
| EMP-RBAC-02 | Admin: remove any listing | Non-admin `FORBIDDEN`; preserves all approved loans, cancels pending, flags unreturned obligations, writes `auditLogs` | `convex/admin.ts` (`removeListing`) | `convex-test` direct authz + cascade + audit | Unit-Tested |
| EMP-RBAC-03 | Admin: mark lender as Trusted Lender | Non-admin `FORBIDDEN`; authenticated-only badge; writes `auditLogs` | `convex/admin.ts` (`setTrustedLender`) | `convex-test` direct authz + public non-leak | Unit-Tested |
| EMP-RBAC-04 | Safe role provisioning (no client escalation) | Defaults to `user`; `upsertCurrent` never accepts or restores role; internal-only `internal.users.setRole` | `convex/users.ts` | `convex-test` escalation & revoked-admin sync test | Unit-Tested |
| EMP-N8N-01 | Workflow A: Request notification webhook | Outbox -> signed POST -> n8n verifies canonical HMAC + raw body -> atomic Convex `notification-record` -> sync `200` ack; minimal fields | `convex/outbox.ts`, `n8n/workflows/request-notification.json`, n8n Cloud `58KMid2TxDE8bVAP` | Convex side `convex-test` + Cloud draft validated; awaiting Crypto creds | Live Integration Pending |
| EMP-N8N-02 | Workflow B: Daily overdue reminders | Daily Schedule -> signed POST `/api/n8n/overdue-loans` -> atomic `reminder-claim` -> mock notify -> signed `reminder-result` | `convex/http.ts`, `convex/reminders.ts`, `n8n/workflows/overdue-reminders.json`, n8n Cloud `46hXDhaZhdljHucV` | Convex side `convex-test` + Cloud draft validated; awaiting Crypto creds | Live Integration Pending |
| EMP-N8N-03 | Bidirectional HMAC & secret hygiene | Versioned canonical string, separate directional secrets, constant-time compare, replay nonce check, no secrets in code/exports | `convex/lib/hmac.ts`, `.gitignore`, `.env.example` | `tests/hmac.test.ts` + `8/8` live Convex HTTP matrix + secret scan | Spike Verified (Convex side) |
| EMP-N8N-04 | Retries & error workflow | `retryOnFail` + error outputs + Workflow C `Error Trigger` + bounded outbox backoff & dead-letter visibility | `n8n/workflows/error-handler.json`, `convex/outbox.ts`, n8n Cloud `m81nIkvRgkqqDPiA` | Workflow C published on n8n Cloud; forced-error run pending creds | Implemented |
| EMP-DEL-01 | Repo, n8n exports, `README.md`, Docker Compose, prod note | Reproducible local setup + sanitized exports + honest `docs/PRODUCTION_READINESS.md` + `CONTRIBUTING.md` | `README.md`, `CONTRIBUTING.md`, `docker-compose.yml`, `n8n/workflows/`, `docs/PRODUCTION_READINESS.md` | Clean commit history & secret scan | Implemented |

## 2. Employer Bonus Requirements

| ID | Requirement | Acceptance Criteria | Location | Tests | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BON-01 | Recent automation activity on each loan | Safe summaries scoped to borrower, lender, or admin | `convex/automation.ts`, `src/components/loans/` | `convex-test` authz scoping (auth E2E pending) | Unit-Tested |

## 3. Engineering Enhancements (Self-Imposed, Proportionate)

| ID | Enhancement | Rationale | Location | Tests | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ENH-01 | Borrower `cancel` on own `pending` request | Practical marketplace UX | `convex/loans.ts` (`cancel`) | `convex-test` authz + state transition | Unit-Tested |
| ENH-02 | Stale `pending` expiry (`endDate < today`) | Prevents approving past dates; preserves audit history | `convex/crons.ts`, `convex/loans.ts` | `convex-test` stale approval reject + cron sweep | Unit-Tested |
| ENH-03 | Persistent outbox with `claimToken` & `leaseExpiresAt` | Prevents double-send & stale-worker overwrites | `convex/outbox.ts`, `convex/crons.ts` | `convex-test` concurrent claim + expired lease + stale fence | Unit-Tested |
| ENH-04 | Transactional `requestId` replay ledger (distinct from `eventId`) | Blocks replay attacks without breaking legitimate retries | `convex/http.ts`, `convex/lib/hmac.ts` | Replay + retry-with-new-requestId tests | Spike Verified |
| ENH-05 | Reactive `appClock` midnight rollover (15m tick) | Updates availability & overdue status incl. fractional UTC offsets | `convex/clock.ts`, `convex/crons.ts` | `tests/dates.test.ts` DST/offset/midnight | Unit-Tested |
| ENH-06 | Human + system `auditLogs` | Accountability for admin/system mutations | `convex/admin.ts`, `convex/users.ts`, `convex/crons.ts` | `convex-test` audit assertions | Unit-Tested |
| ENH-07 | Restricted reverse proxy for local `ngrok` webhooks | Optional self-hosted alternative; never exposes n8n editor/API/Docker socket | `docker/Caddyfile`, `docker-compose.yml` | Verified non-webhook paths return `403` | Spike Verified |
| ENH-08 | GitHub Actions CI + Playwright + 4-viewport visual QA | Prevents regressions & ensures polished UX | `.github/workflows/ci.yml`, `tests/e2e/` | Landing screenshots captured (auth E2E pending) | In Progress |
| ENH-09 | Dedicated Vercel + Convex dev deployment | Live demo (automation status stated honestly) | Convex `impressive-falcon-218`; Vercel pending | Convex live; Vercel not deployed yet | In Progress |

## 4. Explicit Non-Goals
- Payments, deposits, insurance
- Real-time chat/messaging
- Geolocation, maps, physical street addresses
- In-app AI / LLM features
- Native mobile apps
- Real email/SMS sending by default (mock durable log used; swap path documented)
- Microservices, Kafka/SQS, Redis, Kubernetes
