# DailyMosaic — Project Knowledge

## What Is This

**DailyMosaic** — pixel advertising platform where registered websites become tiles in a daily-changing mosaic artwork. Each day: different themed image (heart, butterfly, wave...) composed entirely of website thumbnails. Art-first, commerce-second. Inspired by Alex Tew's Million Dollar Homepage (2005) but with recurring subscription revenue and daily refresh.

Core loop: viewers return daily for new art → hover/click to discover websites → advertisers get traffic → revenue funds more themes.

## Business Model

### Pricing Tiers

| Tier | Block | Price | Features |
|------|-------|-------|----------|
| Free | 1×1 | $0 | Random placement, tooltip, link |
| Canvas | 2×2 | $2/day | Color-matched placement, analytics |
| Gallery | 3×3 | $5/day | Shape interior priority, brand mark |
| Exhibition | 4×4 | $12/day | Center placement, logo visible at glance |

Super-linear pricing justified by visibility — 4×4 block is recognizable at a glance, limited prime positions.

Additional revenue: Sponsored Theme Days ($50–200/day), Gallery Archive, API Access.

### Cold-Start Solution: House-grown Tiles

Empty positions filled with **default tiles** color-matched to the daily theme. Three types:
1. Color tiles — solid/gradient fills matching target color
2. Content tiles — fun facts, quotes, CTAs
3. Community tiles — user-submitted art

Mosaic always looks complete regardless of advertiser count.

## System Architecture

**Core principle: mosaic generation is offline batch; serving is static delivery.**

### Offline Pipeline (runs nightly 00:00 UTC per region)
```
Shape Library → Calendar Engine → Palette Generator
                        ↓
              Nightly Mosaic Generator (bin-packing)
                        ↓
              mosaic_snapshot (JSON) → CDN Push
```

### Runtime (per request)
```
User → Region Resolver (IP/locale) → Mosaic Server (CDN) → Client JS
                                              ↓
                                      Analytics Tracker
```

### Theme Resolution Priority
1. **Sponsored** (priority 1000) — brand paid for the day
2. **Regional Holiday** (priority 500) — localized event
3. **Community** (priority 300) — voted/curated
4. **Seasonal** (priority 200) — season-matched pool, no repeat in 30 days
5. **Universal Fallback** (priority 100) — always available

## Content Strategy: 3-Layer Theme System

- **Layer 1 — Universal (60%)**: Nature, animals, symbols, abstract. Works globally. 80-100 shapes with 3-5 palette variants.
- **Layer 2 — Localized (30%)**: 12 region groups (EAST_ASIA, NE_ASIA, SOUTH_ASIA, WEST_EUROPE, EAST_EUROPE, NORTH_AMERICA, LATIN_AMERICA, MIDDLE_EAST, OCEANIA, AFRICA, NORDIC, CIS). Served by IP → timezone → browser locale detection.
- **Layer 3 — Trending/Community (10%)**: Community vote, admin-triggered viral events, sponsored themes.

**Themes to avoid**: national politics, religious symbols as primary shapes, copyrighted characters, real people, politically divisive content.

## Grid Specifications

- **Size**: 56 columns × 36 rows = 2,016 cells
- **Max width**: 1,400px, centered
- **Gap**: 0px — seamless tiles (critical for mosaic illusion)
- **Cell aspect ratio**: 1:1 square

Block visibility at rest:
- 1×1: indistinguishable from house-grown
- 2×2: subtle color cluster
- 3×3: faint 2-char initial at 30% opacity
- 4×4: faint 3-char initial at 35% opacity

## Data Model (PostgreSQL)

```
theme_template ──1:N──→ theme_palette
theme_template ──1:N──→ calendar_entry
region         ──1:N──→ calendar_entry
calendar_entry ──1:1──→ mosaic_snapshot
mosaic_snapshot──1:N──→ block_placement
advertiser     ──1:N──→ block_placement
advertiser     ──1:N──→ subscription
```

### Key Tables

**theme_template** — shape definition (math function, SVG path, or raster grid). Fields: `id, name, slug, shape_type, mask_definition, category, tags, season, hemisphere, difficulty, grid_cols=56, grid_rows=36`.

**theme_palette** — color scheme per template. Fields: `id, template_id, name, mood, shape_colors[] (12-15 hex), canvas_colors[] (12-15 hex), accent_color, accent_soft, is_default`.

