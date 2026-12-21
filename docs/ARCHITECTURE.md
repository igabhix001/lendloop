# LendLoop — System Architecture & Low-Level Design

> Revised `2026-12-21` after Principal Engineer Architecture Review. Incorporates corrected custody/availability invariants, fenced-lease outbox with sync completion ack, claim-before-process reminders, versioned canonical HMAC-SHA256 `v1`, `tokenIdentifier` auth, reactive `appClock`, exact `{ name, category }` public projection, and human/system audit logging.

## 1. Architectural Approach

**Modular monolith backed by managed infrastructure:** Next.js 16 App Router (`src/proxy.ts` + UI), Clerk (identity), Convex (reactive DB, serializable OCC mutations, internal actions, scheduled crons, HTTP actions), and self-hosted n8n `2.50.17` with external task runners (`n8nio/runners:2.50.17`) behind a restricted webhook-only reverse proxy (`caddy:2.9-alpine`). No microservices, Kubernetes, Redis, or external message brokers.

---

## 2. System Context & Trust Boundaries

```mermaid
flowchart LR
    PublicUser["Anonymous Visitor"]
    Neighbor["Authenticated Neighbor<br/>(User / Lender / Borrower)"]
    Admin["Administrator"]

    subgraph TB1["Trust Boundary 1: Browser"]
        Browser["Next.js Client<br/>(waits for useConvexAuth())"]
    end

    subgraph TB2["Trust Boundary 2: Edge & Auth"]
        Vercel["Next.js 16 (Vercel)<br/>src/proxy.ts + SSR shell"]
        Clerk["Clerk Auth<br/>(JWT issuer, applicationID='convex')"]
    end

    subgraph TB3["Trust Boundary 3: Backend Core"]
        Convex["Convex Deployment<br/>(Queries, Mutations, Internal Actions, HTTP Actions, Crons)"]
        DB[("Convex Database<br/>(Serializable OCC)")]
        Convex --- DB
    end

    subgraph TB4["Trust Boundary 4: Automation Runtime"]
        Proxy["Restricted Proxy (Caddy)<br/>allows ONLY POST /webhook/lendloop-request-event<br/>(+ spike-echo removed post-spike)"]
        N8N["n8n 2.50.17 + External Runners<br/>Workflow A, B, C"]
        Proxy --> N8N
    end

    PublicUser --> Browser
    Neighbor --> Browser
    Admin --> Browser
    Browser <--> Vercel
    Browser <--> Clerk
    Browser <-->|"WS/HTTPS + Clerk JWT"| Convex
    Clerk -.->|"JWKS"| Convex
    Convex -->|"Signed POST (HMAC v1, Secret A)"| Proxy
    N8N -->|"Signed POST (HMAC v1, Secret B)"| Convex
```

### Trust Boundary Rules
- **TB1 -> TB3:** Untrusted client input. Every non-public function calls `requireUser(ctx)` or `requireAdmin(ctx)`, resolves user by `identity.tokenIdentifier`, enforces ownership/role, and validates args.
- **TB2 -> TB3:** Convex verifies Clerk JWTs via `convex/auth.config.ts`. Clerk metadata/roles are **never trusted**; Convex `users.role` is authoritative.
- **TB3 -> TB4:** Outbound signed `POST` using `CONVEX_TO_N8N_WEBHOOK_SECRET`, hitting only the restricted proxy route.
- **TB4 -> TB3:** Inbound signed `POST` using separate `N8N_TO_CONVEX_WEBHOOK_SECRET`. Verified against raw bytes + timestamp + method + path + requestId before parsing JSON or mutating state.

---

## 3. Deployment Architecture

