# LendLoop — Security Design, HMAC Protocol & Threat Model

> Revised `2026-12-21` per Principal Engineer Architecture Review (strengthened canonical HMAC, replay vs. idempotency separation, claim-before-process reminders, exact public projection, `tokenIdentifier` auth, and n8n sandbox isolation).

## 1. Security Principles

1. **Convex is the authorization source of truth:** UI checks and Next.js `src/proxy.ts` are UX routing only; every non-public query/mutation verifies identity, role, and ownership inside Convex.
2. **Fail closed:** Missing JWT, missing Convex user record, missing secret, invalid signature, bad content type, oversized body, skewed timestamp, or replayed request ID immediately rejects.
3. **Strict data minimization:** Public catalog returns exact `{ name, category }` (zero `_id`, owner, or metadata). Mock-mode integration payloads omit emails and display names in favor of opaque `recipientRef`.
4. **Separate directional secrets:** Convex→n8n uses `CONVEX_TO_N8N_WEBHOOK_SECRET`; n8n→Convex uses `N8N_TO_CONVEX_WEBHOOK_SECRET`. Never reuse across directions.
5. **No weakened sandboxes or leaked secrets:** Never commit `.env*` (except `.env.example`), never log headers/bodies/secrets, never expose n8n's editor or management API through `ngrok`, and never globally disable n8n sandbox protections.

---

## 2. STRIDE & OWASP Threat Model

| ID | Threat (STRIDE / OWASP) | Scenario | Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Unauthenticated access (Spoofing / A01) | Direct WS/API calls to `tools.listAuthenticated`, `loans.*`, `admin.*`. | `requireUser(ctx)` / `requireAdmin(ctx)` on every non-public function; UI waits for `useConvexAuth()`. | Public query strictly returns `{ name, category }`. |
| T2 | Cross-user IDOR (Elevation / A01) | User B mutates User A's listing, approves another lender's loan, or reads another loan's automation timeline. | Object ownership checks (`tool.ownerId`, `loan.lenderId`, `loan.borrowerId`) in Convex mutations & queries. | Covered by direct `convex-test` negative tests. |
| T3 | Admin privilege escalation (Elevation / A01) | Client passes `role: "admin"`, edits Clerk `unsafeMetadata`, or revoked admin re-syncs profile. | `users.upsertCurrent` accepts zero role args, creates `"user"` only, and never modifies/restores `role`. Only `internal.users.setRole` mutates role. | Protect Convex dashboard/CLI deploy keys. |
| T4 | Public PII leakage (Info Disclosure / A01) | Public catalog returns `_id`, `ownerId`, email, description, or trusted badge. | Explicit `returns: v.array(v.object({ name: v.string(), category: toolCategoryValidator }))` and allowlist mapping. | None. |
| T5 | Forged/tampered/cross-endpoint webhook (Tampering / A07/A08) | Attacker modifies body, reuses signature on another path/method, or reflects outbound signature back at Convex. | Versioned canonical HMAC-SHA256 over method + path + timestamp + requestId + SHA-256(rawBody); separate directional secrets; constant-time compare. | Rotate secrets if compromised. |
| T6 | Transport replay attack (Spoofing / Repudiation) | Valid signed request replayed inside 300s window. | `±300s` timestamp skew check + **transactional `requestId` replay ledger** (`replayNonces`, atomic with business write-back, 900s TTL; note thrown mutation errors roll back the nonce insert). | Legitimate retries generate a fresh `requestId` + signature while keeping logical `eventId`. |
| T7 | Duplicate reminder / double-send race (Integrity) | Concurrent Workflow B runs or slow outbox worker overlaps cron sweep. | Outbox `claimToken` + `leaseExpiresAt` fencing; reminders use **atomic claim-before-process** (`reminderRecords`) with server-derived `dedupeKey`. | External side effects remain **at-least-once** across mid-flight crashes (Section 5). |
| T8 | Arbitrary reminder date spoofing (Tampering) | Buggy or compromised workflow writes historical/future reminder rows. | Convex derives `todayInTz = getTodayInTimezone(APP_TIMEZONE)` and `dedupeKey = overdue:<loanId>:<todayInTz>` server-side and validates all referenced IDs/claim tokens. | None. |
| T9 | Input injection / body-buffer DoS (A03 / A04) | Impossible dates (`2026-02-29`), oversized JSON bodies, wrong content types, XSS strings. | `Content-Type` check, `<= 64 KiB` pre-check & bounded byte reader, strict `v.*` + calendar validation, React escaping, CSP headers in Phase 3. | Add edge rate limiting in production. |
| T10 | Secret leakage via repo/exports/tunnel (A02) | Secrets in `.env.local`, exported workflow JSON, n8n execution outputs, or public n8n editor via `ngrok`. | `.gitignore`, sanitized exports, `saveDataSuccessExecution: "none"` on signing nodes where needed, restricted reverse proxy exposing **only** exact allowlisted `POST /webhook/lendloop-request-event` (`lendloop-spike-echo` removed post-spike), CI secret scan. | Audit every workflow export before commit. |
| T11 | Silent failure / retry storm (A09 / DoS) | n8n outage causes dropped alerts or infinite loops. | Bounded backoff (`maxAttempts = 5` incl. initial), `dead_letter` Admin UI + manual retry, `retryOnFail` (`maxTries: 3`), Workflow C `Error Trigger`. | External alerting recommended for prod. |