**calendar_entry** — date+region → theme mapping. Fields: `id, target_date, region_code, template_id, palette_id, priority, source, is_sponsored, sponsor_name`.

**advertiser** — registered websites. Fields: `id, name, url, domain (UNIQUE), thumbnail_url, dominant_color, category, tier, block_size (1-4), target_regions[], is_active, is_verified`.

**subscription** — billing tracking. Fields: `id, advertiser_id, tier, block_size, price_per_day, start_date, end_date, status`.

**mosaic_snapshot** — pre-generated grid per date+region. Fields: `id, calendar_entry_id, target_date, region_code, grid_data (JSONB), theme_metadata (JSONB), total_shape_tiles, total_ad_tiles, total_blocks, fill_rate, cdn_url, is_live`. UNIQUE on `(target_date, region_code)`.

**block_placement** — individual block positions. Fields: `id, snapshot_id, advertiser_id (NULL=house-grown), block_x, block_y, block_size, tier, color, is_shape_area, placement_score`.

**analytics_event** — high-volume events. Fields: `id (BIGSERIAL), event_type (view/hover/click), snapshot_id, advertiser_id, block_id, user_ip_hash, user_region`. Partition by month at scale.

### Mosaic Snapshot JSON Schema

```json
{
  "version": 1, "date": "2026-02-14", "region": "EAST_ASIA",
  "theme": { "name": "Love Letters", "sub": "Valentine's Day", "date": "Feb 14", "accent": "#d64045", "accentSoft": "#fde8e8" },
  "grid": { "cols": 56, "rows": 36 },
  "cells": [
    { "x": 0, "y": 0, "c": "#f5f0ea" },
    { "x": 20, "y": 12, "c": "#d64045", "b": "block-uuid-1" }
  ],
  "blocks": {
    "block-uuid-1": { "ad": { "name": "StartupHub", "url": "startuphub.io", "cat": "Business", "initial": "S" }, "x": 20, "y": 12, "size": 4, "tier": "exhibition" }
  },
  "stats": { "shapeTiles": 820, "adTiles": 156, "openSpots": 664, "blocks": 20, "viewers": 14328 }
}
```

Short keys (`c`, `b`) intentional — ~80-120KB raw, ~15-25KB gzipped.

## Core Algorithms

### Bin-Packing: Greedy Interior-First

1. Sort advertisers by `block_size DESC` (large first)
2. Compute depth map via BFS — each shape pixel's distance to nearest non-shape pixel
3. For each advertiser: scan all valid positions, score by `minDepth × (size × 0.5) + colorScore × 10`
4. Large blocks have min depth requirements: 4×4 needs depth ≥ 3, 3×3 needs depth ≥ 2, 2×2 needs depth ≥ 1
5. Fill remaining shape pixels with house-grown tiles

Complexity: O(n × ROWS × COLS) ≈ O(40,320) — trivial, <1 second per region.

### Color Matching

- **Dominant color extraction**: K-means k=5 on resized 50×50 thumbnail, pick most saturated non-gray cluster
- **Color distance**: CIE76 (CIELAB space) for perceptual uniformity
- **Per-tile variation**: ±4% brightness via seeded random for organic feel

### Shape Mask Types

- `math`: JS function body `(x, y, cols, rows) => boolean` — heart, star, wave, butterfly, tree
- `svg_path`: SVG path string rasterized to grid at runtime
- `raster`: serialized boolean grid (JSON array of arrays)

### Region Detection Chain

1. Query param/cookie override
2. IP geolocation (MaxMind GeoLite2) → country → region group
3. `Accept-Language` header → locale → region
4. Client-sent timezone → region
5. Fallback: `GLOBAL`

## UI/UX Design

