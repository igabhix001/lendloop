# ADR-004: n8n Runtime Isolation, Connectivity & Native Crypto v2 Credentials

- **Status:** Accepted (runtime facts verified live against `n8nio/n8n:2.50.17` & `n8nio/runners:2.50.17`; full workflow round-trip in Phase 6)
- **Date:** 2026-12-21 (verified during integration spike)

## Problem
1. Cloud Convex cannot reach `http://localhost:5678`, and exposing the n8n editor/API/MCP over `ngrok` would create an unacceptable attack surface.
2. Earlier n8n documentation (`CUSTOM_CREDENTIALS.md`) warned that the Crypto node's `secret` field could not bind to a credential, risking env-var exposure or weakened sandboxes.

## Verified Runtime Facts (`n8nio/n8n:2.50.17` & `n8nio/runners:2.50.17`)
- **`n8n-nodes-base.crypto` v2 HAS a native encrypted-at-rest `crypto` credential (`hmacSecret`)** — verified directly in `Crypto.credentials.js` and `CryptoV2.node.js` (`await this.getCredentials('crypto')`). Both `binaryData: true` (raw body SHA-256) and string input (canonical HMAC-SHA256) are natively supported.
- **`N8N_BLOCK_ENV_ACCESS_IN_NODE=true`** stays enabled (n8n 2.x default).
- **External task runners (`n8nio/runners:2.50.17`)** connect cleanly to the broker (`launcher-javascript`, `launcher-python`) with `NODE_FUNCTION_ALLOW_BUILTIN=crypto`, `--disallow-code-generation-from-strings`, `--disable-proto=delete`, and an explicit `allowed-env` allowlist excluding all secrets.
- **Webhook node v2.3** supports `options.rawBody: true` and `responseMode: "responseNode"`.
- **Restricted reverse proxy (`caddy:2.9-alpine`):** Forwards **only** `POST /webhook/lendloop-request-event` and `POST /webhook/lendloop-spike-echo` with `max_size 64KB`; returns `403` for `/`, `/rest/*`, `/api/v1/*`, `/mcp-server/*`, and `GET` on webhook paths.

## Selected Approach
- Run `docker-compose.yml` (`n8n` on `127.0.0.1:5678`, `task-runner`, `webhook-proxy` on `127.0.0.1:8080`).
- Point `ngrok http 8080` **strictly at `webhook-proxy`**, never `:5678`.
- Store `CONVEX_TO_N8N_WEBHOOK_SECRET` and `N8N_TO_CONVEX_WEBHOOK_SECRET` in **two separate encrypted n8n `crypto` credentials** (`hmacSecret` field). Use a pure verification `Code` node (receiving zero secrets) only for timestamp skew validation and `crypto.timingSafeEqual` digest comparison.
- Zero literal secrets in exported `n8n/workflows/*.json`.

## Residual Trade-off / Drift Note
- `n8n`'s startup log prints `Editor is now accessible via: http://127.0.0.1:8080` because `WEBHOOK_URL` points at the proxy origin; in reality, Caddy blocks `/` (`403`) and the editor is bound strictly to `http://127.0.0.1:5678`.
- `ngrok` free tier rotates public URLs on restart (requires updating `N8N_WEBHOOK_URL` in Convex dev). Always-on production requires a persistent HTTPS n8n host.