```mermaid
flowchart TB
    subgraph LocalDev["Local Development & Spike"]
        NextLocal["Next.js dev (:3000)"]
        Caddy["Caddy webhook-only proxy (:8080)<br/>ONLY POST /webhook/lendloop-request-event<br/>(+ spike-echo removed post-spike)"]
        DockerN8N["n8n 2.50.17 (:5678 localhost only)<br/>+ SQLite volume"]
        Runners["n8nio/runners:2.50.17<br/>(isolated JS runner)"]
        Tunnel["ngrok HTTPS -> Caddy :8080<br/>(never exposes :5678 editor/API)"]
        Tunnel --> Caddy --> DockerN8N
        DockerN8N --- Runners
    end

    subgraph Cloud["Dedicated Dev/Demo Cloud"]
        VercelApp["Vercel Hobby (lendloop)"]
        ClerkApp["Clerk Dev (LendLoop)<br/>app_3NnBQckPl2SwpCk0VC0qDHZpkld"]
        ConvexCloud["Convex Dev Deployment<br/>(*.convex.cloud / *.convex.site)"]
    end

    NextLocal --> ClerkApp
    NextLocal --> ConvexCloud
    VercelApp --> ClerkApp
    VercelApp --> ConvexCloud
    ConvexCloud -->|"HTTPS POST"| Tunnel
    DockerN8N -->|"HTTPS POST (*.convex.site)"| ConvexCloud
```

> **Reachability:** Cloud Convex cannot reach `localhost`. Dev verification uses `ngrok` pointed strictly at the restricted Caddy proxy (`:8080`), never at n8n's editor/API (`:5678`). Always-on production requires a persistent HTTPS n8n host (see `docs/PRODUCTION_READINESS.md`).

---

## 4. Custody & Availability Model (Four Distinct Concepts)

| Concept | Definition (using server `today = getTodayInTimezone(APP_TIMEZONE)`) | Public Catalog (`/`) | Authenticated Catalog (`/tools`) | Blocks New Approvals? | Blocks Owner Delete? |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Current availability** | `archivedAt === undefined` AND no `approved` unreturned loan with `startDate <= today` | **Shown** (`{ name, category }`) | `available` | No | No |
| **Active custody / Overdue custody** | `status === "approved"` AND `startDate <= today` (**includes `endDate < today` overdue unreturned loans!**) | **Hidden** | `currently_lent` (`currentReturnDate` suppressed for non-participants if overdue; `isOverdue: true` shown only to owner/borrower/admin) | **Active:** blocks overlapping dates.<br/>**Overdue:** blocks **ALL** new approvals until returned. | **YES** (`CONFLICT`) |
| **Future reservation** | `status === "approved"` AND `startDate > today` | **Shown today** | `available` today + `bookedWindows` shown | Blocks overlapping date ranges only | **YES** (`CONFLICT`) |
| **Archived listing** | `archivedAt !== undefined` | **Hidden** | **Hidden** (still visible in My Listings / Admin history) | **YES** (blocks new requests & approvals) | Already archived |

- **Stale `pending` request:** `status === "pending"` AND `endDate < today`. Cannot be approved (`CONFLICT`); labeled `Expired` in UI and transitioned to terminal `expired` by the daily cron with a system `auditLogs` entry.
- **Future return guard:** `loans.markReturned` rejects when `today < loan.startDate` (`CONFLICT`: cannot return a reservation that has not started).

---

## 5. Domain Model & Exact Convex Schema (`convex/schema.ts`)

```mermaid
erDiagram
    USERS ||--o{ TOOLS : "owns"
    USERS ||--o{ LOANS : "borrows / lends"
    TOOLS ||--o{ LOANS : "subject of"
    LOANS ||--o{ WEBHOOK_OUTBOX : "emits notifications"
    LOANS ||--o{ REMINDER_RECORDS : "claims overdue reminders"
    LOANS ||--o{ AUTOMATION_EVENTS : "shows timeline"
    USERS ||--o{ AUDIT_LOGS : "optional human actor"
```

1. **`users`**
   - `tokenIdentifier: v.string()` *(authoritative identity key from `identity.tokenIdentifier`)*
   - `clerkUserId: v.string()` *(stored for operator lookup/CLI reference; single trusted Clerk issuer)*
   - `recipientRef: v.string()` *(opaque stable ID, e.g., `rcpt_<hex>`, sent to n8n instead of email/displayName/DB ID)*
   - `displayName: v.string()` (1–80 chars, sanitized)
   - `email: v.optional(v.string())` *(never exposed on public queries or mock-mode webhooks)*
   - `role: v.union(v.literal("user"), v.literal("admin"))` *(default `"user"`; changed only by `internal.users.setRole`)*
   - `isTrustedLender: v.boolean()` (default `false`)
   - `createdAt: v.number()`, `updatedAt: v.number()`
   - **Indexes:** `by_token_identifier(["tokenIdentifier"])`, `by_clerk_user_id(["clerkUserId"])`, `by_recipient_ref(["recipientRef"])`, `by_role(["role"])`

