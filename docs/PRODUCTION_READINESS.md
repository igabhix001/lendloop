# LendLoop — Production Readiness Notes

What would change between this take-home MVP and a real production neighborhood launch:

1. **Always-on n8n hosting (replace `ngrok`):** Deploy n8n (`2.50.17+` pinned by digest) on a persistent HTTPS service with PostgreSQL (replacing SQLite), external task runners in isolated containers, automated encrypted DB backups, and private VPC routing or mTLS/allowlisting alongside HMAC v1. Never rely on ephemeral `ngrok` URLs in production.
2. **Clerk production instance:** Switch from `dev` (`pk_test_*`) to a dedicated production domain, enable MFA for administrators, configure strict redirect URL allowlists, and verify session lifetimes/bot protection.
3. **Real notification channels & opt-in preferences:** Replace the mock-notification summary in Workflow A & B with a transactional email/SMS provider (e.g., Resend/Postmark) using native n8n credentials, user opt-in consent, unsubscribe handling, and encrypted/minimized contact storage. (Note: external channels remain **at-least-once** across hard crashes.)
4. **Pagination & scale:** Add cursor pagination to `tools.listAuthenticated`, `loans.listMyRequests`, `loans.listIncomingRequests`, `admin.listAllLoans`, and add cursor continuation looping inside n8n Workflow B when > 50 simultaneous overdue loans exist. Add `communityId` scoping for multi-neighborhood growth.
5. **Observability, alerting & SLOs:** Forward structured Convex and n8n JSON logs to Sentry/Axiom/Datadog; alert on `webhookOutbox` `dead_letter` count > 0, stuck `processing` leases, and failed `reminderRecords`.
6. **Edge hardening & CSP:** Add strict Content-Security-Policy (compatible with Clerk origins), edge rate limiting on auth & HTTP endpoints, automated dependency/secret scanning (`gitleaks`, `pnpm audit --prod`), and periodic HMAC secret rotation (supporting dual active keys during overlap windows).
7. **Spike cleanup & production build gate:** Remove `convex/spike.ts`, `spike*` tables, and `lendloop-spike-echo` from `docker/Caddyfile` before shipping to production.
8. **Legal, moderation & backups:** Add Terms of Service / liability notice for tool damage, abuse reporting for listings, Convex scheduled exports/backups, and defined data-retention windows for `auditLogs`, `replayNonces`, and `notificationLogs`.
