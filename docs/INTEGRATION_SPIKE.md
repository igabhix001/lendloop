# LendLoop — Early Integration Feasibility Spike

> Executed: `2026-12-21` / `2026-12-22`. Purpose: de-risk Clerk + Convex auth, Convex HTTP canonical HMAC v1, n8n 2.50.17 runtime/task-runner/Crypto v2 credential isolation, and restricted `ngrok` proxy **before** full feature implementation. All secrets and tokens are redacted.

## 1. Summary Matrix

| Area | Status | Notes |
| :--- | :--- | :--- |
| Dedicated Convex dev project (`lendloop` / `dev/main`) | **Verified** | `abhi-raj-d60bd:lendloop:dev/main` (`impressive-falcon-218`), `convex@1.52.0`. |
| Convex anonymous call fails closed | **Verified** | `spike:whoami` threw `ConvexError: {"code":"UNAUTHENTICATED","message":"Sign in required."}`. |
| Convex simulated-identity path | **Verified** | `spike:whoami --identity` accepted issuer `https://modern-locust-313.clerk.accounts.dev`. |
| Real browser Clerk-signed JWT → Convex | **Pending User 1-Click** | Clerk `convex` JWT template/integration cannot be enabled via Clerk MCP (`list_applications` / `get_instance_config` show no JWT template tool). Must activate in Clerk Dashboard (`app_3NnBQckPl2SwpCk0VC0qDHZpkld`) before Phase 3 E2E auth test. |
| Canonical HMAC-SHA256 `v1` (Vitest Web Crypto + Node `crypto`) | **Verified** | `7/7` tests passed (`52ms`); deterministic test vector matches byte-for-byte across Web Crypto and Node `crypto`. |
| Live Convex HTTP `POST /api/n8n/spike-echo` security matrix | **Verified** | Valid `200`, exact replay `409`, retry w/ new `requestId` + same `eventId` `200 duplicate:true`, tampered `401`, cross-endpoint `401`, expired `401`, wrong-direction secret `401`, bad `Content-Type` `415`. |
| Docker Compose `n8n` + external `runners` + `caddy` | **Verified** | All 3 containers up; `launcher-javascript` & `launcher-python` registered; `GET /healthz -> {"status":"ok"}`. |
| Caddy webhook-only isolation | **Verified** | `/`, `/rest/workflows`, `/api/v1/workflows`, `/mcp-server/http`, and `GET /webhook/lendloop-spike-echo` all returned `403`. |
| n8n 2.50.17 `Crypto v2` native credential & runner hardening | **Verified** | `Crypto.credentials.js` + `CryptoV2.node.js` natively bind `hmacSecret` via `this.getCredentials('crypto')`. `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`. Runner default allows only `NODE_FUNCTION_ALLOW_BUILTIN=crypto`, `--disallow-code-generation-from-strings`, `--disable-proto=delete`, and excludes all secrets from `allowed-env`. |
| `ngrok` binary & config check | **Verified (local)** | `ngrok 3.39.11-msix-stable`, valid `ngrok.yml`. Live tunnel & n8n owner onboarding intentionally deferred to Phase 6 (avoids leaving a public tunnel open during Phase 2 design). |
| Connected `n8n` MCP host vs. local Docker | **Distinguished** | Connected `n8n` MCP targets a separate empty instance (`0` workflows); local Docker `lendloop-n8n-1` on `127.0.0.1:5678` is fresh/uninitialized. Confirm preferred target in Phase 6. |

## 2. Actual Commands & Redacted Results

### 2.1 Convex Project & Deployment Setup
```powershell
npx -y convex@latest project create lendloop
# -> Created project lendloop in team abhi-raj-d60bd

npx -y convex@latest deployment create abhi-raj-d60bd:lendloop:dev/main --type dev --select
# -> Created and selected abhi-raj-d60bd:lendloop:dev/main (impressive-falcon-218)
# -> Client URL: https://impressive-falcon-218.convex.cloud
# -> HTTP Actions URL: https://impressive-falcon-218.convex.site

# Env var names set (values generated via crypto.randomBytes(32).toString('hex'), redacted):
# CLERK_JWT_ISSUER_DOMAIN, CONVEX_TO_N8N_WEBHOOK_SECRET, N8N_TO_CONVEX_WEBHOOK_SECRET

npx convex dev --once --typecheck=enable
# -> Convex functions ready! (7.19s)
```

> **Note:** Initial `deployment create` failed on writing `.env.local` because `package.json` did not exist yet; after adding `package.json`, `npx convex deployment select abhi-raj-d60bd:lendloop:dev/main` wrote `.env.local` cleanly. Also created `convex/tsconfig.json` so `--typecheck=enable` runs cleanly.

### 2.2 Convex Auth Probe (CLI)
```text
spike:pingPublic -> { "ok": true, "service": "lendloop-spike" }

spike:whoami (anonymous) ->
  ConvexError: {"code":"UNAUTHENTICATED","message":"Sign in required."}

spike:whoami --identity '{"subject":"user_spike_test","issuer":"https://modern-locust-313.clerk.accounts.dev","tokenIdentifier":"https://modern-locust-313.clerk.accounts.dev|user_spike_test"}' ->
  { "authenticated": true, "issuer": "https://modern-locust-313.clerk.accounts.dev", "tokenIdentifierHashPrefix": "https://mode…" }
```

