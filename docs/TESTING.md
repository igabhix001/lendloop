# LendLoop — Testing & Verification Status

> Honest record separating **designed**, **implemented**, **unit/backend-tested**, and **live integration-tested** behavior. Never mark an unexecuted test as passed.

## 1. Executed & Passing (`2026-12-22`)

| Suite | Command | Result | Scope |
| :--- | :--- | :--- | :--- |
| Typecheck (Web + Convex) | `pnpm typecheck` | **PASS (`0`)** | Strict TypeScript (`noUncheckedIndexedAccess: true`) on both `tsconfig.json` and `convex/tsconfig.json`. |
| ESLint | `pnpm lint` | **PASS (`0` errors, `0` warnings)** | Next.js 16 native flat config (`core-web-vitals` + `typescript`). |
| Unit & Backend (`Vitest` + `convex-test`) | `pnpm test` | **PASS (`3 files, 17/17 tests`)** | • `tests/hmac.test.ts` (`7`): exact deterministic vector, `±300s` boundary, `charset=utf-8`, wrong secret, tampered body, cross-endpoint signature, past/future skew, `GET -> 405`, query-string reject, missing secret, bad version/requestId, uppercase hex, bad `Content-Type`, invalid UTF-8 (`400`), oversized/spoofed stream (`413`).<br/>• `tests/dates.test.ts` (`5`): leap/impossible calendar dates, month/year rollover, inclusive days, inclusive overlap touch, fractional UTC offsets (`+05:30`, `+05:45`) & DST.<br/>• `tests/backend.test.ts` (`5`): anon rejection, profile bootstrap & revoked admin staying revoked, exact `{ name, category }` public projection, overdue return-date suppression for non-participants, ownership/self-borrow/180-day horizon, concurrent overlapping approval OCC (`1` ok / `1` rejected), future-return block, overdue approval block, owner delete block, admin remove cascade + audit log, fenced outbox lease + Workflow A idempotent record + dead-letter + admin retry, concurrent reminder claims + stale-failure guard + prior-day processing claim closeout. |
| Production Build | `pnpm build` | **PASS (`0`)** | Next.js `16.5.3` Turbopack compiled all routes (incl. `/icon.svg`) + `ƒ Proxy (Middleware)` cleanly. |
| Playwright E2E (Public Landing + `/sign-in`) | `pnpm test:e2e` | **PASS (`1 passed, 0 console errors`)** | Verified live Convex catalog hydration on `/`, zero owner/badge/lent-item leaks, zero horizontal overflow across `390px`, `768px`, `1280px`, `1440px`, Clerk `/sign-in` render, and `/icon.svg` favicon (`0` 404s). Two visual refinement passes completed. |
| Live Convex Deploy & Seed | `npx convex dev --once --typecheck=enable` | **PASS (`8.33s`)** | Full 10-table schema + functions pushed to `impressive-falcon-218`. `seedSyntheticData` seeded `3` users, `9` tools, `3` loans. |
| Live Convex HTTP HMAC Matrix | Node script → `impressive-falcon-218.convex.site/api/n8n/spike-echo` | **PASS (`8/8` cases)** | `200`, `409 REPLAY_DETECTED`, `200 duplicate:true`, `401` tamper/cross-endpoint/expired/wrong-secret, `415` wrong content-type. |
| n8n Cloud Workflow Build (`lendloop-dev.app.n8n.cloud`) | n8n MCP `validate_workflow` + `create_workflow_from_code` + `get_workflow_details` | **PASS** | Workflow C (`m81nIkvRgkqqDPiA`) **published**; Workflows A (`58KMid2TxDE8bVAP`) and B (`46hXDhaZhdljHucV`) validated, created, tagged, and linked to Workflow C (`errorWorkflow`). |
| Local Docker n8n + Caddy Isolation | `docker compose ps` + HTTP probes | **PASS** | Optional self-hosted stack (`n8n:2.50.17` + `runners:2.50.17` + `caddy:2.9-alpine`); `/`, `/rest/workflows`, `/api/v1/workflows`, `/mcp-server/http`, and `GET /webhook/lendloop-spike-echo` returned `403`. |

## 2. Pending Manual Credentials / Next Verification Steps

| Test | Status | Exact Requirement |
| :--- | :--- | :--- |
| Real browser Clerk sign-in → real JWT accepted by Convex → authenticated E2E journeys (`/tools`, `/my-listings`, `/my-requests`, `/incoming`, `/admin`) | **Pending** | Sign in with synthetic dev users in the browser (or automated Clerk test session) and run authenticated E2E + 4-viewport screenshots. |
| Live bidirectional Convex ↔ n8n Cloud Workflow A/B/C execution (happy path, duplicate, invalid HMAC, expired timestamp, forced error → Workflow C) | **Pending** | Create the two encrypted `Crypto` v2 credentials in `https://lendloop-dev.app.n8n.cloud/`, bind them to Workflows A & B, publish both, and set `N8N_WEBHOOK_URL` in Convex. |
| Remove temporary spike artifacts (`convex/spike.ts`, `spike*` tables, `/api/n8n/spike-echo`) | **Deferred** | Retain strictly until live bidirectional n8n round-trip completes. |
| Independent post-implementation code review + Vercel deployment | **Pending** | Run final independent review after live round-trip and spike cleanup; deploy dedicated `lendloop` project to Vercel only when ready. |
