# LendLoop — Requirements Traceability Matrix

Status legend: `Planned` | `Spike Verified` | `Implemented` | `Unit-Tested` | `Verified (E2E)` | `Verified (Live)` | `In Progress`

> Updated `2026-12-22`. Official source of truth: Fluence International, Inc. take-home assignment ([Remotive #2091165](https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165)). Honestly separates `Unit-Tested`, `Verified (E2E)`, and `Verified (Live)` from the single remaining manual step (`CLERK_SECRET_KEY` in Vercel Hobby UI).

## 1. Employer Mandatory Requirements

| ID | Requirement | Acceptance Criteria | Location | Tests / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| EMP-PUB-01 | Brand name `LendLoop` & tagline | Displayed prominently on `/` | `src/app/page.tsx` | `tests/e2e/public-landing.spec.ts` (4 viewports, 0 console errors) | Verified (E2E) |
| EMP-PUB-02 | Live read-only available tools catalog | Fetched from Convex `tools.listPublicAvailable`; no auth; refreshes at day boundary & on loan return | `convex/tools.ts`, `convex/clock.ts`, `src/components/catalog/` | `convex-test` + `tests/e2e/public-landing.spec.ts` | Verified (E2E) |
| EMP-PUB-03 | Public catalog exposes ONLY `name` and `category` | Explicit Convex `returns` validator + projection returning `{ name, category }`; zero `_id`, owner, email, description, condition, trusted flag | `convex/tools.ts` | `convex-test` exact keys + E2E non-leak check | Verified (E2E) |
| EMP-PUB-04 | "Sign in to lend or borrow" wired to Clerk | Opens Clerk sign-in (`/sign-in`) and lands on `/tools` after Convex auth readiness | `src/components/layout/`, `src/app/sign-in/` | Real Clerk-authenticated Playwright E2E (3 synthetic users, session persisted across reload) | Verified (E2E) |
| EMP-AUTH-01 | Browse all tools w/ availability status & category filter | Distinguishes `available`, `currently_lent` (incl. overdue), future booked windows; filterable by category; hides archived; suppresses overdue flag for non-participants | `convex/tools.ts`, `src/app/(app)/tools/` | `convex-test` + real Clerk browser E2E (`Power tools` filter, overdue suppression visually verified) | Verified (E2E) |
| EMP-AUTH-02 | Create listing (`name`, `category`, `condition`, `short description`) | Strict validation; `ownerId` from verified `tokenIdentifier` user record | `convex/tools.ts` (`create`) | `convex-test` + real Clerk browser E2E (`QA Cordless Jigsaw` created) | Verified (E2E) |
| EMP-AUTH-03 | Edit & delete own listings only | Non-owner `FORBIDDEN`; owner delete blocked if ANY approved unreturned loan exists (active, overdue, future); soft-delete if history exists | `convex/tools.ts` (`update`, `remove`) | `convex-test` ownership + delete-block + real Clerk browser E2E (description edit persisted) | Verified (E2E) |
| EMP-AUTH-04 | Request to borrow for a date range | Valid real calendar dates, `startDate >= today`, inclusive max 30 days, 180-day horizon, `!selfBorrow`, tool not archived | `convex/loans.ts` (`request`) | `convex-test` + `tests/dates.test.ts` + real Clerk browser E2E (`2027-01-12`–`2027-01-14`) | Verified (E2E) |
| EMP-AUTH-05 | Approve or decline incoming requests (lender only) | Non-lender `FORBIDDEN`; stale pending rejected; archived tool rejected; unreturned overdue blocks new approvals; non-truncated overlap check under OCC | `convex/loans.ts` (`approve`, `decline`) | `convex-test` concurrency/overdue/overlap/stale + real Clerk browser E2E (`QA Cordless Jigsaw` approved) | Verified (E2E) |
| EMP-AUTH-06 | Mark loan as returned | Lender or Admin only; rejects returning future reservation before `startDate`; updates availability & clears overdue immediately | `convex/loans.ts` (`markReturned`) | `convex-test` borrower/future/overdue/force-return + E2E verified disabled `Starts Jan 12` & `/admin` `Force return` | Unit-Tested + E2E UI |
| EMP-AUTH-07 | "My listings", "My requests", "Incoming requests" views | Dedicated routes backed by indexed scoped Convex queries | `src/app/(app)/my-listings/`, `my-requests/`, `incoming/` | Real Clerk browser E2E across Lender & Borrower (incl. empty state, `0` console errors) | Verified (E2E) |
| EMP-RBAC-01 | Admin: view all loans | Direct non-admin Convex call rejected (`FORBIDDEN`) | `convex/admin.ts` (`listAllLoans`) | `convex-test` direct authz + real Clerk browser E2E (Lender denied, Admin saw 5 loans) | Verified (E2E) |
| EMP-RBAC-02 | Admin: remove any listing | Non-admin `FORBIDDEN`; preserves all approved loans, cancels pending, flags unreturned obligations, writes `auditLogs` | `convex/admin.ts` (`removeListing`) | `convex-test` cascade + audit + Admin **Listings (10)** tab visually verified | Unit-Tested + E2E UI |
| EMP-RBAC-03 | Admin: mark lender as Trusted Lender | Non-admin `FORBIDDEN`; authenticated-only badge; writes `auditLogs` | `convex/admin.ts` (`setTrustedLender`) | `convex-test` direct authz + public non-leak + Admin **Lenders (6)** tab visually verified | Unit-Tested + E2E UI |
| EMP-RBAC-04 | Safe role provisioning (no client escalation) | Defaults to `user`; `upsertCurrent` never accepts or restores role; internal-only `internal.users.setRole` | `convex/users.ts` | `convex-test` escalation/revoked-admin + real Clerk Admin bootstrapped as `"user"` & promoted via CLI | Verified (Live) |
| EMP-N8N-01 | Workflow A: Request notification webhook | Outbox -> signed POST -> n8n verifies canonical HMAC + raw body -> atomic Convex `notification-record` (cross-checks `recipientRef`) -> sync `200` ack; minimal fields | `convex/outbox.ts`, `n8n/workflows/request-notification.json`, n8n Cloud `58KMid2TxDE8bVAP` | Real browser `loan.requested` & `loan.approved` delivered (`~2.5–2.7s`), dup `200 duplicate:true`, `401`/`400`/`500` JSON | Verified (Live) |
| EMP-N8N-02 | Workflow B: Daily overdue reminders | Daily Schedule (`09:00 UTC`) -> paginated signed POST `/api/n8n/overdue-loans` -> atomic `reminder-claim` -> mock notify -> signed `reminder-result` | `convex/http.ts`, `convex/reminders.ts`, `n8n/workflows/overdue-reminders.json`, n8n Cloud `46hXDhaZhdljHucV` | Manual runs (`exec 1` sent, `exec 8` deduped to 1 row) **+ autonomous `2026-12-22 09:00 UTC` cron run** | Verified (Live) |
| EMP-N8N-03 | Bidirectional HMAC & secret hygiene | Versioned canonical string, separate directional secrets, constant-time compare, replay nonce check, no secrets in code/exports | `convex/lib/hmac.ts`, `.gitignore`, `.env.example` | `tests/hmac.test.ts` + `8/8` Convex matrix + live n8n Cloud `401`/`400`/`500` + secret scan | Verified (Live) |
| EMP-N8N-04 | Retries & error workflow | `retryOnFail: false` on signed nodes (outer outbox/cron retries with fresh nonces) + Workflow C `Error Trigger` + bounded outbox backoff & dead-letter visibility | `n8n/workflows/error-handler.json`, `convex/outbox.ts`, n8n Cloud `m81nIkvRgkqqDPiA` | Live forced error `exec 12` -> Workflow C `exec 13` (sanitized) + live vs export audit | Verified (Live) |
| EMP-DEL-01 | Repo, n8n exports, `README.md`, Docker Compose, prod note | Reproducible local setup + sanitized exports + honest `docs/PRODUCTION_READINESS.md` + `CONTRIBUTING.md` + reviewer walkthrough | `README.md`, `CONTRIBUTING.md`, `docker-compose.yml`, `n8n/workflows/`, `docs/PRODUCTION_READINESS.md` | Fresh clean clone (`install`/`typecheck`/`lint`/`test`/`build` PASS) + Docker `2.50.17` node compat + CI green | Verified |

## 2. Employer Bonus Requirements

| ID | Requirement | Acceptance Criteria | Location | Tests / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BON-01 | Recent automation activity on each loan | Safe summaries scoped to borrower, lender, or admin | `convex/automation.ts`, `src/components/loans/` | `convex-test` authz scoping + real Clerk E2E saw live `"Request notification sent"` on `/my-requests` & `/incoming` | Verified (Live + E2E) |

## 3. Engineering Enhancements (Self-Imposed, Proportionate)

| ID | Enhancement | Rationale | Location | Tests / Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ENH-01 | Borrower `cancel` on own `pending` request | Practical marketplace UX | `convex/loans.ts` (`cancel`) | `convex-test` authz + state transition | Unit-Tested |
| ENH-02 | Stale `pending` expiry (`endDate < today`) | Prevents approving past dates; preserves audit history | `convex/crons.ts`, `convex/loans.ts` | `convex-test` stale approval reject + cron sweep | Unit-Tested |
| ENH-03 | Persistent outbox with `claimToken` & `leaseExpiresAt` | Prevents double-send & stale-worker overwrites | `convex/outbox.ts`, `convex/crons.ts` | `convex-test` concurrent claim + expired lease + stale fence + live `delivered` | Verified (Live) |
| ENH-04 | Transactional `requestId` replay ledger (distinct from `eventId`) | Blocks replay attacks without breaking legitimate retries | `convex/http.ts`, `convex/lib/hmac.ts` | Replay + retry-with-new-requestId tests + live `replayNonces` | Verified (Live) |
| ENH-05 | Reactive `appClock` midnight rollover (15m tick) | Updates availability & overdue status incl. fractional UTC offsets | `convex/clock.ts`, `convex/crons.ts` | `tests/dates.test.ts` DST/offset/midnight | Unit-Tested |
| ENH-06 | Human + system `auditLogs` | Accountability for admin/system mutations | `convex/admin.ts`, `convex/users.ts`, `convex/crons.ts` | `convex-test` audit assertions + Admin **Audit log** tab verified | Verified (E2E) |
| ENH-07 | Restricted reverse proxy for local `ngrok` webhooks | Optional self-hosted alternative; never exposes n8n editor/API/Docker socket | `docker/Caddyfile`, `docker-compose.yml` | Verified non-webhook paths return `403`; spike path removed; `2.50.17` node versions matched | Spike Verified |
| ENH-08 | GitHub Actions CI + Playwright + 4-viewport visual QA | Prevents regressions & ensures polished UX | `.github/workflows/ci.yml`, `tests/e2e/` | CI green; public + auth browser E2E screenshots inspected; mobile `TabsList` wrap fix applied | Verified |
| ENH-09 | Dedicated Vercel + Convex dev deployment | Live demo (automation status stated honestly) | Convex `impressive-falcon-218` live; Vercel `prj_aATRFcYo2wJ3oUxyGm0oys1U5ppm` created | Convex + n8n Cloud live; Vercel Hobby linked, **awaiting user `CLERK_SECRET_KEY`** | In Progress |

## 4. Explicit Non-Goals
- Payments, deposits, insurance
- Real-time chat/messaging
- Geolocation, maps, physical street addresses
- In-app AI / LLM features
- Native mobile apps
- Real email/SMS sending by default (mock durable log used; swap path documented)
- Microservices, Kafka/SQS, Redis, Kubernetes