### 2.3 Shared Deterministic HMAC-SHA256 v1 Test Vector
Inputs (dummy test-only values):
- Secret: `lendloop-test-vector-secret-0123456789abcdef`
- Version: `v1` | Timestamp: `1766340000` | Request-Id: `req_test_0123456789abcdef`
- Method: `POST` | Path: `/api/n8n/overdue-loans`
- Raw Body: `{"cursor":null,"limit":50}`

Verified outputs (identical in Vitest Web Crypto **and** Node `crypto`):
- `bodySha256Hex`: `8fd1681d447893acbf2747f8bc64520e719a279807caed0e66c66f1011c0ca40`
- `signatureHeader`: `v1=526788d92187f872f46ddd5fcb42e0f048e9c3d481b28a2a7a1da2605832e48f`

### 2.4 Vitest Unit Suite & Typecheck
```text
.\node_modules\.bin\vitest.cmd run tests/hmac.test.ts
  Test Files  1 passed (1)
       Tests  7 passed (7)   (52ms)

.\node_modules\.bin\tsc.cmd --noEmit -> TSC_EXIT=0
```

### 2.5 Live Convex HTTP Endpoint Matrix (`https://impressive-falcon-218.convex.site/api/n8n/spike-echo`)
```text
VALID_FIRST:                  HTTP 200 -> {"ok":true,"eventId":"evt_spike_c6061c849c6c","duplicate":false}
EXACT_REPLAY_SAME_REQID:      HTTP 409 -> {"error":"REPLAY_DETECTED","eventId":"evt_spike_c6061c849c6c"}
RETRY_NEW_REQID_SAME_EVENTID: HTTP 200 -> {"ok":true,"eventId":"evt_spike_c6061c849c6c","duplicate":true}
TAMPERED_BODY:                HTTP 401 -> {"error":"INVALID_SIGNATURE"}
CROSS_ENDPOINT_SIG:           HTTP 401 -> {"error":"INVALID_SIGNATURE"}
EXPIRED_TIMESTAMP:            HTTP 401 -> {"error":"TIMESTAMP_EXPIRED"}
WRONG_DIRECTION_SECRET:       HTTP 401 -> {"error":"INVALID_SIGNATURE"}
WRONG_CONTENT_TYPE:           HTTP 415 -> {"error":"INVALID_CONTENT_TYPE"}
NODE_CRYPTO_VECTOR_MATCH:     true
```

### 2.6 Local Docker Compose n8n + External Task Runner + Caddy Proxy
```text
docker compose ps ->
  lendloop-n8n-1           n8nio/n8n:2.50.17       Up   127.0.0.1:5678->5678/tcp
  lendloop-task-runner-1   n8nio/runners:2.50.17   Up   5680/tcp
  lendloop-webhook-proxy-1 caddy:2.9-alpine        Up   127.0.0.1:8080->8080/tcp

n8n logs ->
  Registered runner "launcher-python"
  Registered runner "launcher-javascript"
  Cluster aligned on version 2.50.17
  Scheduler started

http://127.0.0.1:5678/healthz -> {"status":"ok"}
http://127.0.0.1:5678/        -> HTTP 200 (editor accessible on loopback only)

Caddy isolation check (http://127.0.0.1:8080):
  /                                -> 403
  /rest/workflows                  -> 403
  /api/v1/workflows                -> 403
  /mcp-server/http                 -> 403
  GET /webhook/lendloop-spike-echo -> 403
```

## 3. Minor Observations & Friction Points Found
1. **`pnpm 11` build-script policy:** `pnpm` 11 ignores `package.json#pnpm.onlyBuiltDependencies` and blocked `esbuild@0.27.0` postinstall (`ERR_PNPM_IGNORED_BUILDS`). Will configure via `pnpm approve-builds` / `allowBuilds` in Phase 3.
2. **Convex `dev` auto-appended `AGENTS.md` + `CLAUDE.md`:** Kept the generated `convex-agent-rules` section intact and read `node_modules/convex/docs/what-to-use-when.md` (confirmed `ctx.db.get("table", id)` convention and avoiding `Date.now()` in queries — matching our `appClock` design!).
3. **n8n startup log message:** `n8n` logs `Editor is now accessible via: http://127.0.0.1:8080` because `WEBHOOK_URL` targets the Caddy proxy origin. Caddy actually blocks `/` with `403`; the editor is exclusively at `http://127.0.0.1:5678`.
4. **Cross-filesystem tmpdir notice:** OS temp directory on `C:` vs repository directory on `D:` emits a benign Convex CLI warning; optional `CONVEX_TMPDIR` can silence it locally.

## 4. Remaining Actions / Blockers Before Full Live Bidirectional Round-Trip
1. **Clerk `convex` JWT integration (1-click in Clerk Dashboard):** Enable **Convex** integration on `LendLoop` (`app_3NnBQckPl2SwpCk0VC0qDHZpkld`) so Clerk issues `convex`-audience JWTs for real browser auth verification in Phase 3.
2. **n8n target decision + owner setup (Phase 6):** Confirm whether to use the local Docker Compose `n8n` (`127.0.0.1:5678` + `ngrok http 8080`) or the already-connected `n8n` MCP host. Once owner setup and the two encrypted `crypto` credentials are created in the n8n UI, execute live Workflow A (via `spike:sendSignedProbe` → Caddy → n8n) and Workflow B (`n8n` → `impressive-falcon-218.convex.site`).
3. **Spike cleanup:** Remove temporary `convex/spike.ts` and `spike*` tables when replacing with full schema in Phase 3/4.
