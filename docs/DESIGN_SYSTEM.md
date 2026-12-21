# LendLoop — Design System, Information Architecture & Layouts

> Built from [DESIGN_RESEARCH.md](DESIGN_RESEARCH.md) (`2026-12-21`). Target: **WCAG 2.2 AA** (every foreground/background text pair mathematically verified `>= 6.40:1`, UI border control `#68786e` verified `>= 4.40:1` vs SC 1.4.11 `3:1`). **Editorial landing page (`/`), fast operational workspace for authenticated routes.**

---

## 1. Visual Identity & Color Tokens (`@theme` for Tailwind v4)

| Token | Hex | Role | Contrast Verified |
| :--- | :--- | :--- | :--- |
| `--color-canvas` | `#faf8f3` | Warm ivory page background | ink `#17211b` → **15.58:1** |
| `--color-surface` | `#ffffff` | Cards, dialogs, tables, inputs | ink `#17211b` → **16.54:1** |
| `--color-surface-subtle` | `#f2efe7` | Table header, subtle icon tiles, hover lift | muted `#4c5951` → **6.40:1** |
| `--color-border` | `#d8dfd9` | 1px hairline card/table dividers | Decorative / structural |
| `--color-border-strong` | `#68786e` | Input borders, interactive hover edges | **4.40:1** on canvas / **4.67:1** on surface (SC 1.4.11 AA) |
| `--color-ink` | `#17211b` | Primary text (deep forest-charcoal) | **15.58:1** on canvas |
| `--color-ink-muted` | `#4c5951` | Secondary metadata, descriptions | **6.93:1** on canvas / **7.36:1** on surface |
| `--color-forest` | `#1f4d36` | Primary buttons, active nav indicator, focus ring | ivory `#faf8f3` → **9.11:1** |
| `--color-forest-hover` | `#173c29` | Primary hover/active | > 10:1 |
| `--color-forest-deep` | `#132a1e` | Public footer band | `--color-footer-ink` → **13.49:1** |
| `--color-footer-ink` | `#f3f1ea` | Public footer foreground text | **13.49:1** on `--color-forest-deep` |
| `--color-sage-bg` | `#e6f2ea` | `Available`, `Approved`, `Returned`, `Trusted Lender` pill fill | `#194530` → **9.43:1** |
| `--color-amber-bg` | `#fef3dc` | `Pending`, `Booked ahead`, `Queued` pill fill | `#7c4308` → **7.16:1** |
| `--color-rose-bg` | `#fbeaea` | `Overdue`, `Failed`, `Dead letter`, destructive alert fill | `#8f1d2c` → **7.59:1** |
| `--color-stone-bg` | `#eeece6` | `Declined`, `Cancelled`, `Expired`, `Archived` pill fill | `#3f4a44` → **7.82:1** |

*(No gradients, no glassmorphism, no neon accents. Dark mode is intentionally deferred to keep MVP surface tight and contrast predictable.)*

---

## 2. Typography, Spacing, Radii & Elevation

- **Display (Landing `/` Hero ONLY):** `Fraunces` (Google Fonts via `next/font/google`, optical size, weight `500–600`, tight tracking `-0.025em`) — warm editorial character without feeling sterile.
- **UI Sans (All app surfaces):** `Inter` (weights `400`, `500`, `600`, `700`) — ultra-legible at compact sizes.
- **Mono / Tabular Data:** `JetBrains Mono` (only for ISO dates `2026-12-22`, inclusive day counts, and short correlation IDs in Admin outbox) + `font-variant-numeric: tabular-nums` on every table date/count.
- **Scale:** `H1` `clamp(2rem, 4vw, 3.25rem)` (landing), Page Title `1.5rem/2rem` (`600`), Section `1.125rem/1.5rem` (`600`), Body `0.9375rem/1.5rem`, Meta/Table `0.8125rem/1.25rem`, Micro Label `0.75rem` uppercase `0.06em` tracking.
- **Spacing:** `4px` base grid (`4, 8, 12, 16, 20, 24, 32, 48, 64`). Container max width `1200px`, horizontal padding `16px` mobile / `24px` tablet / `32px` desktop.
- **Radii:** Inputs & buttons `8px`, Cards & dialogs `12px`, Status pills `9999px` (restrained; avoid over-rounded bulky cards).
- **Elevation:** Flat hairline-first (`1px solid #d8dfd9`). Subtle shadow only on floating dialogs/popovers (`0 12px 32px -8px rgb(23 33 27 / 0.14)`).
- **Motion:** Subtle `150ms cubic-bezier(0.2, 0, 0, 1)` hover/tab/focus transitions. All transitions respect `@media (prefers-reduced-motion: reduce)`.

