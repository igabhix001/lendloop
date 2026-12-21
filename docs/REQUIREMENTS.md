# LendLoop — Requirements Specification

> **Source of truth:** Fluence International, Inc. — Full-Stack Developer Take-Home Assignment ([Remotive #2091165](https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165)).
> Fetched and verified: `2026-12-21`. Revised after Principal Engineer Architecture Review (`2026-12-21`).

## 1. Product Summary

**LendLoop** is a neighborhood tool-lending board where neighbors list tools they are willing to lend, request to borrow from one another for date ranges, manage approvals and returns, and receive automated notifications and overdue reminders orchestrated by n8n.

- **Brand name:** `LendLoop`
- **Tagline (brief example):** *"Borrow what you need. Lend what you don't."* (copy may be refined in Phase 2 while staying faithful to the brief).

## 2. Classification Key

Requirements are explicitly separated so employer mandates are never conflated with self-imposed engineering enhancements:

1. **Employer Mandatory** — explicitly required by the Fluence assignment brief.
2. **Employer Bonus** — explicitly marked *(Bonus)* in the brief.
3. **Engineering Enhancement** — proportionate quality/security/UX additions chosen by us.
4. **Explicit Non-Goal** — intentionally excluded from MVP scope.

## 3. Target Tech Stack

| Layer | Technology | Registry Version Verified (`2026-12-21`) |
| :--- | :--- | :--- |
| Framework | Next.js (App Router) + React | `next@16.5.3`, `react@19.3.1` |
| Language | TypeScript (strict) | To be pinned on scaffold in Phase 3 |
| Authentication | Clerk (`@clerk/nextjs`) | `@clerk/nextjs@7.15.3` (Next.js 16 uses `src/proxy.ts`) |
| Backend & DB | Convex | `convex@1.52.0` (`@clerk/react` peer satisfied via `@clerk/nextjs`) |
| Automation | n8n (self-hosted Docker Compose + exported JSON) | `n8nio/n8n:2.50.17` + `n8nio/runners:2.50.17` (manifest verified) |
| Styling & UI | Tailwind CSS v4 + shadcn/ui + Lucide | `tailwindcss@4.3.5`, `lucide-react@1.94.0` |
| Testing | Vitest + `convex-test` + Playwright | `vitest@5.1.2`, `convex-test@0.0.76`, `@playwright/test@1.66.1` |

*(Installed versions and build output will be re-verified after scaffolding in Phase 3.)*

## 4. Employer Mandatory Requirements

### Public Page
- Company name **LendLoop** and short tagline.
- Live read-only list of **available tools** pulled from Convex.
- Public tool records expose **ONLY `name` and `category`** — strictly no DB IDs, owner details, emails, descriptions, conditions, timestamps, or trusted badges.
- **"Sign in to lend or borrow"** button wired to Clerk.

### Authenticated Experience
Only signed-in users can:
- Browse all tools with **availability status**, filterable by category.
- List a tool with: `name`, `category` (`power_tools`, `garden`, `kitchen`, `camping`, `hand_tools`, `automotive`, `events`, `other`), `condition`, `short description`.
- Edit and delete only their own listings.
- Request to borrow a tool for a date range.
- Approve or decline incoming requests on their own tools.
- Mark a loan as returned.
- View **"My listings"**, **"My requests"**, and **"Incoming requests"**.
- Minimal, practical layout.

### Roles & Rules (Backend-Enforced)
- **`admin`**: Remove any listing, view all loans, mark a lender as **"Trusted Lender"** (and retains normal `user` actions on own resources).
- **`user`**: Create/edit/delete only own listings; act only on requests/loans involving own tools or own borrowing.
- Enforced in Convex backend functions, never only in the UI.

### Automation with n8n
- **Workflow A (Request notification):** When a borrow request is created or changes status, Convex calls an n8n Webhook; n8n notifies the relevant user (logged mock notification is explicitly permitted) using **only the fields it needs**.
- **Workflow B (Overdue reminders):** Scheduled daily workflow fetches overdue loans from a protected Convex HTTP endpoint, sends a reminder to each borrower, and writes reminder status back to Convex.
- **Bidirectional security:** Sign webhook payloads (HMAC with shared secret) and verify signatures on the receiving side; secrets strictly in env vars / n8n credentials, never in code or exported JSON.
- **Idempotency:** Write-backs must be idempotent so retries never create duplicate records or reminders.
- **Failure handling:** Retries and an error workflow (or equivalent) so failed runs are visible and never fail silently.

### Deliverables
- GitHub repository with application source code.
- Exported, sanitized n8n workflow JSON files (`n8n/workflows/`).
- `README.md` covering local setup (including `docker-compose.yml` for n8n), environment variables, architecture, and security/data-minimization decisions.
- Short note on what would change to run in production (`docs/PRODUCTION_READINESS.md`).

## 5. Employer Bonus Requirement
- Show recent automation activity on each loan in the app (e.g., `"Reminder sent 2 days ago"`).

## 6. Engineering Enhancements (Self-Imposed, Proportionate)
- Borrower cancellation of their own `pending` request.
- Stale `pending` request expiry (`endDate < todayInTz`) to prevent dead requests from being approved later.
- Durable persistent `webhookOutbox` with claim leases/fencing tokens, bounded retries, dead-letter Admin UI & manual retry.
- Atomic claim-before-process reminder deduplication ledger (`reminderRecords`).
- Versioned canonical HMAC-SHA256 protocol (authenticating version, timestamp, requestId, method, path, raw body SHA-256) with separate directional secrets and replay protection.
- Reactive day-boundary clock doc (`appClock`) so catalog availability and overdue indicators refresh automatically at midnight in `APP_TIMEZONE`.
- Human + system `auditLogs` for sensitive/admin actions.
- Automated Vitest/`convex-test`/Playwright suite, GitHub Actions CI, and 4-viewport visual QA passes.
- Dedicated Vercel + Convex dev deployment (only when n8n reachability is honestly documented).

## 7. Domain Rules & Resolved Ambiguities

| # | Ambiguity / Rule | Resolution | Rationale |
| :--- | :--- | :--- | :--- |
| A1 | Who can mark a loan returned? | **Lender (tool owner) or Admin** only. Cannot return a future approved reservation before `startDate` (`today < startDate` -> `CONFLICT`). | Prevents borrowers from clearing overdue reminders early and prevents closing reservations that have not started. |
| A2 | Self-borrowing | **Forbidden** — rejected in Convex mutation. | Prevents self-approval abuse. |
| A3 | Current availability vs. future vs. overdue vs. archived | **Current availability** = `archivedAt === undefined` AND no `approved` unreturned loan where `startDate <= today` (note: **overdue loans `endDate < today` remain `currently_lent` / unavailable until returned!**). **Upcoming approved reservation** (`startDate > today`) keeps the tool available today, shows its booked window to authenticated users, and blocks overlapping approvals. **Archived** tools are hidden from catalogs and reject new requests/approvals. | Fixes custody realism: an unreturned overdue tool is NOT on the owner's shelf. |
| A4 | Listing deletion | **Owner `remove`:** Blocked (`CONFLICT`) if **any** `approved` unreturned loan exists (active, overdue, or future). If only historical/declined/cancelled/expired/pending loans exist, soft-delete (`archivedAt`, cancel pending requests). If zero loans exist, hard-delete. **Admin `removeListing`:** Always soft-delete, preserve ALL approved loans, cancel pending requests, set `flaggedForAdminReview = true` on all unreturned approved loans, log audit entry. | Preserves custody obligations, overdue reminders, and loan history. |
| A5 | Borrower cancelling `pending` request | Allowed for borrower on own `pending` requests only (`pending -> cancelled`), emits notification event. | Standard practical UX (Engineering Enhancement). |
| A6 | Stale `pending` requests | Any `pending` request with `endDate < todayInTz` cannot be approved (`CONFLICT`). An hourly day-boundary cron transitions it to terminal `expired` with a system `auditLogs` entry. | Prevents approving dates entirely in the past; preserves history. |
| A7 | Dates & timezone | Inclusive ISO calendar dates `YYYY-MM-DD`, validated against real calendar dates (rejecting impossible dates like `2026-02-29`). Max duration = **30 inclusive calendar days** (`diffDays + 1 <= 30`). Single validated `APP_TIMEZONE` (default `"UTC"`) using `Intl.DateTimeFormat.formatToParts`. | Prevents locale-order, DST, and off-by-one bugs. |
| A8 | Admin role provisioning | `users.role` defaults to `"user"`. **Never** accepted from client args, Clerk `unsafeMetadata`, or re-promoted during `upsertCurrent`. Promoted/demoted strictly via `internal.users.setRole` (Convex CLI/dashboard). | Simple, fail-closed, and revoked admins stay revoked. |
| A9 | Data sent to n8n | Mock-notification mode sends **opaque `recipientRef`**, `eventId`, `eventType`, `loanId`, `toolId`, `toolName`, `status`, `startDate`, `endDate`, `recipientRole`. **No emails, no display names, no Clerk IDs/tokens, no descriptions.** | Minimizes PII in n8n logs and satisfies "only the fields it needs". |
| A10 | Overlapping requests & approvals | Multiple overlapping `pending` requests are allowed. `loans.approve` runs a non-truncated `.collect()` over `by_tool_and_status(toolId, "approved")` inside Convex's serializable transaction: **any** overdue unreturned loan blocks **all** new approvals on that tool; otherwise any overlapping inclusive date range blocks approval with `CONFLICT`. | Eliminates pagination/truncation bypass and double-booking under concurrency. |
| A11 | Public catalog shape | Returns **exact `{ name, category }[]`** (no `_id`, no `id`, no owner, no trusted badge). | Strictly satisfies brief's data-minimization clause. |
| A12 | Trusted Lender visibility | Shown only to **authenticated** users (never public catalog). | Preserves public minimization. |

## 8. Explicit Non-Goals
- Payments, deposits, insurance, or billing.
- In-app real-time chat/messaging.
- Maps, geolocation, or physical street addresses.
- AI features, LLMs, or recommendations inside the app.
- Native mobile apps.
- Real third-party email/SMS sending by default (mock durable log permitted; clean adapter swap path documented).
- Microservices, Kafka/SQS, Redis, or Kubernetes.
