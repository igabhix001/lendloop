# Contributing to LendLoop

Thank you for contributing to LendLoop. This guide keeps the codebase clean, secure, and consistent across contributors.

## Local Setup

1. **Prerequisites:** Node.js `v22+`, `pnpm 11+`, Git, and optionally Docker Desktop (`docker compose`) if running self-hosted n8n.
2. **Install dependencies:**
   ```bash
   pnpm install
   ```
3. **Configure environment files:**
   - Copy `.env.example` to `.env.local` (Next.js) and, if running local Docker Compose, `.env`.
   - Never commit `.env`, `.env.local`, real API keys, JWTs, or exported n8n credentials.
4. **Configure Clerk JWT & Convex env, then push schema & seed:**
   - In Clerk Dashboard, create a **JWT template named `convex`** (see [`convex/auth.config.ts`](convex/auth.config.ts)).
   - Set the Convex environment variables with `npx convex env set` as shown in [`README.md`](README.md#3-configure-clerk-jwt-convex-env-vars-schema--seed-data).
   ```bash
   npx convex dev --once --typecheck=enable
   npx convex run seed:seedSyntheticData
   ```
5. **Run the dev server:**
   ```bash
   pnpm dev
   ```

## Architecture & Domain Rules

Before changing backend or UI behavior, review:
- [`AGENTS.md`](AGENTS.md) — engineering invariants, stack versions, and verification commands.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system boundaries, data model, outbox, and loan state machine.
- [`docs/SECURITY.md`](docs/SECURITY.md) — authorization rules, public data minimization, and HMAC-SHA256 `v1` protocol.
- [`docs/adr/`](docs/adr/) — accepted architecture decision records.

Key non-negotiable invariants:
- **Convex is the authorization source of truth.** Never rely solely on UI visibility or Next.js `src/proxy.ts`.
- **Role safety:** `users.upsertCurrent` takes no role argument and never modifies `role` on existing users.
- **Public catalog minimization:** `tools.listPublicAvailable` returns strictly `{ name, category }`.
- **Custody & dates:** Overdue unreturned loans remain unavailable and block new approvals; owner deletion is blocked while any active, overdue, or future approved loan exists; dates use inclusive ISO `YYYY-MM-DD` strings in `APP_TIMEZONE` (max 30 inclusive days, 180-day future booking horizon).
- **No `any` without justification**, no hardcoded secrets, and no bypassing HMAC or replay checks.

## Verification Checklist

Run these before opening a pull request:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

When changing UI or routing, also run Playwright E2E tests (`pnpm test:e2e`) and check responsive behavior at `390px`, `768px`, `1280px`, and `1440px`.

## Branch & Commit Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat(scope): ...` — new user-facing or backend capability
- `fix(scope): ...` — bug fix
- `docs: ...` — documentation updates
- `test: ...` — unit, integration, or E2E tests
- `chore: ...` — tooling, dependencies, CI, or repo maintenance
- `refactor(scope): ...` — internal restructure without behavior change

Keep PRs focused, include verification output (with secrets redacted), and update docs when behavior or contracts change.
