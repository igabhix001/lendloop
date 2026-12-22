# LendLoop — Asset Credits & License Inventory

All visual assets bundled in this repository are **100% original or MIT-licensed** — zero watermarked stock photography, zero competitor logos, and zero unverified third-party media.

> **Honesty rule:** Editorial photographs are purely illustrative neighborhood-sharing scenes (`"Decorative editorial scenes · Not photos of specific listings"`). They never claim to depict individual user-submitted tool listings.

## 1. Original Editorial Photography (`public/images/`)

Created specifically for LendLoop's warm organic design system (`#F8F6EF` ivory, `#DCE8D6` sage, `#173F35` forest, `#EBC76B` honey wood) using Antigravity's built-in `image-generator` tool (`2026-12-22`). No watermarks, text, trademarks, or recognizable real-world brand logos appear in any frame.

| File | Dims / Size | Usage | Creator / Source | License | Modifications |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public/images/hero-workshop.webp` | `1152×864` (`62 KB`, `-90%`) | `/` editorial hero + `/sign-up` brand panel | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=78`) via Pillow; served AVIF/WebP via Next.js `<Image>` |
| `public/images/community-handoff.webp` | `1120×840` (`124 KB`, `-85%`) | `/` community handoff narrative + `/sign-in` brand panel | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=78`) via Pillow |
| `public/images/story-repair.webp` | `960×540` (`45 KB`, `-94%`) | `/` accordion scene: *Workshop & repair* | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/story-garden.webp` | `960×540` (`75 KB`, `-91%`) | `/` accordion scene: *Garden & outdoors* | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/story-kitchen.webp` | `960×540` (`28 KB`, `-95%`) | `/` accordion scene: *Kitchen & gatherings* + Dutch oven card | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/hammer-drill.webp` | `800×450` (`30 KB`, `-95%`) | `/tools` illustrative card header (*Hammer Drill*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/cordless-jigsaw.webp` | `800×450` (`25 KB`, `-96%`) | `/tools` illustrative card header (*Cordless Jigsaw*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/orbital-sander.webp` | `800×450` (`21 KB`, `-96%`) | `/tools` illustrative card header (*Orbital Sander*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/torque-wrench.webp` | `800×450` (`25 KB`, `-96%`) | `/tools` illustrative card header (*Torque Wrench*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/hex-socket-kit.webp` | `800×450` (`25 KB`, `-96%`) | `/tools` illustrative card header (*Hex & Socket Kit*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/pressure-washer.webp` | `800×450` (`50 KB`, `-93%`) | `/tools` illustrative card header (*Pressure Washer*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/dome-tent.webp` | `800×450` (`77 KB`, `-92%`) | `/tools` illustrative card header (*4-Person Tent*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |
| `public/images/tools/banquet-table.webp` | `800×450` (`35 KB`, `-95%`) | `/tools` illustrative card header (*Banquet Table*) | LendLoop (generated via Antigravity `image-generator`) | Project-owned / original asset | Resized & compressed to WebP (`q=76`) via Pillow |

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
| Handcrafted Duotone Tool Icons (`@phosphor-icons/react@2.1.10`) | https://phosphoricons.com/ | MIT | No |
| Motion Runtime (`motion@15.0.3`) | https://motion.dev/ | MIT | No |
| Headless UI (`@radix-ui/*`) | https://www.radix-ui.com/ | MIT | No |
