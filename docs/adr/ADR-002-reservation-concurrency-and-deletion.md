# ADR-002: Custody, Availability, Concurrency & Listing Deletion

- **Status:** Accepted (domain logic verified in review; implementation & tests in Phase 4)
- **Date:** 2026-12-21 (revised after Principal Engineer review)

## Problem
The initial draft allowed overlapping/new bookings and owner deletion even when an approved loan was overdue or in the future, conflated "currently unavailable" with "future reservation," and lacked a stale-pending expiry rule and future-return guard.

## Selected Approach
- **Four distinct concepts:** Current availability, Active/Overdue custody, Future reservation, and Archived status (see `docs/ARCHITECTURE.md` §4).
- **Overdue custody stays unavailable:** Any `approved` unreturned loan with `startDate <= today` (including `endDate < today`) marks the tool `currently_lent` until returned.
- **Overdue blocks new approvals:** While any overdue unreturned loan exists on a tool, **ALL** new approvals on that tool are blocked (`CONFLICT`) until returned.
- **Future reservations:** `startDate > today` keeps the tool available today, exposes its booked window to authenticated users, blocks overlapping date approvals, and **cannot be marked returned before `startDate`**.
- **Non-truncated transactional approval check:** Inside `loans.approve` (Convex serializable OCC), revalidate owner, `!archived`, `endDate >= today` (reject stale pending), and run `.collect()` on `loans.by_tool_and_status(toolId, "approved")` — **never paginated or `.take(N)` truncated**. Because returned loans drop out of the `"approved"` slice, the active/future/overdue set is naturally bounded per tool.
- **Owner deletion (`tools.remove`):** Blocked (`CONFLICT`) if **ANY** `approved` unreturned loan exists (active, overdue, **or** future). Soft-deletes if only historical/pending/declined/cancelled/expired loans exist (cancelling pending requests); hard-deletes only if zero loans exist.
- **Admin removal (`admin.removeListing`):** Always soft-deletes, preserves ALL approved loans, cancels pending requests, sets `flaggedForAdminReview = true` on all unreturned approved loans, and logs `admin.remove_listing` in `auditLogs`.
- **Stale pending requests:** Cannot be approved (`endDate < today`); hourly day-boundary cron transitions to terminal `expired`, enqueues `loan.expired` outbox event, and logs `system.pending_expired` in `auditLogs`.

## Trade-offs
- **Pros:** Physically accurate custody model, zero double-booking races, zero truncation bypass, preserved history.
- **Cons:** Archived listings remain in `tools` and require filtering `archivedAt === undefined` via compound index.
