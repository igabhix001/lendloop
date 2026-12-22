# LendLoop — Design System & Visual Architecture

> Updated `2026-12-22` (Premium UI/UX & Frontend Design Sprint). Built from [DESIGN_RESEARCH.md](DESIGN_RESEARCH.md) and [ASSET_CREDITS.md](ASSET_CREDITS.md). Targets **WCAG 2.2 AA** contrast & keyboard practices without claiming formal certification.

## 1. Color Tokens (`src/app/globals.css`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--color-canvas` | `#f8f6ef` | Warm ivory global background |
| `--color-surface` | `#ffffff` | Cards, dialogs, tables, inputs |
| `--color-surface-subtle` | `#eff1ea` | Soft warm-sage section bands & table headers |
| `--color-surface-warm` | `#f2eee3` | Photo container warm placeholder tint |
| `--color-border` | `#d7ded4` | `1px` hairline structural dividers |
| `--color-border-strong` | `#617165` | Input borders & hover edges (`>= 4.5:1` on canvas/surface) |
| `--color-ink` | `#1a241e` | Primary deep ink (`> 14:1` contrast) |
| `--color-ink-muted` | `#4a574f` | Secondary metadata (`> 6.8:1` contrast) |
| `--color-forest` | `#173f35` | Primary CTA, brand accent, active focus ring (`> 10.6:1` with ivory) |
| `--color-forest-hover` | `#113028` | Primary hover |
| `--color-forest-deep` | `#102620` | Footer & auth brand panels |
| `--color-sage` | `#dce8d6` | Soft sage editorial CTA banner & icon accents |
| `--color-honey` | `#ebc76b` | Brand mark arc & dark-surface highlights |
| `--color-honey-ink` | `#6e4e05` | High-contrast honey-amber text on light surfaces |
| `--color-sage-bg` / `-ink` | `#e2ede0` / `#173f35` | `Available`, `Approved`, `Returned`, `Trusted Lender` |
| `--color-amber-bg` / `-ink` | `#fcf1d4` / `#6f4405` | `Pending`, `Currently lent`, `Queued` |
| `--color-rose-bg` / `-ink` | `#fae9e8` / `#8b1e29` | `Overdue`, `Failed`, `Dead letter`, destructive alerts |
| `--color-stone-bg` / `-ink` | `#eceae3` / `#3e4842` | `Declined`, `Cancelled`, `Expired`, `Archived` |

## 2. Typography (`next/font/google`, zero layout shift)
- **Display:** `Fraunces` (`400`, `500`, `600` + `italic` accent words) — hero, section headings, workspace page titles, and step numerals (`01–03`).
- **UI Sans:** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`) — navigation, cards, buttons, tables, brand wordmark.
- **Mono / Tabular:** `JetBrains Mono` (`400`, `500`) + `.tabular-nums` strictly for ISO dates, day ranges, correlation IDs, and KPI counts.

## 3. Brand Identity & Tool Artwork
- **Wordmark (`LendLoopWordmark` / `logo.svg`):** Uses the exact owner-selected `LENDLOOP` offset-placard wordmark (`logo.svg`), harmonized for light ivory (`#173f35` shadow / `#ffffff` placard) and dark forest (`#ebc76b` shadow / `#f8f6ef` placard) backgrounds.
- **Category Tool Artwork (`ToolCategoryArtwork`):** 8 original duotone editorial SVG tool illustrations (`power_tools`, `garden`, `kitchen`, `camping`, `hand_tools`, `automotive`, `events`, `other`) rendered on warm blueprint dot-grid card headers — zero external requests, razor-sharp at every DPR, clearly decorative.
- **Favicon & OG:** `src/app/icon.svg` (`32×32`) and static `src/app/opengraph-image.tsx` (`1200×630` Node.js `ImageResponse` loading Fraunces regular/italic + Plus Jakarta Sans + exact `logo.svg` vector paths).

## 4. Curated Motion & Crafted Components (`motion@15.0.3` + CSS)
- **Single runtime:** `motion/react` wrapped globally in `<MotionConfig reducedMotion="user">` inside `ConvexClientProvider`.
- **Anti-AI-template editorial craft (`frontend-design` & `design-spells`):** Subtle SVG `paper-grain` print texture overlay (`opacity: 0.022`), warm ivory/forest/sage/honey harmony, zero neon gradients, SSR-safe `opacity: 1` section reveals (never stuck invisible under reduced motion).
- **Curated primitives (`src/components/ui/crafted-primitives.tsx` & `editorial-accordion-gallery.tsx`):**
  - `ScrollProgressRule` (`ui.aceternity.com`), `SlidingNumber` (`animate-ui.com`), `AnimatedShinyBadge` + hand-drawn honey underline (`magicui.design`), `SpotlightCard` (`ui.aceternity.com` + `reactbits.dev`), `MagneticCta` (`reactbits.dev`), `TiltEditorialFrame` + `layoutId` pills (`motion-primitives.com`), `useSlashFocusShortcut` (`coss.com/ui`), `EditorialAccordionGallery` (`21st.dev` + `reactbits.dev`), `AutomationActivityTimeline` (`21st.dev`).
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` CSS fallback + `useReducedMotion()` branching in every motion primitive.

## 5. Responsive Patterns & Key Screens
- **Landing `/`:** Asymmetric editorial hero + `hero-workshop.jpg`, live `{ name, category }` `PublicCatalogGrid`, 3 illustrative editorial category scenes, community handoff narrative + grounded trust pillars, 3 numbered steps, sage CTA band, deep forest footer.
- **Auth `/sign-in` & `/sign-up`:** Desktop split-panel with editorial photography & dark forest scrim paired with themed Clerk component; clean centered single-column on mobile.
- **Workspace (`/tools`, `/my-listings`, `/my-requests`, `/incoming`):** Real-data summary counters, tinted category icon tiles, node-connected `AutomationActivityTimeline`, `EmptyShelfIllustration` empty states, fixed 4-tab mobile bottom bar with `layoutId` active bar.
- **Admin `/admin`:** Real-data 4-card KPI strip, responsive `TabsList` wrapping cleanly at `390px`, **mobile loan card stack (`< md`) + crisp desktop table (`>= md`)** eliminating horizontal table clipping on phones.
