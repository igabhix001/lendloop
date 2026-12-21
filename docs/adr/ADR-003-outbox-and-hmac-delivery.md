# ADR-003: Fenced Persistent Outbox, Sync Completion Ack & Canonical HMAC v1

- **Status:** Partially Verified (Convex HTTP HMAC v1 matrix & deterministic test vector verified in spike; live n8n Workflow A round-trip in Phase 6)
- **Date:** 2026-12-21 (revised after Principal Engineer review)

## Problem
The initial outbox lacked lease/fencing fields (risking duplicate/stale overwrites), left HTTP `2xx` semantics ambiguous (creating potential conflicting status sources), and used a body-only HMAC scheme vulnerable to cross-endpoint replay.

## Selected Approach
1. **Fenced `webhookOutbox`:** Stores `attemptCount` (`MAX_ATTEMPTS = 5` **total incl. initial**), `claimToken`, `leaseExpiresAt` (`+90s`), `lastAttemptAt`, `failedAt`, `deliveredAt`, `lastError`. Only the worker matching the current `claimToken` may finalize; stale workers return `{ staleClaim: true }` and no-op. HTTP fetch uses `AbortController` (`15s` < `90s` lease).
2. **Verified synchronous completion ack (single source of truth):** Workflow A (`responseMode: "responseNode"`) returns `200 { status: "completed", eventId, duplicate }` **only after** HMAC verification, schema validation, and durable mock-notification logging. No separate callback endpoint exists for Workflow A, eliminating conflicting status sources.
3. **Bounded backoff + recovery:** Backoff `30s, 2m, 10m, 30m` after failures 1–4; failure 5 -> `dead_letter`. A 15-min cron sweeps due `pending` and expired-lease `processing` rows. Admin retry resets counters while keeping logical `eventId` and logs `admin.retry_outbox`.
4. **Canonical HMAC-SHA256 `v1`:** Signed `POST` only. Exact canonical bytes: `v1\n<ts>\n<requestId>\n<METHOD>\n<path>\n<sha256(rawBody)>` (UTF-8, no trailing newline). Separate directional secrets, `±300s` skew, `Content-Type` + `64 KiB` pre-check/byte cap, constant-time compare, transactional `requestId` replay guard distinct from logical `eventId`/`dedupeKey`.

## Trade-offs
- **Pros:** Eliminates stale-worker corruption, cross-endpoint signature reuse, and dual-source status drift.
- **Cons:** Workflow A must finish within `15s` (trivial for mock log / fast sink; if slow third-party APIs are added later, move to an explicit async callback state machine). External delivery remains **at-least-once** across hard crashes.