2. **`tools`**
   - `name: v.string()` (3–80 chars)
   - `category: ToolCategory` (`power_tools | garden | kitchen | camping | hand_tools | automotive | events | other`)
   - `condition: ToolCondition` (`like_new | good | fair | heavily_used`)
   - `description: v.string()` (10–500 chars)
   - `ownerId: v.id("users")`
   - `archivedAt: v.optional(v.number())`
   - `archivedBy: v.optional(v.id("users"))`
   - `archiveReason: v.optional(v.union(v.literal("owner_deleted"), v.literal("admin_removed")))`
   - `createdAt: v.number()`, `updatedAt: v.number()`
   - **Indexes:** `by_archived_and_category(["archivedAt", "category"])`, `by_owner_and_archived(["ownerId", "archivedAt"])`, `by_created_at(["createdAt"])`

3. **`loans`**
   - `toolId: v.id("tools")`, `toolNameSnapshot: v.string()`
   - `borrowerId: v.id("users")`, `lenderId: v.id("users")`
   - `startDate: v.string()`, `endDate: v.string()` *(inclusive ISO `YYYY-MM-DD`)*
   - `status: v.union(v.literal("pending"), v.literal("approved"), v.literal("declined"), v.literal("cancelled"), v.literal("expired"), v.literal("returned"))`
   - `note: v.optional(v.string())`, `decisionNote: v.optional(v.string())`
   - `decidedAt: v.optional(v.number())`
   - `returnedAt: v.optional(v.number())`, `returnedBy: v.optional(v.id("users"))`
   - `flaggedForAdminReview: v.optional(v.boolean())`
   - `flagReason: v.optional(v.string())`
   - `version: v.number()` *(monotonic per-loan counter used in deterministic `eventId`)*
   - `createdAt: v.number()`, `updatedAt: v.number()`
   - **Indexes:**
     - `by_tool_and_status(["toolId", "status", "endDate"])` *(**non-truncated `.collect()`** for `status === "approved"` inside `loans.approve` & availability checks — returned loans drop out of this slice!)*
     - `by_borrower_and_created(["borrowerId", "createdAt"])`
     - `by_lender_and_created(["lenderId", "createdAt"])`
     - `by_status_and_end_date(["status", "endDate"])` *(overdue scan & stale pending expiry)*
     - `by_created_at(["createdAt"])` *(Admin paginated view)*

4. **`webhookOutbox`** *(internal only — fenced lease model)*
   - `eventId: v.string()` *(deterministic: `loan:<loanId>:<eventType>:v<version>`)*
   - `eventType: v.union(v.literal("loan.requested"), v.literal("loan.approved"), v.literal("loan.declined"), v.literal("loan.cancelled"), v.literal("loan.expired"), v.literal("loan.returned"))`
   - `loanId: v.id("loans")`
   - `payloadJson: v.string()` *(minimal JSON snapshot with opaque `recipientRef`)*
   - `status: v.union(v.literal("pending"), v.literal("processing"), v.literal("delivered"), v.literal("dead_letter"))`
   - `attemptCount: v.number()` *(total attempts including initial delivery; `MAX_ATTEMPTS = 5` = 1 initial + 4 retries)*
   - `nextAttemptAt: v.number()`
   - `claimToken: v.optional(v.string())` *(fencing UUID; only matching token may finalize)*
   - `leaseExpiresAt: v.optional(v.number())` *(now + `90_000` ms > `15_000` ms HTTP timeout)*
   - `lastAttemptAt: v.optional(v.number())`
   - `failedAt: v.optional(v.number())` *(set when entering `dead_letter`)*
   - `deliveredAt: v.optional(v.number())`
   - `lastError: v.optional(v.string())` *(sanitized <= 300 chars)*
   - `createdAt: v.number()`
   - **Indexes:** `by_event_id(["eventId"])`, `by_status_and_next_attempt(["status", "nextAttemptAt"])`, `by_status_and_lease(["status", "leaseExpiresAt"])`, `by_loan_id(["loanId"])`

