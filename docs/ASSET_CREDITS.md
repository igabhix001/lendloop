# LendLoop — Asset Credits & License Inventory

All visual assets bundled in this repository are **100% original or MIT-licensed** — zero watermarked stock photography, zero competitor logos, and zero unverified third-party media.

> **Honesty rule:** Editorial photographs are purely illustrative neighborhood-sharing scenes (`"Decorative editorial scenes · Not photos of specific listings"`). They never claim to depict individual user-submitted tool listings.

## 1. Original Editorial Photography (`public/images/`)

Created specifically for LendLoop's warm organic design system (`#F8F6EF` ivory, `#DCE8D6` sage, `#173F35` forest, `#EBC76B` honey wood) using Antigravity's built-in `image-generator` tool (`2026-12-22`). No watermarks, text, trademarks, or recognizable real-world brand logos appear in any frame.

| File | Aspect | Usage | Creator / Source | License | Modifications |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public/images/hero-workshop.jpg` | `4:3` | `/` editorial hero + `/sign-up` brand panel | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset; free for repo evaluation | Optimized at serve time by Next.js `<Image>` (AVIF/WebP responsive `srcset`) |
| `public/images/community-handoff.jpg` | `4:3` | `/` community handoff narrative + `/sign-in` brand panel | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset; free for repo evaluation | Optimized at serve time by Next.js `<Image>` |
| `public/images/story-repair.jpg` | `16:9` | `/` category scene: *Workshop & repair* | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset; free for repo evaluation | Cropped `aspect-[16/10]` via CSS `object-cover`; Next.js `<Image>` |
| `public/images/story-garden.jpg` | `16:9` | `/` category scene: *Garden & outdoors* | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset; free for repo evaluation | Cropped `aspect-[16/10]` via CSS `object-cover`; Next.js `<Image>` |
| `public/images/story-kitchen.jpg` | `16:9` | `/` category scene: *Kitchen & gatherings* | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset; free for repo evaluation | Cropped `aspect-[16/10]` via CSS `object-cover`; Next.js `<Image>` |

## 2. Brand Marks & Original Vector Tool Illustrations

| Asset / Component | Purpose | Source / License |
| :--- | :--- | :--- |
| `logo.svg` & `LendLoopWordmark` | User-supplied original `LENDLOOP` offset-placard wordmark (harmonized for light ivory & dark forest backgrounds) | Repo owner (`logo.svg`) |
| `src/app/icon.svg` | `32×32` favicon matching the offset-placard mark | Original LendLoop vector (`MIT`, repo-owned) |
| `src/app/opengraph-image.tsx` | Dynamic `1200×630` Open Graph social preview card (Fraunces + Plus Jakarta Sans + exact `logo.svg` paths) | Original Next.js `ImageResponse` component (`MIT`, repo-owned) |
| `ToolCategoryArtwork` (`src/components/tools/tool-artwork.tsx`) | 8 bespoke duotone editorial SVG tool illustrations on blueprint dot-grid card frames (decorative category art, never user listing photos) | Original LendLoop vectors (`MIT`, repo-owned) |
| `EmptyShelfIllustration` (`src/components/tools/category-icon.tsx`) | Purpose-built empty-state shelf illustration | Original inline SVG (`MIT`, repo-owned) |

## 3. Third-Party Open-Source Typography, Icons & Primitives

| Resource | Source | License | Attribution Required? |
| :--- | :--- | :--- | :--- |
| `Plus Jakarta Sans`, `Fraunces`, `JetBrains Mono` | Google Fonts via `next/font/google` (self-hosted at build) | SIL Open Font License 1.1 | No |
| UI Icons (`lucide-react@1.94.0`) | https://lucide.dev/ | ISC | No |
| Motion Runtime (`motion@15.0.3`) | https://motion.dev/ | MIT | No |
| Headless UI (`@radix-ui/*`) | https://www.radix-ui.com/ | MIT | No |