---

## 3. Information Architecture & Screen Inventory

| Route | Auth | Purpose | Primary Actions |
| :--- | :--- | :--- | :--- |
| `/` | Public | Editorial landing + live read-only available tools catalog (`{ name, category }` only) | **"Sign in to lend or borrow"** (Clerk) |
| `/sign-in`, `/sign-up` | Public | Clerk auth routes styled in LendLoop tokens | Email/password/OAuth sign-in |
| `/tools` | Auth (`useConvexAuth`) | Full catalog with category filter, live availability, booked windows, Trusted Lender badge | Filter, search by name, open **Request to borrow** dialog |
| `/my-listings` | Auth | Manage own tools (active & archived) | **Add tool**, **Edit**, **Delete** (explains active/overdue/future block clearly) |
| `/my-requests` | Auth | Borrower view of own requests/loans + automation activity timeline | **Cancel pending**, view overdue alert & reminder activity |
| `/incoming` | Auth | Lender inbox: pending requests, active/overdue custody, future bookings, returned history + activity timeline | **Approve** (shows overlap/overdue conflict), **Decline**, **Mark returned** (blocked before `startDate`) |
| `/admin` | Admin only | Tabbed operations panel: **All Loans**, **Listings** (remove), **Lenders** (Trusted badge), **Automation Dead Letters** (retry outbox), **Audit Log** | Force-return, remove listing, toggle Trusted Lender, retry failed webhook |

---

## 4. User Journey Diagrams

```mermaid
flowchart LR
    V["Visitor on /"] -->|"Sees live {name, category} catalog"| SI["Sign in (Clerk)"]
    SI -->|"Wait for useConvexAuth() + upsertCurrent"| T["/tools"]
    T -->|"Pick category + dates"| R["Request submitted (pending)"]
    R -->|"Outbox -> HMAC -> n8n A"| N1["Mock notification sent"]
    R --> I["Lender checks /incoming"]
    I -->|"Approve (OCC overlap check)"| A["Approved"]
    I -->|"Decline"| D["Declined"]
    A -->|"Today < startDate"| FUT["Available today · Booked ahead"]
    A -->|"startDate <= Today <= endDate"| ACT["Currently lent"]
    A -->|"Today > endDate (unreturned)"| OVD["Overdue · n8n B daily reminder"]
    FUT -->|"On or after startDate"| ACT
    ACT --> RET["Lender/Admin marks returned"]
    OVD --> RET
    RET --> AV["Tool available again live"]
```

---

## 5. Proposed Desktop & Mobile Layouts

### 5.1 Public Landing `/` (Desktop `1280px–1440px`)
```text
┌─────────────────────────────────────────────────────────────────────┐
│ [LendLoop mark]  LendLoop             [Sign in to lend or borrow]   │
├─────────────────────────────────────────────────────────────────────┤
│  Borrow what you need.           │  Live now · Available tools      │
│  Lend what you don't.            │  ┌──────────────┐ ┌───────────┐  │
│                                  │  │ Hammer Drill │ │ Camp Tent │  │
│  A quiet neighborhood board for  │  │ Power tools  │ │ Camping   │  │
│  sharing tools you already own.  │  └──────────────┘ └───────────┘  │
│  [Sign in to lend or borrow →]   │  (Strictly name + category only) │
├─────────────────────────────────────────────────────────────────────┤
│  Full read-only grid of currently available tools (3–4 cols)        │
│  [How it works: 3 crisp icon columns — List · Request · Return]     │
├─────────────────────────────────────────────────────────────────────┤
│  Dark forest footer: LendLoop · Neighborhood sharing, zero clutter  │
└─────────────────────────────────────────────────────────────────────┘
```
*(Compact hero keeps live Convex catalog visible above the fold at `1280px` and `1440px`!)*

