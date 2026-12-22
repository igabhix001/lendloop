# LendLoop n8n Workflows (Sanitized Exports)

These workflow JSON files contain **zero literal secrets**. All HMAC signing and verification uses native **n8n Crypto v2 encrypted credentials** (`hmacSecret` field) — no environment variable access in Code nodes (`N8N_BLOCK_ENV_ACCESS_IN_NODE=true`).

## Deployed Development Instance (`n8n Cloud`)
All three workflows have been built on **`https://lendloop-dev.app.n8n.cloud/`**:

| Workflow | ID | Status | Link |
| :--- | :--- | :--- | :--- |
| **Workflow C** — Handle LendLoop workflow errors | `m81nIkvRgkqqDPiA` | **Published & Live-Verified** | https://lendloop-dev.app.n8n.cloud/workflow/m81nIkvRgkqqDPiA |
| **Workflow A** — Process LendLoop loan notification events | `58KMid2TxDE8bVAP` | **Published & Live-Verified** | https://lendloop-dev.app.n8n.cloud/workflow/58KMid2TxDE8bVAP |
| **Workflow B** — Send LendLoop daily overdue reminders | `46hXDhaZhdljHucV` | **Published & Live-Verified** | https://lendloop-dev.app.n8n.cloud/workflow/46hXDhaZhdljHucV |

> **Why n8n Cloud removes `ngrok`:** Convex Cloud can call `https://lendloop-dev.app.n8n.cloud/webhook/lendloop-request-event` directly over HTTPS without exposing a local machine or tunnel. A self-hosted **Docker Compose** setup (`docker-compose.yml` + `docker/Caddyfile`) is also included for fully local/offline reproducibility.

## 1. Create Two Separate Credentials in the n8n UI
1. **`LendLoop Inbound HMAC (Convex -> n8n)`** — Type: **`Crypto`** (`crypto`). Set **Hmac Secret** to your `CONVEX_TO_N8N_WEBHOOK_SECRET`.
2. **`LendLoop Outbound HMAC (n8n -> Convex)`** — Type: **`Crypto`** (`crypto`). Set **Hmac Secret** to your `N8N_TO_CONVEX_WEBHOOK_SECRET`.

*(The n8n MCP does not expose credential creation; create both in the n8n UI once.)*

## 2. Bind Credentials & Publish Order
1. **Workflow C** (`m81nIkvRgkqqDPiA`) requires no credentials and is already published. (If importing into a fresh self-hosted instance, import `error-handler.json` and publish it first.)
2. **Workflow A** (`58KMid2TxDE8bVAP`):
   - Open `Compute expected HMAC v1` → select **`LendLoop Inbound HMAC (Convex -> n8n)`**.
   - Open `Sign outbound HMAC v1` → select **`LendLoop Outbound HMAC (n8n -> Convex)`**.
   - Confirm **Settings → Error Workflow** is set to `Handle LendLoop workflow errors`.
   - Click **Publish**.
3. **Workflow B** (`46hXDhaZhdljHucV`):
   - Open `Sign overdue list HMAC v1`, `Sign claim HMAC v1`, and `Sign result HMAC v1` → select **`LendLoop Outbound HMAC (n8n -> Convex)`** on all three.
   - Confirm **Settings → Error Workflow** is set to `Handle LendLoop workflow errors`.
   - Click **Publish**.

## 3. Point Convex at the Webhook URL
For **n8n Cloud**:
```powershell
npx convex env set N8N_WEBHOOK_URL https://lendloop-dev.app.n8n.cloud/webhook/lendloop-request-event
```

For **self-hosted Docker Compose** (optional dev alternative):
```powershell
docker compose up -d
ngrok http 8080   # Exposes ONLY Caddy's exact POST /webhook/lendloop-request-event route, never :5678
npx convex env set N8N_WEBHOOK_URL https://<your-ngrok-domain>/webhook/lendloop-request-event
```

## Notes & Known Limits
- Workflow B fetches up to **100** overdue loans per daily run (`cursor: null, limit: 100`). For >100 simultaneous overdue loans, add a signed cursor-continuation loop until `nextCursor === null`.
- All HTTP nodes use `timeout: 10000` and `followRedirects: false`. Node-level `retryOnFail` is disabled on signed HTTP Request nodes so retries always regenerate a fresh `requestId`, `timestamp`, and HMAC signature via the outer Convex outbox (Workflow A) or daily schedule / lease recovery (Workflow B), avoiding `409 REPLAY_DETECTED` on dropped responses.
- `saveDataSuccessExecution: "none"` is set on Workflows A and B to minimize stored operational payloads.
