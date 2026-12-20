# Elyx UI Design Files (`design/`) — 透食镜 · NutriScope

Plain-text, Git-native [Elyx](https://elyx.design) design files synchronized with [aesthetic-prompt-system.md](../docs/aesthetic-prompt-system.md) and the Taro 4 client (`apps/client/`).

## Brand Identity
- **Name**: **透食镜 · NutriScope** (`slug: "nutriscope"`)
- **Slogan**: 不打码、不锁表，做天然食物的微量元素「透食镜」
- **Logo Motif**: Swiss precision optical reticle / coordinate crosshair grid (symbolizing data transparency — NEVER a camera shutter).

## Visual Paradigm
**Swiss Botanical Clinical** (Guizang-inspired anti-slop system):
- **Archival Warm Paper canvas**: `#F7F6F2` (never glaring `#FFFFFF` page background)
- **Single Botanical Anchor**: `#1E563B` (Herbarium Forest Green)
- **Hairline Borders**: `1px solid #E2DFD7`, zero heavy card drop shadows
- **Warm Clinical Caution**: `#8A5618` on `#FBF3E4` (no alarm red for whole foods)
- **Honest Data Representation**: `null` (unmeasured) rendered as dashed rail + `—` + `未测`

## Files
- [`tokens.elyx`](./tokens.elyx) — Single source of truth for color, spacing, radii, typography tokens, and reusable text components (`1px` = `2rpx` in Taro `750rpx` canvas).
- [`screens/home-search.elyx`](./screens/home-search.elyx) — Home search, audience quick presets, origin/state filters, food card with `+`, and floating meal plate pill.
- [`screens/food-detail.elyx`](./screens/food-detail.elyx) — Zero-paywall food detail with `每 100g / 家常份量`, macro energy bar, protein density, net carbs, rich vs `未测 (null)` rows.
- [`screens/meal-plate-drawer.elyx`](./screens/meal-plate-drawer.elyx) — Stateless meal plate bottom-sheet estimator with `†` partial-data honesty note.
- [`screens/nutrient-ranking.elyx`](./screens/nutrient-ranking.elyx) — Reverse nutrient ranking with audience presets, `plant / animal / fungi` switcher, and household portion conversion.
- [`screens/evidence-library.elyx`](./screens/evidence-library.elyx) — Editorial Style A evidence article with `TL;DR` anchor box, Myth vs Reality card, peer-reviewed citation metadata, and medical disclaimer.

## How to Open & Sync with Taro
1. Install **Elyx Desktop** (`elyx.design`, macOS/Windows preview) and open the `design/` folder directly — `.elyx` files live alongside code and require no proprietary cloud sync.
2. When modifying any token in `design/tokens.elyx`, update the matching CSS custom properties in `apps/client/src/styles/tokens.scss` (`page, :root`) so both WeChat Mini Program (`weapp`) and H5/PWA (`h5`) stay 1:1 in sync.
3. All layout dimensions in `design/` use a `375px` mobile baseline (`1px` in `.elyx` = `2rpx` in Taro SCSS).
