# LendLoop

> *Borrow what you need. Lend what you don't.*

LendLoop is a neighborhood tool-lending board built with **Next.js 16 (App Router)**, **React 19**, **strict TypeScript**, **Clerk**, **Convex**, **Tailwind CSS v4**, and **n8n Cloud** (with an optional self-hosted **Docker Compose** stack). Built for the Fluence International, Inc. full-stack developer take-home assignment.

---

## Features Implemented
- **Public landing (`/`)** — editorial landing page with live read-only available tools catalog pulled from Convex, exposing **strictly `{ name, category }`** (zero IDs, owners, descriptions, or badges).
- **Authenticated workspace** (gated on **both** `useConvexAuth()` and idempotent `users.upsertCurrent` profile bootstrap):
  - **Browse (`/tools`)** — live availability (`Available today`, `Currently lent`, `Booked` windows), category filter pills with counts, search, Trusted Lender badge, and accessible borrow date-range dialog (inclusive days, max 30 days, max 180-day future booking horizon).
  - **My listings (`/my-listings`)** — create, edit, and delete owned tools (deletion blocked while any active, overdue, or future approved loan exists; history-bearing listings soft-delete).
  - **My requests (`/my-requests`)** — borrower status view, cancel pending requests, overdue alerts, overdue-custody warnings on future approved bookings, and recent automation activity timelines.
  - **Incoming requests (`/incoming`)** — approve/decline with transactional non-truncated overlap & overdue-block checks, stale-pending expiry indicator, mark returned (lender/admin only; blocked before `startDate`), and automation activity timelines.
  - **Admin console (`/admin`)** — backend-enforced RBAC for viewing all loans, force-returning active/overdue loans, removing any listing (preserves approved loans, cancels pending, flags obligations), toggling Trusted Lender badges, retrying dead-letter webhook deliveries, inspecting failed reminders, and reviewing human/system audit logs.
- **Automation (`n8n/workflows/`)**:
  - **Workflow A (`request-notification.json`)** — verifies canonical HMAC-SHA256 `v1` over exact raw body bytes, records mock notification atomically via signed Convex `POST /api/n8n/notification-record`, and returns sync `200 { status: "completed" }`.
  - **Workflow B (`overdue-reminders.json`)** — daily schedule fetching overdue loans via signed `POST /api/n8n/overdue-loans`, atomically claiming via `POST /api/n8n/reminder-claim`, and writing fenced results via `POST /api/n8n/reminder-result`.
  - **Workflow C (`error-handler.json`)** — captures workflow failures with sanitized diagnostic fields (no stacks, bodies, headers, or secrets).

---

## Local Setup

### 1. Prerequisites
- Node.js `v22+`, `pnpm 11+`, Docker Desktop (`docker compose`), and optional `ngrok` for dev webhook tunneling.

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` (Next.js) and `.env` (Docker Compose) — **never commit real secrets**:
- `.env.local`: `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- `.env`: `N8N_ENCRYPTION_KEY`, `N8N_RUNNERS_AUTH_TOKEN`, `N8N_PUBLIC_WEBHOOK_ORIGIN` (no trailing slash), `GENERIC_TIMEZONE`
- Convex deployment env vars (`npx convex env set`): `CLERK_JWT_ISSUER_DOMAIN`, `APP_TIMEZONE`, `N8N_WEBHOOK_URL`, `CONVEX_TO_N8N_WEBHOOK_SECRET`, `N8N_TO_CONVEX_WEBHOOK_SECRET` (two **distinct** 32-byte random hex secrets).

### 4. Start Convex & Seed Synthetic Data
```bash
npx convex dev --once --typecheck=enable
npx convex run seed:seedSyntheticData
```

Promote a signed-in user to admin (CLI/Dashboard only — never writable from clients):
```bash
npx convex run users:setRole '{"clerkUserId":"<user_...>","role":"admin"}'
```

### 5. Configure n8n Automation (n8n Cloud or Docker Compose)
**Option A — n8n Cloud (dev/demo, no `ngrok` required):**
Workflows C, A, and B are deployed on `https://lendloop-dev.app.n8n.cloud/` (see [n8n/workflows/README.md](n8n/workflows/README.md) for workflow IDs, the two encrypted `Crypto` v2 credentials to create in the UI, and publish steps). Point Convex directly at the HTTPS webhook URL:
```powershell
npx convex env set N8N_WEBHOOK_URL https://lendloop-dev.app.n8n.cloud/webhook/lendloop-request-event
```

**Option B — Self-hosted Docker Compose (local/offline reproducibility):**
```bash
docker compose up -d
```
- n8n Editor (loopback ONLY): `http://127.0.0.1:5678`
- Restricted webhook proxy (for `ngrok http 8080` ONLY): `http://127.0.0.1:8080` — blocks `/`, `/rest/*`, `/api/v1/*`, `/mcp-server/*`, and non-`POST` requests with `403`.
- Follow [n8n/workflows/README.md](n8n/workflows/README.md) to create the two encrypted `Crypto` v2 credentials and import Workflows C → A → B.

### 6. Run the App
```bash
pnpm dev
```

---

## Verification Commands
```bash
pnpm typecheck   # Strict tsc on Next.js + Convex
pnpm lint        # ESLint (Next.js 16 flat config)
pnpm test        # Vitest: canonical HMAC v1, dates/DST/offsets, convex-test invariants
pnpm build       # Production Next.js 16 build
pnpm test:e2e    # Playwright E2E (requires CLERK_SECRET_KEY in .env.local)
```

---

## Security & Architecture Highlights
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SECURITY.md](docs/SECURITY.md), [docs/adr/](docs/adr/), and [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md).
- **Idempotent DB writes vs. external delivery:** Convex mutations guarantee strictly idempotent `notificationLogs`, `reminderRecords`, and `automationEvents` records. External third-party channels (if later plugged in for email/SMS) remain **at-least-once** across mid-flight crashes.
- **Public data minimization:** `tools.listPublicAvailable` uses an explicit Convex return validator emitting strictly `{ name, category }`. Mock-mode webhooks send opaque `recipientRef` only (no emails or display names).
- **n8n runtime hardening:** `n8nio/n8n:2.50.17` + external `n8nio/runners:2.50.17` with `N8N_BLOCK_ENV_ACCESS_IN_NODE=true` and encrypted native `Crypto v2` credentials (`hmacSecret`).

---

## What Changes for Production
See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for the concise production checklist (dedicated self-hosted or managed production n8n instance with PostgreSQL, Clerk production instance & MFA, real email/SMS adapter + opt-in preferences, external log/error alerting on `dead_letter`, CSP headers, backups, and secret rotation).

## Contributing & Security
- See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, invariants, PR checklist, and Conventional Commit guidelines.
- See [SECURITY.md](SECURITY.md) for vulnerability reporting and security scope.