5. **`reminderRecords`** *(claim-before-process idempotency ledger)*
   - `dedupeKey: v.string()` *(server-derived `overdue:<loanId>:<reminderDate>`)*
   - `loanId: v.id("loans")`
   - `reminderDate: v.string()` *(server-derived `todayInTz` — workflow cannot supply arbitrary dates)*
   - `status: v.union(v.literal("processing"), v.literal("sent"), v.literal("failed"))`
   - `claimToken: v.optional(v.string())`
   - `leaseExpiresAt: v.optional(v.number())`
   - `attempts: v.number()` (`MAX_REMINDER_ATTEMPTS = 3`)
   - `lastAttemptAt: v.optional(v.number())`
   - `sentAt: v.optional(v.number())`, `failedAt: v.optional(v.number())`
   - `n8nExecutionId: v.optional(v.string())`
   - `lastError: v.optional(v.string())`
   - `createdAt: v.number()`
   - **Indexes:** `by_dedupe_key(["dedupeKey"])`, `by_status_and_lease(["status", "leaseExpiresAt"])`, `by_loan_and_created(["loanId", "createdAt"])`

6. **`automationEvents`** *(bonus user-visible timeline — no raw payloads or secrets)*
   - `loanId: v.id("loans")`
   - `eventKey: v.string()` *(idempotency key)*
   - `kind: v.union(v.literal("notification_queued"), v.literal("notification_sent"), v.literal("notification_failed"), v.literal("reminder_sent"), v.literal("reminder_failed"))`
   - `summary: v.string()` *(safe text, e.g., `"Overdue reminder sent"`)*
   - `createdAt: v.number()`, `updatedAt: v.number()`
   - **Indexes:** `by_loan_and_created(["loanId", "createdAt"])`, `by_event_key(["eventKey"])`

7. **`notificationLogs`** *(durable mock-notification sink for **Workflow B**; written atomically inside `/api/n8n/reminder-result`. Workflow A persists its mock log inside n8n before returning sync `200 { status: "completed", eventId, duplicate }` — zero dual source of truth!)*
   - `dedupeKey: v.string()`
   - `channel: v.literal("mock_log")`
   - `eventType: v.string()`
   - `loanId: v.id("loans")`
   - `recipientRef: v.string()` *(opaque — no email/displayName)*
   - `summary: v.string()`
   - `createdAt: v.number()`
   - **Indexes:** `by_dedupe_key(["dedupeKey"])`, `by_loan_and_created(["loanId", "createdAt"])`

8. **`auditLogs`** *(supports both human and system actors)*
   - `actorType: v.union(v.literal("user"), v.literal("admin"), v.literal("system"))`
   - `actorUserId: v.optional(v.id("users"))`
   - `actorLabel: v.string()` *(e.g., `"admin:<userId>"` or `"cron:expireStalePending"` or `"cli:internal.users.setRole"`)*
   - `action: v.union(v.literal("admin.remove_listing"), v.literal("admin.force_return"), v.literal("admin.set_trusted_lender"), v.literal("admin.retry_outbox"), v.literal("system.role_changed"), v.literal("system.pending_expired"))`
   - `targetType: v.union(v.literal("tool"), v.literal("loan"), v.literal("user"), v.literal("outbox"))`
   - `targetId: v.string()`
   - `metadataJson: v.string()` *(minimal non-PII summary)*
   - `createdAt: v.number()`
   - **Indexes:** `by_created_at(["createdAt"])`

9. **`replayNonces`** *(transactional HTTP transport replay guard)*
   - `direction: v.literal("n8n_to_convex")`
   - `requestId: v.string()`
   - `expiresAt: v.number()` *(now + `900_000` ms = 15m TTL, giving margin beyond `±300s` skew)*
   - **Indexes:** `by_direction_and_request_id(["direction", "requestId"])`, `by_expires_at(["expiresAt"])`

10. **`appClock`** *(single-row reactive day-boundary trigger)*
    - `key: v.literal("canonical")`
    - `today: v.string()` *(ISO `YYYY-MM-DD` in `APP_TIMEZONE`)*
    - `timezone: v.string()`
    - `updatedAt: v.number()`
    - **Indexes:** `by_key(["key"])`
    - *Updated by a scheduled cron at every hour/midnight boundary (`checkAndAdvanceClock`), causing all subscribed availability and overdue queries to re-evaluate automatically at midnight in `APP_TIMEZONE` even with zero loan mutations!* *(Mutations always compute `getTodayInTimezone(APP_TIMEZONE)` from server `Date.now()` directly.)*

