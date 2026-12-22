# LendLoop — UX, Visual & Component Research

> Conducted across **Phase 2 (`2026-12-21`)** and the **Premium UI/UX Design Sprint (`2026-12-22`)** using live browser inspection (`BROWSER_HOST_FACTS`-verified) and web research across public component registries and design systems. Blocked or login-gated sources are recorded honestly — no patterns are fabricated.

## 1. Inspected Design References (14 Accessible Sources)

### A. Real Products & Editorial Sites (Phase 2 + Sprint)

| # | Source URL | Status | Observed Pattern | How LendLoop Adapts It |
| :--- | :--- | :--- | :--- | :--- |
| 1 | https://www.libraryofthings.co.uk/ | Public (HTTP 200) | Warm neutral canvas, plain-language status labels (`Available Today` / `Next Available`), dedicated Collect & Return drawer. | Kept friendly community tone and honest availability wording — **replaced** the offset-box logo style with an original interlocking circular loop mark. |
| 2 | https://linear.app/ | Public (HTTP 200) | Hairline `1px` borders, pill tabs, muted semantic status chips, tabular dates, restrained single accent. | Applied in light mode across `/incoming`, `/my-requests`, and `/admin` tables/timelines. |
| 3 | https://www.airbnb.com/ (→ `airbnb.co.in`) | Public (HTTP 200) | Clean 2-line card metadata, quiet pill badges, split `CHECK-IN \| CHECKOUT` date range ergonomics. | Adapted into `BorrowRequestDialog` (`Start date` / `Return date` + inclusive day count + booked window callouts). |
| 4 | https://land-book.com/ | Public (HTTP 200) | Off-white warm canvas + deep forest-green primary CTA + category pills with item counts. | Core palette (`#F8F6EF`, `#173F35`, `#DCE8D6`) and counted category pills on `/tools`. |
| 5 | https://www.awwwards.com/websites/minimal/ | Public (HTTP 200) | Light gallery spacing, active filter count badge + one-click reset, zero neon gradient clutter. | Clean whitespace and one-click `Clear filter` empty states on `/tools`. |
| 6 | https://www.notion.com/ | Public (web research) | Warm paper minimalism, sans + optical serif duet (`Inter` + serif accents), tight negative display tracking, whisper-weight `1px` borders. | Paired `Plus Jakarta Sans` UI sans with `Fraunces` (normal + italic) editorial display headlines and subtle `1px` dividers. |
| 7 | https://www.untitledui.com/ | Public (web research) | Split filter bars (`Content` left, `Actions` right) and contextual empty states differentiating *first-time zero data* vs *zero filter results*. | Separate empty-state copy + CTAs on `/my-listings`, `/my-requests`, `/incoming`, and filtered `/tools`, all using custom `EmptyShelfIllustration`. |
| 8 | https://mobbin.com/explore/mobile | Login-gated preview | Editorial hero + segmented top switcher (`Mobile \| Web \| Sites`). | Kept `/` editorial while giving signed-in routes a clean segmented top nav & fixed 4-tab mobile bar. |
| 9 | https://refero.design/ | Login-gated preview | Compact density controls and crisp light-surface dashboard framing. | Balanced whitespace and real-data KPI strips on `/my-listings`, `/my-requests`, `/incoming`, and `/admin`. |

### B. Component Registries Visually Inspected in Browser (`2026-12-22`, Host-Verified)

All 7 origins below loaded cleanly in our live browser pass (`blocked_origins: none`):

| # | Source URL | Visually Inspected Components | Implemented in LendLoop |
| :--- | :--- | :--- | :--- |
| 10 | https://ui.shadcn.com/ | Radix `Dialog`, `Tabs`, `Card`, `Badge`, `Button`, `Alert`, `Skeleton` | Owned primitives in `src/components/ui/` (MIT). |
| 11 | https://coss.com/ui | `Frame` (`/docs/components/frame`), `Preview Card` (`/docs/components/preview-card`), shortcut search input | Recessed frame aesthetics + global `/` `useSlashFocusShortcut` search trigger on `/tools`. |
| 12 | https://animate-ui.com/ | `Pinned List` (`/docs/primitives/animate-ui/pinned-list`), `Image Zoom` (`/docs/primitives/animate-ui/image-zoom`), rolling counters | `SlidingNumber` rolling KPI/count digits across `/tools` & `/admin`. |
| 13 | https://reactbits.dev/ | `Animated List` (`/components/animated-list`), `Accordion Gallery` (`/c/components/accordion-gallery`) | `EditorialAccordionGallery` on `/` + `SpotlightCard` & `MagneticCta` in `crafted-primitives.tsx`. |
| 14 | https://magicui.design/ | `Text Highlighter` (`/docs/components/highlighter`), `Bento Grid` (`/docs/components/bento-grid`) | Hand-drawn `#EBC76B` honey underline stroke on hero headline + `AnimatedShinyBadge` sheen pill. |
| 15 | https://ui.aceternity.com/ | `Animated Testimonials` (`/components/animated-testimonials`), `Images Badge` (`/components/images-badge`) | `ScrollProgressRule` (`2px` forest→honey bar on header) + radial sage `SpotlightCard` hover wash. |
| 16 | https://motion-primitives.com/ | `Morphing Dialog` (`/docs/morphing-dialog`), `Animated Background` (`/docs/animated-background`) | `layoutId` gliding active pills (desktop nav, mobile bottom bar, `/tools` category filters) + `TiltEditorialFrame` (±2.5° spring tilt on hero photo). |
| 17 | https://21st.dev/ | `Interactive Image Accordion` (`/@minhxthanh/components/interactive-image-accordion`), `Features 8` (`/@meschacirung/components/features-8`) | `EditorialAccordionGallery` (`Workshop & repair`, `Garden & outdoors`, `Kitchen & gatherings`) + node-connected `AutomationActivityTimeline`. |

### Skills Applied (Anti-AI-Template Craft)
- **`frontend-design`** — Cohesive warm editorial palette, `Fraunces` + `Plus Jakarta Sans` duet, asymmetric hero, subtle SVG `paper-grain` texture, deliberate whitespace, zero neon SaaS gradients.
- **`design-spells`** — Subtle magnetic hero CTA, tactile hero photo tilt, rolling KPI counters, `/` keyboard shortcut focus, hand-drawn honey underline marker.

### Blocked / Inaccessible Sources (Honest Record)
- `https://www.sharegrid.com/` — CloudFront `403 Request blocked` (not bypassed).
- `https://dribbble.com/search/tool-rental` — WAF/bot challenge returning blank response (not bypassed).

## 2. Anti-Patterns Explicitly Rejected
- Copying Library of Things' offset-box placard logo (replaced with original interlocking circular loop mark).
- Decorative stock photos pretending to depict specific user listings (all editorial scenes are explicitly captioned as illustrative).
- Fabricated testimonials, savings numbers, star ratings, or usage counters.
- Rainbow saturated status badges, neon dark-mode SaaS gradients, glassmorphism overload, scroll hijacking, or heavy WebGL canvases.
- Continuous decorative animations that waste CPU or fail `prefers-reduced-motion`.