---

## 3. Versioned Canonical HMAC-SHA256 Protocol (`v1`)

All integration traffic uses **signed `POST`** requests (avoids query-string canonicalization ambiguity).

### 3.1 Required HTTP Headers
| Header | Format / Rule |
| :--- | :--- |
| `Content-Type` | `application/json` (optional `; charset=utf-8` allowed; anything else rejected `415`) |
| `X-LendLoop-Version` | Exact literal `v1` |
| `X-LendLoop-Timestamp` | Strict ASCII digits (`/^[1-9]\d{9,11}$/`), Unix epoch **seconds** (UTC); must satisfy `|nowSec - ts| <= 300` |
| `X-LendLoop-Request-Id` | Transport-level nonce (`/^[A-Za-z0-9_-]{16,64}$/`), **fresh per HTTP attempt/retry** |
| `X-LendLoop-Event-Id` | Optional unsigned correlation header on Workflow A (**never trusted alone**; Workflow A reads `eventId` strictly from the verified raw JSON body) |
| `X-LendLoop-Signature` | Exact format `v1=<64 lowercase hex chars>` |

### 3.2 Canonical String & Byte Encoding
Join exactly **six** UTF-8 fields with single ASCII LF (`0x0A`, `\n`) and **NO trailing newline**:

```text
v1\n<timestamp>\n<requestId>\n<UPPERCASE_METHOD>\n<exactPath>\n<bodySha256LowerHex>
```

- **`exactPath`**: Exact pathname starting with `/` and **no query string** (e.g., `/api/n8n/overdue-loans`, `/api/n8n/reminder-claim`, `/api/n8n/reminder-result`, `/webhook/lendloop-request-event`).
- **`bodySha256LowerHex`**: Lowercase hex SHA-256 of the **exact raw UTF-8 request body bytes** (never re-serialized JSON).
- **Key encoding**: Raw UTF-8 bytes of the directional secret string (`>= 32` random bytes encoded as 64+ hex or base64url chars).
- **Signature**: `v1=` + lowercase hex of `HMAC-SHA256(keyBytes, canonicalUtf8Bytes)`.
- **Constant-time compare**: Decode both digests to 32-byte arrays and compare using `crypto.timingSafeEqual` (Node) or a fixed-length XOR accumulator (Web Crypto / sandboxed JS where `timingSafeEqual` is unavailable — never `===`).

### 3.3 Strict Verification Order (Fail Closed)
1. Validate method is `POST` (`405` inside `verifySignedPostRequest`; note Convex `httpRouter` returns `404` for unregistered HTTP methods before the handler runs).
2. Reject non-empty URL query strings (`400 QUERY_NOT_ALLOWED`).
3. Validate `Content-Type` (`415` otherwise).
4. Validate required headers & format (`401` otherwise) and timestamp skew `<= 300s` (`401` otherwise) **before** buffering/reading the request body.
5. Enforce body size `<= 65536` bytes (`64 KiB`; `400` on invalid `Content-Length`, `413` on oversized) via pre-check **plus** bounded streaming reader.
6. Compute SHA-256 of raw bytes, construct canonical string, compute expected HMAC-SHA256, verify in constant time (`401` otherwise), then decode UTF-8 strictly (`400 INVALID_UTF8`).
7. Parse JSON strictly (`400` on malformed JSON) and validate payload schema (`400` on schema mismatch).
8. **Inside the Convex mutation (atomic):** check & insert `(direction, requestId)` into `replayNonces` (`409` returned as non-throwing result so the commit behavior stays explicit — throwing rolls back a Convex transaction!), validate referenced domain records (`loanId`, `reminderId`, `claimToken`), execute idempotent business logic.
9. Outbound signed `fetch()` calls set `redirect: "error"` so a `3xx` cannot forward signed headers elsewhere.

