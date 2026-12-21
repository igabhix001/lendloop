# LendLoop — Phase 2 UX & Visual Design Research

> Conducted: `2026-12-21` using live browser inspection (`BROWSER_HOST_FACTS` host-verified origins). No screenshots, URLs, or patterns are fabricated; blocked or login-gated sites are recorded honestly.

## 1. Access & Inspection Matrix (10 Targets Checked)

| # | Reference URL | Status | Accessible Scope |
| :--- | :--- | :--- | :--- |
| 1 | `https://www.libraryofthings.co.uk/` (+ `/catalogue/browse`, `/catalogue/borrow-drill-cordless`) | **Public (HTTP 200)** | Full browsing, category filters, item detail, availability drawer, and dual-month date picker. |
| 2 | `https://linear.app/` (+ `/insights`) | **Public (HTTP 200)** | Landing hero, interactive operational preview, sidebar, pill tabs, status chips, hairline borders, typography. |
| 3 | `https://www.airbnb.com/` (redirected to `https://www.airbnb.co.in/?locale=en`) | **Public (HTTP 200)** | Marketplace grid, card anatomy, segmented search pill, dual-month date-range popover. |
| 4 | `https://21st.dev/` (+ `/community/components/s/date-picker`, `/table`, `/timeline`) | **Partially Public (HTTP 200)** | Homepage caps at 8 cards before free account prompt; category search pages load publicly with component counts and live previews. |
| 5 | `https://land-book.com/` | **Public (HTTP 200)** | Off-white + forest-green aesthetic, pill search with `/` hint, horizontal category pills, interactive Filters modal with counts. |
| 6 | `https://www.awwwards.com/websites/minimal/` | **Public (HTTP 200)** | Light neutral canvas, rounded filter bar with active-filter count badge + reset, view-density toggles, spacious borderless cards. |
| 7 | `https://mobbin.com/` (+ `/explore/mobile`) | **Login-Gated (HTTP 200)** | Editorial hero and top explore switcher visible; full screen/flow library gated behind free account / Pro plans. |
| 8 | `https://refero.design/` (+ `/web-apps`, `/search?page_types[id][]=28&order=trending`) | **Login-Gated (HTTP 200)** | Only 6 dashboard preview cards visible publicly; remaining 1,719 pages gated behind login. |
| 9 | `https://www.sharegrid.com/` | **Blocked (HTTP 403)** | CloudFront `"Request blocked"` — zero marketplace UI rendered; NOT bypassed. |
| 10 | `https://dribbble.com/search/tool-rental` | **Blocked (HTTP 202)** | Bot/WAF challenge returning blank page — NOT bypassed. |

*(Result: **8 genuinely accessible real sources** — 6 full/rich public surfaces + 2 partial public previews — meeting the 8-reference target without fabrication.)*

---

## 2. Observed Patterns & LendLoop Adaptation Decisions

### 2.1 Library of Things — Real Neighborhood Lending Benchmark
- **URLs:** `https://www.libraryofthings.co.uk/`, `/catalogue/browse`, `/catalogue/borrow-drill-cordless`
- **Observed:** Warm neutral canvas, crisp boxed wordmark, left-sidebar search + collapsible category checkboxes, rounded studio-backdrop item cards with concise status badge, item detail with spec bullets & expandable accordions, and a **Collect & Return drawer** showing explicit live status (`"Available Today"` / `"Next Available <date>"`) plus a dual-month calendar with greyed-out unavailable dates.
- **Why it works:** Directly solves neighborhood tool lending without clutter; separates "browse quickly" from "pick exact pickup/return dates."
- **Adaptation for LendLoop:** Adopt the plain-language status labels (`Available today`, `Currently lent`, `Booked <start>–<end>`), clean category sidebar/pills, and dedicated date-range request drawer/dialog — **omitting** pricing, hub addresses, and delivery badges (non-goals for MVP).

### 2.2 Linear — Operational Density, Hairlines & Quiet Status Chips
- **URLs:** `https://linear.app/`, `https://linear.app/insights`
- **Observed:** Hairline `1px` borders instead of heavy drop shadows, compact left navigation + breadcrumb header, pill tabs (`Overview / Activity / Signals / Issues`), muted semantic status chips with tiny geometric icons, monospace-style micro-labels/tabular numbers, and restrained single-accent palette.
- **Why it works:** Keeps tables, incoming approvals, and admin logs ultra-scannable with zero "rainbow badge" noise.
- **Adaptation for LendLoop:** Use **light-mode** warm neutral version of Linear's hairline table rows, tabular ISO dates (`2026-12-22`), compact pill tabs on loan/admin queues, and muted semantic status chips (`sage` available/approved/returned, `amber` pending/future window, `rose` overdue/dead-letter, `stone` archived/expired/declined).

