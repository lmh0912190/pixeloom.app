# DailyMosaic — System Architecture

## Architecture Principle

**Mosaic generation is offline batch; serving is static delivery.**

The mosaic for each region is pre-generated nightly. Runtime only resolves the user's region and serves the pre-built grid data + interaction JavaScript. No real-time rendering, no heavy computation on request path.

## System Components

### Content Pipeline (Offline, Batch)

```
┌─────────────────────────────────────────────────────────────┐
│  Content Pipeline (runs nightly at 00:00 UTC per region)    │
│                                                             │
│  Shape Library ──→ Calendar Engine ──→ Palette Generator    │
│       │                   │                    │            │
│       └───────────────────┼────────────────────┘            │
│                           ▼                                 │
│              Nightly Mosaic Generator                       │
│              (bin-packing + placement)                      │
│                           │                                 │
│                           ▼                                 │
│              Mosaic Snapshot (JSON) ──→ CDN Push             │
└─────────────────────────────────────────────────────────────┘
```

**Components:**

1. **Shape Library** — Database of theme templates (mask functions + metadata). Stores mathematical formulas, SVG paths, or rasterized masks. Provides the shape for today's theme.

2. **Calendar Engine** — Resolves `(date, region) → theme_template + palette`. Implements the 4-priority cascade: Sponsored → Regional Holiday → Seasonal → Universal Fallback. Reads from `calendar_entry` table.

3. **Palette Generator** — Given a theme template and its palette, generates the full color set for shape tiles and canvas tiles. Can apply minor per-tile color variation for organic feel.

4. **Nightly Mosaic Generator** — The core batch job:
   - Input: resolved theme (shape + palette) + active advertiser pool
   - Process: bin-packing algorithm places blocks, fills remaining with house-grown tiles
   - Output: `mosaic_snapshot` (JSON grid) + `block_placement` records
   - Runs once per region per night (~12 runs total)

### Runtime Engine (Online, Per-Request)

```
┌─────────────────────────────────────────────────────────────┐
│  Runtime Engine (per user request)                          │
│                                                             │
│  User ──→ Region Resolver ──→ Mosaic Server ──→ Client JS   │
│           (IP/locale)         (serve pre-built   (hover,    │
│                                snapshot from      click,     │
│                                CDN)               tooltip)   │
│                                      │                       │
│                                      ▼                       │
│                              Analytics Tracker               │
│                              (views, clicks, CTR)            │
└─────────────────────────────────────────────────────────────┘
```

**Components:**

1. **Region Resolver** — Detects user region from IP geolocation + browser locale + timezone. Maps to one of ~12 region groups. Cacheable per IP range.

2. **Mosaic Server** — Looks up the pre-built `mosaic_snapshot` for `(today, region)`. Returns JSON grid data (tile positions, colors, block references) + theme metadata (name, palette, accent color). Served from CDN edge — sub-50ms latency globally.

3. **Interaction Layer** — Client-side JavaScript that renders the grid and handles hover (tooltip with website info), click (redirect to advertiser URL with tracking), and visual effects (block highlighting, scale animation).

4. **Analytics Tracker** — Records view events, hover events, click-throughs. Async, non-blocking. Feeds advertiser dashboard with impression/click/CTR data per block.

### Storage Layer

| Store | Technology | Purpose |
|-------|-----------|---------|
| Theme Registry | PostgreSQL | theme_template, theme_palette, calendar_entry |
| Advertiser Pool | PostgreSQL | advertiser, subscription, block config |
| Pre-built Mosaics | PostgreSQL + CDN | mosaic_snapshot (JSON), served via CDN |
| Click/View Events | ClickHouse or BigQuery | High-volume analytics, time-series |
| Static Assets | S3 + CloudFront | Advertiser thumbnails, shape SVGs |

## Theme Resolution Algorithm

