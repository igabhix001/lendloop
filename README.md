<p align="center">
  <img src="logo.svg" alt="LendLoop" width="220" />
</p>

<p align="center">
  <strong>Borrow what you need. Lend what you don't.</strong>
</p>

LendLoop is a neighborhood tool-lending board built for the Fluence International, Inc. full-stack developer take-home assignment ([Remotive #2091165](https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165)).

- **Repository:** https://github.com/igabhix001/lendloop
- **Live Demo (Vercel Hobby):** https://lendloop-opal.vercel.app (publicly accessible, backed by Convex dev + live n8n Cloud)
- **Stack:** Next.js 16 (App Router, `src/proxy.ts`), React 19, strict TypeScript, Clerk, Convex, Tailwind CSS v4, **n8n Cloud** (plus optional self-hosted Docker Compose + Caddy webhook proxy), Vitest/`convex-test`, Playwright, GitHub Actions.

---

## Screenshots

| Public landing (exact `{ name, category }` catalog) | Branded sign-in (Clerk email-only) |
| :---: | :---: |
| ![LendLoop landing page](docs/screenshots/landing-desktop.png) | ![Sign in](docs/screenshots/sign-in.png) |

| Authenticated browse (real WebP tool photography + `/` shortcut) | Lender — My listings (inventory, edit/delete guards) |
| :---: | :---: |
| ![Browse tools](docs/screenshots/browse-tools.png) | ![Lender my listings](docs/screenshots/lender-listings.png) |

| Lender — Incoming requests (`Starts Jan 12` guard + live n8n) | Borrower — My requests (approved + live n8n timeline) |
| :---: | :---: |
| ![Lender incoming requests](docs/screenshots/lender-incoming.png) | ![Borrower requests](docs/screenshots/borrower-requests.png) |

| Admin console (desktop RBAC, overdue alerts, audit) | Mobile admin (`390px` wrapped tabs + card stack) |
| :---: | :---: |
| ![Admin console](docs/screenshots/admin-console.png) | ![Mobile admin](docs/screenshots/mobile-admin.png) |

---

## Core Features

- **Public landing (`/`)** — editorial landing page with live read-only available tools fetched from Convex, emitting **strictly `{ name, category }`** (no IDs, owners, descriptions, conditions, or Trusted Lender badges).
- **Authenticated workspace** (gated on **both** `useConvexAuth()` and idempotent `users.upsertCurrent` bootstrap):
  - **Browse (`/tools`)** — live availability (`Available today`, `Currently lent`, booked future windows), category filter pills with counts, search, Trusted Lender badge, and accessible borrow date-range dialog (inclusive ISO dates, max 30 days, max 180-day future booking horizon). Overdue custody dates are suppressed for non-participants.
  - **My listings (`/my-listings`)** — create, edit, and delete owned tools. Deletion is blocked while any active, overdue, or future approved loan exists; history-bearing tools soft-delete.
  - **My requests (`/my-requests`)** — borrower status view, cancel pending requests, overdue alerts, and live automation activity timelines (`"Request notification sent"`, `"Reminder sent"`).
  - **Incoming requests (`/incoming`)** — approve/decline with transactional non-truncated overlap & overdue-block checks, stale-pending protection, mark returned (lender/admin only; blocked before `startDate`), and automation activity timelines.
  - **Admin console (`/admin`)** — backend-enforced RBAC for viewing all loans, force-returning active/overdue loans, removing any listing (preserves approved loans, cancels pending, flags obligations), toggling Trusted Lender badges, retrying dead-letter webhook deliveries, inspecting failed reminders, and reviewing human/system audit logs.
- **Automation (`n8n/workflows/`)**:
  - **Workflow A (`request-notification.json`)** — verifies canonical HMAC-SHA256 `v1` over exact raw body bytes, records mock notifications atomically via signed Convex `POST /api/n8n/notification-record` (cross-checking `loanId`, `eventType`, and `recipientRef`), and returns synchronous `200 { status: "completed" }`.
  - **Workflow B (`overdue-reminders.json`)** — runs daily at `09:00 UTC`, fetches overdue loans via signed `POST /api/n8n/overdue-loans`, atomically claims each reminder via `POST /api/n8n/reminder-claim`, and writes fenced results via `POST /api/n8n/reminder-result`.
  - **Workflow C (`error-handler.json`)** — captures unhandled workflow failures with sanitized diagnostic context (drops stacks, bodies, headers, signatures, and secrets).

---

## Architecture

```mermaid
flowchart LR
    Visitor["Anonymous Visitor"] --> Web["Next.js 16 + React 19<br/>(src/proxy.ts)"]
    User["Signed-in Neighbor / Admin"] --> Web
    Web <--> Clerk["Clerk Auth<br/>(JWT issuer)"]
    Web <-->|"WS/HTTPS + Clerk JWT"| Convex["Convex Backend<br/>(Auth, OCC, Outbox, Crons, HTTP)"]
    Clerk -.->|"JWKS"| Convex
    Convex -->|"Signed POST (HMAC v1, Secret A)"| N8N["n8n Cloud<br/>(or Docker + Caddy :8080)"]
    N8N -->|"Signed POST (HMAC v1, Secret B)"| Convex
```

Detailed design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/SECURITY.md](docs/SECURITY.md) · [docs/adr/](docs/adr/) · [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) · [docs/DESIGN_RESEARCH.md](docs/DESIGN_RESEARCH.md) · [docs/ASSET_CREDITS.md](docs/ASSET_CREDITS.md).

---

## Quick Start (Local)

### 1. Install Dependencies
Prerequisites: Node.js `v22+`, `pnpm 11+`, Git, and optionally Docker Desktop (`docker compose`) if running self-hosted n8n.

```bash
pnpm install --frozen-lockfile
```

### 2. Environment Variables
Copy [`.env.example`](.env.example) to `.env.local` (Next.js) and, if running local Docker Compose, `.env`. **Never commit real secrets.**

| Location | Variable | Purpose |
| :--- | :--- | :--- |
| `.env.local` / Vercel | `NEXT_PUBLIC_CONVEX_URL` | Convex deployment URL (`https://<slug>.convex.cloud`) |
| `.env.local` / Vercel | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `.env.local` / Vercel | `CLERK_SECRET_KEY` | Clerk server secret (never committed or exposed client-side) |
| Convex env | `CLERK_JWT_ISSUER_DOMAIN` | Clerk JWT issuer URL |
| Convex env | `APP_TIMEZONE` | Canonical IANA timezone (default `UTC`) |
| Convex env | `N8N_WEBHOOK_URL` | Workflow A `POST /webhook/lendloop-request-event` URL |
| Convex env | `CONVEX_TO_N8N_WEBHOOK_SECRET` | Random ≥32-char secret (Convex → n8n) |
| Convex env | `N8N_TO_CONVEX_WEBHOOK_SECRET` | Separate random ≥32-char secret (n8n → Convex) |
| `.env` (Docker Compose only) | `N8N_ENCRYPTION_KEY`, `N8N_RUNNERS_AUTH_TOKEN`, `GENERIC_TIMEZONE` | Local self-hosted n8n runtime |

### 3. Configure Clerk JWT, Convex Env Vars, Schema & Seed Data
In your Clerk Dashboard, create a **JWT template named `convex`** (matching `applicationID: "convex"` in [convex/auth.config.ts](convex/auth.config.ts)). Then set the required Convex environment variables (use two distinct random ≥32-char secrets, e.g., `openssl rand -hex 32`):

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://<your-clerk-frontend-api>.clerk.accounts.dev"
npx convex env set APP_TIMEZONE "UTC"
npx convex env set N8N_WEBHOOK_URL "https://<your-proxy-or-n8n-host>/webhook/lendloop-request-event"
npx convex env set CONVEX_TO_N8N_WEBHOOK_SECRET "<generate-32-byte-hex>"
npx convex env set N8N_TO_CONVEX_WEBHOOK_SECRET "<generate-32-byte-hex>"

npx convex dev --once --typecheck=enable
npx convex run seed:seedSyntheticData
```

Promote a signed-in user to admin (CLI/Dashboard only — never writable from clients):
```bash
npx convex run users:setRole '{"clerkUserId":"<user_...>","role":"admin"}'
```

### 4. Configure n8n Automation
- **n8n Cloud (live dev instance):** Workflows C (`m81nIkvRgkqqDPiA`), A (`58KMid2TxDE8bVAP`), and B (`46hXDhaZhdljHucV`) are published and live-verified on `https://lendloop-dev.app.n8n.cloud/`.
- **Self-hosted Docker Compose fallback:** Run `docker compose up -d` (editor on `127.0.0.1:5678` only; Caddy webhook proxy on `127.0.0.1:8080` exposing **only** `POST /webhook/lendloop-request-event`). Import `n8n/workflows/*.json` in order **C → A → B**, create the two encrypted `Crypto` v2 credentials, and follow [n8n/workflows/README.md](n8n/workflows/README.md).

### 5. Run the App
```bash
pnpm dev
```

---

## Verification Commands

```bash
pnpm typecheck   # Strict tsc on Next.js + Convex
pnpm lint        # ESLint (Next.js 16 flat config)
pnpm test        # Vitest: HMAC v1, dates/DST/offsets, convex-test invariants (17 tests)
pnpm build       # Production Next.js 16 build
pnpm test:e2e    # Playwright E2E (public landing + /sign-in across 4 viewports)
```

See [docs/TESTING.md](docs/TESTING.md) for verified results and [docs/REQUIREMENTS_TRACEABILITY.md](docs/REQUIREMENTS_TRACEABILITY.md) for the complete requirement matrix.

---

## 3–5 Minute Reviewer Walkthrough

Reviewers can exercise the full app safely with their own Clerk/Convex dev account or the seeded demo data (`seedSyntheticData` creates 3 synthetic users, 9 tools, and 3 loans: 1 overdue, 1 active, 1 future reservation — no personal accounts or shared admin passwords needed):

1. **Public catalog (30s):** Open `/` signed out. Confirm **LendLoop** wordmark, tagline, Sign-In button, and live available tools exposing only `{ name, category }` (lent/overdue items such as *Orbital Sander* and *Electric Pressure Washer* are excluded).
2. **Auth & browse (45s):** Click **Sign in**, complete Clerk auth, and land on `/tools`. Filter by category, search, and notice `Available today`, `Trusted Lender`, booked future windows, and non-participant overdue date suppression on *Orbital Sander (5 in)*.
3. **Lender & borrower lifecycle (90s):** Create a listing via **+ List tool**, verify on `/my-listings`, edit its description, and attempt deleting a tool with an approved loan (blocked). With a second account, submit a borrow request on `/tools` and watch `/my-requests` update with **`Request notification sent`**. Approve from `/incoming` and verify future reservations cannot be returned before `startDate`.
4. **Admin console & RBAC (45s):** Visit `/admin` as a normal user (denied both in UI and Convex). Promote via `npx convex run users:setRole ...`, reload `/admin`, and inspect **All loans**, **Listings**, **Lenders** (Trusted Lender toggle), **Automation**, and **Audit log**.
5. **Automation & security (45s):** Inspect [n8n/workflows/](n8n/workflows/) (zero literal secrets, encrypted Crypto v2 credential refs, `retryOnFail: false` to prevent static-nonce replay clashes, Workflow C `Error Trigger`), [convex/lib/hmac.ts](convex/lib/hmac.ts), and [convex/outbox.ts](convex/outbox.ts).

---

## Security & Data-Minimization Highlights

- **Convex is the authorization source of truth:** Every non-public query/mutation calls `requireUser(ctx)` or `requireAdmin(ctx)`; `users.upsertCurrent` takes zero role args and never writes or restores `role`.
- **Canonical HMAC-SHA256 `v1`:** Authenticates `v1\n<ts>\n<requestId>\nPOST\n<path>\n<sha256(rawBody)>` with separate directional secrets, `±300s` skew window, `64 KiB` streaming cap, constant-time compare, transactional `requestId` replay ledger, and `recipientRef` cross-checks.
- **Idempotency vs. external delivery:** Convex mutations guarantee strictly idempotent DB records (`notificationLogs`, `reminderRecords`, `automationEvents`). External third-party channels (if plugged in later for email/SMS) remain **at-least-once** across mid-flight crashes.
- **n8n hardening:** `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`, encrypted native `Crypto v2` credentials, `saveDataSuccessExecution: "none"` on A & B, and `followRedirects: false` on all HTTP calls.

---

## Production Considerations & Known Limitations

- See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for what changes in production (dedicated self-hosted/managed n8n with PostgreSQL, Clerk production domain & MFA, real email/SMS adapter + opt-in consent, >100 overdue cursor pagination loop, CSP headers, backups, and secret rotation).
- **Known dev limitations:**
  - The `lendloop-dev.app.n8n.cloud` instance runs on a **14-day trial**; sanitized exports and `docker-compose.yml` are committed for long-term reproducibility.
  - Default Clerk JWT templates may omit `name`, displaying `"Neighbor"` until a display name claim is configured.

---

## Contributing, Security & License

- [CONTRIBUTING.md](CONTRIBUTING.md) — setup, invariants, PR checklist, Conventional Commits.
- [SECURITY.md](SECURITY.md) — vulnerability reporting policy and security scope.
- [LICENSE](LICENSE) — MIT License.
