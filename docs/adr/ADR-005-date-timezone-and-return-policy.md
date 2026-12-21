# ADR-005: Date/Timezone Semantics, Reactive Midnight Rollover & Return Policy

- **Status:** Accepted (domain logic verified in review; implementation & tests in Phase 4)
- **Date:** 2026-12-21 (revised after Principal Engineer review)

## Problem
Locale-dependent `Intl.DateTimeFormat` formatting can vary by runtime, impossible dates (`2026-02-29`) can slip past naive regex checks, inclusive duration limits need exact definition, and reactive Convex queries do not automatically re-run at midnight unless a subscribed document changes.

## Selected Approach
- **Calendar date storage:** ISO `YYYY-MM-DD` strings validated with regex + round-trip UTC `Date.UTC(y, m - 1, d)` calendar check (rejects `2026-02-29`, `2026-04-31`, `2026-13-01`).
- **Max duration:** **30 inclusive calendar days** (`diffDays(startDate, endDate) + 1 <= 30`).
- **Timezone extraction:** Single validated IANA `APP_TIMEZONE` (default `"UTC"`), using **`Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date)`** and assembling `${year}-${month}-${day}` explicitly (zero locale string-order reliance).
- **Reactive midnight rollover:** Maintain single-row `appClock` doc (`{ key: "canonical", today, timezone, updatedAt }`), checked hourly (and at UTC/app midnight) by a Convex cron. Public/auth availability and overdue queries read `appClock.today` so subscribed clients automatically refresh at the day boundary even with zero loan writes. **Mutations always compute `getTodayInTimezone(APP_TIMEZONE)` from live server `Date.now()`.**
- **Return policy:** Lender or Admin only; blocked when `today < loan.startDate` (`CONFLICT`). Admin force-return logs `admin.force_return` in `auditLogs`.

## Trade-offs
- **Pros:** DST-safe, locale-independent, live midnight UI rollover, accurate custody enforcement.
- **Cons:** Single timezone per deployment (multi-neighborhood deployments can add `tools.timezone` later).