---

## 6. Loan State Machine

```mermaid
stateDiagram-v2
    [*] --> pending : borrower requests<br/>(active tool, !selfBorrow, valid dates)
    pending --> approved : lender approves<br/>(revalidates owner, !archived, endDate >= today,<br/>no overdue unreturned loan, no overlap via .collect())
    pending --> declined : lender declines
    pending --> cancelled : borrower cancels<br/>OR listing archived
    pending --> expired : daily cron<br/>(endDate < today)
    approved --> returned : lender or admin marks returned<br/>(only when today >= startDate)
    declined --> [*]
    cancelled --> [*]
    expired --> [*]
    returned --> [*]
```

- **`overdue`** is **derived**, never stored: `status === "approved" && endDate < todayInTz`.
- **Single source of truth for outbox status:** Workflow A uses **verified synchronous completion acknowledgement** — it returns HTTP `200 { status: "completed", eventId, duplicate }` **only after** validating HMAC, checking schema, and durably recording its mock notification. A `202 Accepted` or non-`{ status: "completed" }` body is treated as a retryable failure — eliminating dual/conflicting callback states.

---

## 7. Authorization Matrix

| Operation | Anon | User (other) | Borrower | Lender (owner) | Admin | Signed n8n POST |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `tools.listPublicAvailable` (`{ name, category }` only) | Allow | Allow | Allow | Allow | Allow | — |
| `tools.listAuthenticated` | Deny | Allow | Allow | Allow | Allow | — |
| `tools.create` | Deny | Allow (self) | — | — | Allow (self) | — |
| `tools.update` | Deny | Deny | Deny | Allow | Allow (own only) | — |
| `tools.remove` | Deny | Deny | Deny | Allow* | Allow (own)* | — |
| `loans.request` | Deny | Allow (!own, !archived) | — | Deny (self) | Allow (!own, !archived) | — |
| `loans.approve` / `decline` | Deny | Deny | Deny | Allow** | Allow (own tool only)** | — |
| `loans.cancel` | Deny | Deny | Allow (pending) | Deny | Allow (own pending) | — |
| `loans.markReturned` | Deny | Deny | Deny | Allow*** | Allow (any)*** | — |
| `loans.listMyRequests` / `listIncomingRequests` | Deny | — | Own | Own | Own | — |
| `automation.getLoanActivity` | Deny | Deny | Own loan | Own loan | Any loan | — |
| `admin.listAllLoans` / `removeListing` / `setTrustedLender` / `listFailedOutbox` / `retryOutbox` | Deny | Deny | Deny | Deny | Allow | — |
| `POST /api/n8n/overdue-loans` | Deny | Deny | Deny | Deny | Deny | HMAC v1 (Secret B) |
| `POST /api/n8n/reminder-claim` | Deny | Deny | Deny | Deny | Deny | HMAC v1 (Secret B) |
| `POST /api/n8n/reminder-result` | Deny | Deny | Deny | Deny | Deny | HMAC v1 (Secret B) |

*\*Blocked with `CONFLICT` if ANY `approved` unreturned loan exists (active, overdue, or future). Admin removal uses `admin.removeListing`, which preserves approved loans and flags unreturned obligations.*
*\*\*Revalidates `!archived`, `endDate >= today`, no overdue unreturned loan, and zero inclusive overlap via non-truncated `.collect()`.*
*\*\*\*Blocked with `CONFLICT` if `today < loan.startDate` (cannot return future reservation). Admin force-return records `admin.force_return` in `auditLogs`.*

---

## 8. Sequence Diagrams

### 8.1 Fenced Outbox Delivery (Workflow A — Sync Completion Ack)