### 2.3 Airbnb — Marketplace Card Hierarchy & Dual-Month Date Picker
- **URL:** `https://www.airbnb.co.in/?locale=en`
- **Observed:** Clean 2-line card metadata, quiet pill badge anchored cleanly, segmented date-range trigger (`CHECK-IN | CHECKOUT` mental model), and side-by-side dual-month date picker (collapsing to single month on narrow mobile screens).
- **Why it works:** Eliminates date-range confusion by keeping start/end boundaries visible simultaneously alongside disabled conflicting ranges.
- **Adaptation for LendLoop:** Borrow the **split Start Date | End Date** control inside the Borrow Request dialog, displaying inclusive day count (`"3 days inclusive · max 30"`) and highlighting existing approved reservations / overdue custody blocks honestly. *(Omit photos/wishlists/pricing — tools in MVP use crisp category iconography.)*

### 2.4 21st.dev — Composable shadcn Component Patterns
- **URLs:** `https://21st.dev/community/components/s/date-picker`, `/table`, `/timeline`
- **Observed:** Patterns for shadcn-compatible date-range pickers showing unavailable dates, filterable tables with explicit `Start At / End At` columns and inline status pills, and vertical **incident/activity timelines** pairing tone badges with relative timestamps.
- **Why it works:** Cleanly separates layout chrome from accessible Radix/shadcn primitives.
- **Adaptation for LendLoop:** Implement a compact vertical **automation activity timeline** on each loan card/drawer (`"Notification queued · 2m ago"`, `"Request notification sent · 2m ago"`, `"Overdue reminder sent · 2 days ago"`, `"Notification failed · retryable"`). Build directly with lean shadcn/ui + Tailwind v4 primitives rather than installing heavy third-party bundles.

### 2.5 Land-book — Editorial Warmth & Forest-Green Palette
- **URL:** `https://land-book.com/`
- **Observed:** Off-white neutral canvas paired with restrained forest-green primary action accent, pill search bar with `/` keyboard hint, horizontal category pills, and filter chips displaying exact item counts.
- **Why it works:** Warm, trustworthy, editorial craft that fits a community sharing brand better than stark indigo SaaS templates.
- **Adaptation for LendLoop:** Core visual identity — warm ivory canvas (`#faf8f3`), crisp white cards (`#ffffff`), hairline sage-stone borders (`#d8dfd9`), deep forest-green primary (`#1f4d36`), and restrained amber/rose strictly for semantic status states.

### 2.6 Awwwards Minimal — Active Filter Affordance & Restraint
- **URL:** `https://www.awwwards.com/websites/minimal/`
- **Observed:** Light neutral gallery canvas, rounded filter bar with active-filter count badge + one-click `Reset filters`, crisp editorial spacing, and zero decorative gradient clutter.
- **Why it works:** Makes filtered empty states immediately recoverable and gives pages generous breathing room.
- **Adaptation for LendLoop:** Always render active category pill + item count + one-click `Clear filter` when filtering returns zero tools.

### 2.7 Mobbin & Refero (Public Previews Only)
- **URLs:** `https://mobbin.com/explore/mobile`, `https://refero.design/search?page_types[id][]=28&order=trending`
- **Observed:** Segmented top switcher (`Mobile | Web | Sites` on Mobbin), high-contrast editorial typography on white, compact `Screens / Flows` density controls and left taxonomy rail on Refero previews.
- **Adaptation for LendLoop:** Reinforces keeping `/` editorial & welcoming while giving authenticated views (`/tools`, `/my-listings`, `/my-requests`, `/incoming`, `/admin`) a consistent segmented nav + fast operational density.

---

## 3. Visual Reference Board

```mermaid
flowchart TB
    subgraph Editorial["Landing Surface (/)"]
        L1["Land-book: ivory + forest green palette"]
        L2["Mobbin hero: crisp editorial typography"]
        L3["Library of Things: warm community tone"]
    end

    subgraph Catalog["Catalog & Borrowing (/tools)"]
        C1["Library of Things: live availability + date drawer"]
        C2["Airbnb: split Start | End date picker"]
        C3["Awwwards Minimal: filter pills + Reset affordance"]
    end

    subgraph Ops["Workflows, Queues & Admin (/my-*, /incoming, /admin)"]
        O1["Linear: 1px hairlines, tabular dates, quiet chips"]
        O2["21st.dev Table: Start/End columns & inline actions"]
        O3["21st.dev Timeline: tone-coded automation activity"]
    end

    Editorial --> LL["LendLoop Design System<br/>Editorial landing · Practical app"]
    Catalog --> LL
    Ops --> LL
```

---

## 4. Key Anti-Patterns Explicitly Rejected
- Rainbow saturated status badges or neon gradients.
- Glassmorphism, floating blobs, or oversized hero heights that push the live public catalog below the fold.
- Fake photos/stock photography mismatched to user-submitted tool names (clean Lucide category glyphs on tinted sage/stone tiles stay honest and fast).
- Showing disabled/fake buttons for non-goals (payments, chat, maps, AI).
- Exposing owner names, trusted badges, or IDs on the public landing catalog.