**Design principle**: gallery/museum aesthetic — warm neutral background (#f5f0ea), editorial typography, minimal chrome, art is the entire above-fold experience.

### Layout

- Mosaic: full-bleed, nearly entire viewport
- Floating pill nav (top-center): logo + theme switcher only
- Theme title float (top-left): date, theme name, subtitle
- Live badge (top-right)
- Stats ticker (bottom, scrolling)
- Minimal bottom bar: legend + "Claim your spot" CTA
- Below-fold (scroll): How It Works, brand carousel, theme calendar, footer

### Colors (constant)

- Page background: `#f5f0ea`
- Primary text: `#1a1a1a`
- Secondary text: `#888888`
- Canvas tiles: warm neutrals (cream, beige, off-white) regardless of theme

### Typography

- Headings: Newsreader or Instrument Serif, weight 300
- Body: DM Sans
- Labels: uppercase, weight 600, wide letter-spacing

### Interactions

- **Advertiser tile hover**: entire block highlights (brightness +25%), rest dims (opacity 0.85), tooltip with brand name/URL/category/tier/views/"Visit site →"
- **House-grown shape tile hover**: "open canvas" tooltip, crosshair cursor, click opens registration panel
- **Canvas tile**: no interaction
- **Click advertiser**: new tab + analytics event
- **Click house-grown**: slide-out registration panel (right, 400px, 4 pricing cards)

### Animations

- Page load: fade up 0.8s
- Theme switch: cross-fade 0.6s
- Tile hover: scale with spring easing 0.2s `cubic-bezier(0.34, 1.56, 0.64, 1)`
- Tooltip: fade in 0.15s
- Ticker: continuous scroll 35s linear

### Responsive

- Desktop 1200px+: 56 columns
- Tablet 768-1199px: 42 columns
- Mobile <768px: 28 columns, touch-hold replaces hover, bottom sheet replaces slide-out

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js (React) — SSR for SEO |
| Mosaic rendering (MVP) | CSS Grid — DOM hover/click |
| Mosaic rendering (scale) | HTML Canvas — 2000+ tiles performance |
| Backend | Java Spring Boot or Node.js (Express/Fastify) |
| Batch jobs | Spring @Scheduled or node-cron |
| Database | PostgreSQL |
| Analytics | ClickHouse (when >1M events/day) |
| Cache | Redis (when >10k concurrent) |
| CDN | CloudFront or Cloudflare |
| Object storage | S3 (thumbnails, shape SVGs) |
| Payments | Stripe |
| Deployment (MVP) | Vercel + Railway/Fly.io + Supabase |
| Deployment (scale) | AWS / GCP |
| Monitoring | Prometheus + Grafana |

## API Endpoints

```
GET  /api/mosaic/today              → current snapshot (region detected)
GET  /api/mosaic/{date}             → historical archive
GET  /api/themes/upcoming           → next 7 days preview

POST /api/advertiser/register
GET  /api/advertiser/{id}/analytics
PUT  /api/advertiser/{id}/block
GET  /api/advertiser/{id}/placements?range=30d

POST /api/admin/calendar-entry
PUT  /api/admin/theme-template
POST /api/admin/force-regenerate/{region}/{date}
GET  /api/admin/content-coverage?month=2026-07
```

## Development Roadmap

### Phase 1 — MVP (Week 1-6)
5 math shapes, 2 palettes each, PostgreSQL schema, bin-packing, nightly batch, Next.js CSS Grid frontend, hover/click, registration panel. Deploy: Vercel + Railway + Supabase.

**Success**: 500+ visitors/week, 100+ free registrations/month, >30s avg session.

### Phase 2 — Daily Engine (Week 7-14)
Calendar engine with 4-priority resolution, 20+ shapes, 3-5 regions, Stripe subscriptions, advertiser dashboard, social sharing, gallery archive.

**Success**: 3+ paid subscribers, 30%+ return visitor rate.

### Phase 3 — Scale (Week 15-26)
80-100 shapes, all 12 regions, sponsored themes, CDN serving, Canvas rendering, ClickHouse, community voting, position bidding.

**Success**: $1,000+ MRR, 2,000+ registered sites, 50,000+ monthly visitors.

### Phase 4 — Platform (Month 7+)
NFT archive, community shape marketplace, real-time updates, white-label, API marketplace.

## Current State

Prototype v4 (`daily-mosaic-v4.jsx`) implements:
- Seamless 56×36 CSS Grid, zero gaps
- 4 math shapes: heart, wave, butterfly, tree
- Mixed-size blocks 1×1 to 4×4 with bin-packing
- Block hover highlighting + tooltips
- Art-first layout with floating nav
- Slide-out registration panel with tier pricing
- Advertiser count slider for fill-rate simulation

No backend yet — prototype is a self-contained React component.