```mermaid
sequenceDiagram
    actor L as Lender
    participant C as Convex Mutation
    participant DB as Convex DB
    participant A as Convex internalAction
    participant N as n8n Workflow A (via Caddy)

    L->>C: loans.approve(loanId)
    C->>DB: Revalidate owner, !archived, endDate >= today
    C->>DB: .collect() all approved loans for toolId -> reject if any overdue or overlap
    C->>DB: Patch loan (approved, version+1) + insert webhookOutbox (pending) + automationEvent (queued)
    C->>A: ctx.scheduler.runAfter(0, deliver, { outboxId })
    C-->>L: Approved

    A->>DB: claimOutboxEvent(outboxId) -> { claimToken, payloadJson, eventId } (lease = 90s, attemptCount+1)
    A->>N: Signed POST (15s timeout, fresh requestId, HMAC v1 Secret A)
    N->>N: Extract rawBody -> Verify HMAC v1 + skew <= 300s + schema
    N->>N: Record mock notification (idempotent by eventId)
    N-->>A: 200 { status: "completed", eventId, duplicate }
    A->>DB: finalizeOutboxDelivered(outboxId, claimToken)
    Note over A,DB: If claimToken mismatch (stale worker), DB silently ignores and returns staleClaim: true
```

### 8.2 Claim-Before-Process Overdue Reminders (Workflow B)

```mermaid
sequenceDiagram
    participant S as n8n Daily Schedule
    participant W as n8n Workflow B
    participant H as Convex HTTP (HMAC v1 Secret B)
    participant DB as Convex DB

    S->>W: Daily trigger (APP_TIMEZONE)
    loop Paginated cursor until nextCursor == null
        W->>H: Signed POST /api/n8n/overdue-loans { cursor, limit: 50 }
        H->>DB: Verify HMAC + atomic replay nonce -> query approved where endDate < serverToday
        H-->>W: 200 { asOfDate, items, nextCursor }

        loop Each loan item
            W->>H: Signed POST /api/n8n/reminder-claim { loanId, n8nExecutionId }
            H->>DB: Recheck loan overdue & unreturned -> atomic claim (processing, claimToken, lease 90s)
            H-->>W: { claimed: true, reminderId, claimToken, recipientRef, toolName, daysOverdue } OR { claimed: false, reason }
            alt claimed == true
                W->>W: Generate mock notification (minimal fields)
                W->>H: Signed POST /api/n8n/reminder-result { reminderId, loanId, claimToken, status: "sent", n8nExecutionId }
                H->>DB: Verify claimToken & refs -> mark sent + insert notificationLogs + automationEvents
                H-->>W: 200 { recorded: true, duplicate }
            end
        end
    end
```

---

## 9. Failure Modes, Reconciliation & Observability

- **Max outbox attempts:** `MAX_ATTEMPTS = 5` **total** (1 initial + 4 retries). On failure 1–4, `finalizeOutboxFailed` explicitly schedules `ctx.scheduler.runAfter(backoffMs, internal.outbox.deliver, { outboxId })` with backoff `30s`, `2m`, `10m`, `30m`. Failure 5 -> `dead_letter`, sets `failedAt = now`, inserts `notification_failed` timeline entry, visible in Admin UI for manual retry (`admin.retryOutbox`, logged to `auditLogs`).
- **Worker crash / lease expiry:** Every 15 minutes, `crons.sweepOutbox` acts as a crash/safety net recovering due `pending` rows (`nextAttemptAt <= now`) AND stuck `processing` rows (`leaseExpiresAt <= now`). **Critically, if `attemptCount >= MAX_ATTEMPTS` on an expired lease, `sweepOutbox` transitions directly to `dead_letter` (sets `failedAt`) instead of re-claiming**, preventing infinite crash loops.
- **Reminder recovery & retry:** `reminderRecords` caps at `MAX_REMINDER_ATTEMPTS = 3`. Expired `processing` leases (`leaseExpiresAt <= now`) are marked `failed` by the 15-min cron. Rows with `status === "failed"` and `attempts < 3` are re-claimable by the next Workflow B run or manual trigger; `attempts >= 3` remain terminal `failed` and surface in Admin automation view.
- **Clock & pending expiry:** Hourly day-boundary cron checks `APP_TIMEZONE` date (`appClock.today`), transitions stale `pending` requests (`endDate < today`) to `expired`, enqueues `loan.expired` outbox event, and logs `system.pending_expired` in `auditLogs`. (`admin.removeListing` similarly enqueues `loan.cancelled` outbox events for cancelled pending requests.)
- **Replay cleanup:** Daily cron deletes expired `replayNonces` (`expiresAt < now`).
- **Safe logging:** Structured JSON logs omit raw bodies, headers, signatures, emails, and secrets.
- **Outbound HTTP safety:** Outbound signed `fetch()` calls set `redirect: "error"` so a `3xx` cannot forward HMAC headers elsewhere.