### 3.4 Transport `requestId` vs. Logical Idempotency Keys
- **`X-LendLoop-Request-Id` (transport):** Unique per HTTP request. Blocks exact replays. **A retry generates a NEW `requestId` and fresh signature.**
- **`eventId` (Workflow A) / `dedupeKey` (Workflow B) (business):** Stable across retries of the same logical event (`loan:<loanId>:<eventType>:v<version>` or `overdue:<loanId>:<canonicalDate>`). Repeated authenticated deliveries with new `requestId` return consistent idempotent responses (`{ duplicate: true }`).

### 3.5 Deterministic Shared Test Vector (Verified Across Web Crypto & Node `crypto`)
Asserted literally in `tests/hmac.test.ts` and verified against Node `crypto` in `docs/INTEGRATION_SPIKE.md`:

- **Secret (test-only dummy literal, never used in any env):** `lendloop-test-vector-secret-0123456789abcdef`
- **Version:** `v1`
- **Timestamp:** `1766340000`
- **Request-Id:** `req_test_0123456789abcdef`
- **Method:** `POST`
- **Path:** `/api/n8n/overdue-loans`
- **Exact Raw Body:** `{"cursor":null,"limit":50}`
- **Verified `bodySha256Hex`:** `8fd1681d447893acbf2747f8bc64520e719a279807caed0e66c66f1011c0ca40`
- **Verified `X-LendLoop-Signature`:** `v1=526788d92187f872f46ddd5fcb42e0f048e9c3d481b28a2a7a1da2605832e48f`

---

## 4. Data Minimization Table

| Surface | Allowed Fields | Strictly Excluded |
| :--- | :--- | :--- |
| Public catalog (`tools.listPublicAvailable`) | `name`, `category` | `_id`, `ownerId`, owner name/email, `description`, `condition`, `isTrustedLender`, timestamps |
| Authenticated catalog (`tools.listAuthenticated`) | Tool fields + `availabilityStatus` + `bookedWindows` + `currentReturnDate` (suppressed when overdue for non-participants) + `ownerDisplayName` + `ownerIsTrustedLender` | Owner email, Clerk ID, `tokenIdentifier`, active borrower identity |
| Workflow A payload (Convex → n8n) | `eventId`, `eventType`, `loanId`, `toolId`, `toolName`, `status`, `startDate`, `endDate`, `recipientRole`, `recipientRef` | Emails, display names (in mock mode), Clerk IDs, tokens, descriptions, addresses |
| Workflow B `/api/n8n/overdue-loans` | `asOfDate`, `nextCursor`, `items: [{ loanId, toolName, endDate, daysOverdue, recipientRef }]` | Emails, display names (in mock mode), Clerk IDs, notes |
| Workflow B `/api/n8n/reminder-claim` response | `{ claimed, reason?, reminderId?, claimToken?, dedupeKey?, reminderDate?, recipientRef?, toolName?, daysOverdue? }` | Emails, display names, unrelated loan data |
| `auditLogs` | `actorType`, `actorUserId?`, `actorLabel`, `action`, `targetType`, `targetId`, `metadataJson` | Raw HTTP bodies, auth headers, signatures, secrets, emails |

---

## 5. Idempotency vs. Exactly-Once External Delivery

- **Durable DB records are strictly idempotent:** Repeated authenticated calls with the same `eventId` / `dedupeKey` create at most one `notificationLogs` (Workflow B) / `reminderRecords` / `automationEvents` row in Convex (and Workflow A deduplicates before acknowledging `200`).
- **External notification delivery is AT-LEAST-ONCE:** If a future real provider (email/Slack) sends a message and n8n crashes before acknowledging or writing back `reminder-result`, lease recovery will re-claim and could trigger a duplicate external notification. We document this honestly and never claim universal "exactly-once" external delivery.

---

## 6. Secret Management & n8n Runtime Isolation

- `.env.local` (Next.js) and `.env` (Docker Compose) are gitignored; only `.env.example` with empty placeholders is committed.
- Only `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` may use `NEXT_PUBLIC_`.
- **n8n 2.50.17 runtime findings:**
  - `N8N_BLOCK_ENV_ACCESS_IN_NODE` defaults to `true` in n8n 2.x — **keep it `true`**. Do not expose unrelated host/container env vars to workflow nodes.
  - External task runners (`n8nio/runners:2.50.17`) isolate Code nodes from the main n8n process.
  - `n8n-nodes-base.crypto` v2 exposes a native encrypted-at-rest `crypto` credential (`hmacSecret` field) verified directly in `Crypto.credentials.js` and `CryptoV2.node.js` on `n8nio/n8n:2.50.17`.
- **Tunnel hardening:** `ngrok` points **exclusively** at a restricted reverse proxy (`caddy:2.9-alpine`) that forwards only exact `POST /webhook/lendloop-request-event` (`lendloop-spike-echo` removed post-spike) with `max_size 64KiB` and returns `403` for the n8n editor, REST API, `/mcp-server`, and all other paths.