```
function resolveTheme(date, regionCode):
    # Priority 1: Sponsored
    sponsored = query calendar_entry
        WHERE target_date = date
        AND region_code = regionCode
        AND is_sponsored = true
        ORDER BY priority DESC
        LIMIT 1
    if sponsored: return sponsored.template + sponsored.palette

    # Priority 2: Regional Holiday
    regional = query calendar_entry
        WHERE target_date = date
        AND region_code = regionCode
        AND source = 'regional_holiday'
        LIMIT 1
    if regional: return regional.template + regional.palette

    # Priority 3: Seasonal
    hemisphere = getHemisphere(regionCode)
    month = date.month
    seasonPool = query theme_template
        WHERE category = 'seasonal'
        AND season = getSeason(hemisphere, month)
        AND id NOT IN (usedLast30Days)
    if seasonPool.notEmpty():
        return randomPick(seasonPool) + matchingPalette()

    # Priority 4: Universal Fallback
    universalPool = query theme_template
        WHERE category = 'universal'
        AND id NOT IN (usedLast30Days)
    return randomPick(universalPool) + matchingPalette()
```

## Nightly Batch Flow (Detail)

```
[Cron 00:00 UTC]
    │
    ▼
For each region in REGIONS:
    │
    ├── 1. resolveTheme(tomorrow, region)
    │       → theme_template + palette
    │
    ├── 2. loadActiveAdvertisers(region)
    │       → list of {advertiser, block_size, tier}
    │
    ├── 3. generateMask(theme_template, COLS, ROWS)
    │       → boolean[ROWS][COLS]
    │
    ├── 4. binPackBlocks(mask, advertisers)
    │       → block_placement[] (see 05-technical-specs.md)
    │
    ├── 5. fillHouseGrownTiles(mask, placements, palette)
    │       → complete grid with colors
    │
    ├── 6. saveMosaicSnapshot(region, tomorrow, grid)
    │       → INSERT mosaic_snapshot + block_placement rows
    │
    └── 7. pushToCDN(snapshot)
            → available at /api/mosaic/{region}/{date}
```

**Estimated batch time:** <30 seconds per region (grid is ~2000 tiles, bin-packing is O(n·m) where n=advertisers, m=positions). Total ~6 minutes for all 12 regions. Well within nightly window.

## API Endpoints

### Public (Client-facing)

```
GET /api/mosaic/today
    Headers: Accept-Language, X-Forwarded-For (for region detection)
    Response: {
        theme: { name, date, accent, sub },
        grid: [ { x, y, color, blockId?, advertiserId? } ],
        blocks: [ { id, advertiserId, name, url, size, tier } ],
        stats: { totalTiles, adTiles, openSpots, viewers }
    }

GET /api/mosaic/{date}
    → Historical mosaic (gallery archive)

GET /api/themes/upcoming
    → Next 7 days theme preview (builds anticipation)
```

### Advertiser Dashboard

```
POST /api/advertiser/register
GET  /api/advertiser/{id}/analytics
PUT  /api/advertiser/{id}/block
GET  /api/advertiser/{id}/placements?range=30d
```

### Admin

```
POST /api/admin/calendar-entry
PUT  /api/admin/theme-template
POST /api/admin/force-regenerate/{region}/{date}
GET  /api/admin/content-coverage?month=2026-07
```

## Scaling Considerations

**Phase 1 (MVP):** Single server, PostgreSQL, no CDN. Supports ~10k daily visitors. Batch job runs locally.

**Phase 2 (Growth):** Add CDN for mosaic serving. Separate analytics to ClickHouse. Mosaic server becomes stateless (reads from CDN). Supports ~100k daily visitors.

**Phase 3 (Scale):** Multi-region CDN edge serving. Batch job parallelized across regions. Real-time viewer count via WebSocket/SSE. Supports 1M+ daily visitors.

## Tech Stack Recommendation

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | Next.js (React) | SSR for SEO, client-side interaction |
| Mosaic rendering | HTML Canvas or CSS Grid | Canvas for performance at scale, CSS Grid for simplicity at MVP |
| Backend API | Node.js (Express/Fastify) or Spring Boot | Hung's Java/Spring expertise for complex batch logic |
| Batch jobs | Spring Boot + scheduling | Robust for bin-packing algorithm, familiar stack |
| Database | PostgreSQL | Relational model fits calendar/theme/placement data |
| Analytics | ClickHouse | High-volume event ingestion |
| CDN | CloudFront or Cloudflare | Global edge serving for pre-built mosaics |
| Object storage | S3 | Advertiser thumbnails, shape assets |
| Monitoring | Prometheus + Grafana | Batch job health, API latency, CDN hit rates |
