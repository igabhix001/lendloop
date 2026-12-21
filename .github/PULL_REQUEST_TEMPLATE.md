## Summary

<!-- Briefly describe what this PR changes and why. -->

## Related Issues / Requirements

<!-- Reference requirement IDs from docs/REQUIREMENTS_TRACEABILITY.md or GitHub issue numbers. -->

## Changes Made

- 

## Verification

- [ ] `pnpm typecheck` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm test` passes
- [ ] `pnpm build` passes
- [ ] No secrets, `.env*` files, JWTs, or personal paths included
- [ ] UI checked at mobile (`390px`), tablet (`768px`), laptop (`1280px`), and desktop (`1440px`) (if applicable)

## Security & Invariant Checklist

- [ ] Backend authorization enforced inside Convex (no client-only checks)
- [ ] Public catalog still emits strictly `{ name, category }`
- [ ] Documentation / ADRs updated if contracts or domain rules changed