### 5.2 Authenticated Catalog `/tools` (Desktop `1280px` / Tablet `768px`)
```text
┌─────────────────────────────────────────────────────────────────────┐
│ LendLoop   Browse | My listings | My requests | Incoming | [Admin]  │
│                                              [+ List tool] [Avatar] │
├─────────────────────────────────────────────────────────────────────┤
│ Browse neighborhood tools                                           │
│ [All (14)] [Power tools] [Garden] [Kitchen] [Camping] [Hand tools]  │
├─────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────┐ ┌──────────────────────┐ ┌───────────────┐ │
│ │ [wrench tile]        │ │ [sprout tile]        │ │ [tent tile]   │ │
│ │ Cordless Drill       │ │ Hedge Trimmer        │ │ 4-Person Tent │ │
│ │ Power tools · Like new│ │ Garden · Good       │ │ Camping · Fair│ │
│ │ ● Available today    │ │ ● Currently lent     │ │ ● Available   │ │
│ │ Next booked: none    │ │ Check availability   │ │ Dec 28–30 bkd │ │
│ │ [Trusted Lender ✓]   │ │                      │ │               │ │
│ │ [Request to borrow]  │ │ [Request future date]│ │ [Request...]  │ │
│ └──────────────────────┘ └──────────────────────┘ └───────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.3 Mobile (`390px`) Navigation & Cards
- Top compact header: `LendLoop` mark + `[+ List]` icon button + Clerk `UserButton`.
- Fixed bottom tab bar (4–5 icon+label tabs, `>= 44px` tap targets, safe-area inset): **Browse**, **Listings**, **Requests**, **Incoming** (plus compact **Admin** link in header menu if `role === "admin"`).
- Single-column cards; category pills scroll horizontally without page horizontal overflow (`overflow-x-auto no-scrollbar` inside container, `body` zero x-overflow).
- Request dialog uses stacked `Start date` / `End date` inputs + inline conflict preview on mobile (`390px`).

### 5.4 Incoming / Admin Tables (`1280px+`, Card Stack on `390px`)
- Hairline row dividers (`border-b border-border`), right-aligned tabular dates (`2026-12-22 → 2026-12-25`), status pill with small Lucide icon, expandable **Automation Activity** row/drawer showing chronological vertical timeline (e.g., `Reminder sent 2 days ago`), and explicit confirmation dialog for destructive actions (Remove listing, Force-return).

---

## 6. Component Inventory (Lean shadcn/ui + Custom Domain)

- **UI primitives (`src/components/ui/`):** `Button`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Dialog`, `Sheet` (mobile drawer), `Tabs`, `Table`, `Alert`, `Skeleton`, `Tooltip` (accessible keyboard focus), `Separator`.
- **Layout (`src/components/layout/`):** `PublicHeader`, `AppShell` (sidebar/top nav + mobile bottom tab bar), `AuthReadyGate` (waits strictly for `useConvexAuth()` + triggers idempotent `users.upsertCurrent` once).
- **Domain:** `PublicCatalogGrid` (strictly `{ name, category }`), `CategoryIconTile`, `CategoryFilterBar` (with active count + `Clear`), `AvailabilityBadge` (`Available today`, `Currently lent`, `Overdue`, `Booked ahead`, `Archived`), `ToolCard`, `ToolFormDialog`, `DeleteListingDialog` (surfaces active/overdue/future loan block copy), `BorrowRequestDialog` (split Start/End date + inclusive day count + conflict preview), `LoanStatusBadge`, `LoanRowActions`, `AutomationActivityTimeline`, `AdminOutboxPanel`.

---

## 7. Required Interaction States (Every View)

| State | Visual & Copy Rule |
| :--- | :--- |
| **Loading** | Geometry-matched `Skeleton` cards/rows on ivory canvas (no full-screen spinners or layout shift). Also explicit `"Connecting your account…"` transition while `useConvexAuth()` initializes. |
| **Empty** | Calm icon tile + concise sentence + 1 clear CTA (`"No tools match Garden · Clear filter"` or `"You haven't listed any tools yet · List your first tool"`). |
| **Error** | Inline `rose` bordered alert box with actionable copy + `Retry` button; never swallows Convex errors silently or leaks raw stack traces. |
| **Conflict** | Specific plain-English explanation (e.g., `"This tool has an unreturned overdue loan and cannot accept new approvals until it is returned."`, `"Cannot delete while an approved or upcoming reservation exists."`, `"Overlaps an existing approved loan (Dec 24–Dec 27)."`). |
| **Overdue** | Persistent `rose` pill with `ClockAlert` icon; clearly surfaced on Borrower `/my-requests`, Lender `/incoming`, and Admin `/admin`. |
| **Keyboard / A11y** | Visible `2px` `#1f4d36` focus-visible ring (`outline-offset-2`), semantic `<main>`/`<nav>`/`<table>`/`<header>`, `aria-live="polite"` status toasts/errors, Escape closes dialogs with focus return, `>= 44px` mobile touch targets. |
