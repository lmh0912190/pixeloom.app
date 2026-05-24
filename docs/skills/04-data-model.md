# DailyMosaic — Data Model

## Entity Relationship Overview

```
theme_template ──1:N──→ theme_palette
theme_template ──1:N──→ calendar_entry
region ──1:N──→ calendar_entry
calendar_entry ──1:1──→ mosaic_snapshot
mosaic_snapshot ──1:N──→ block_placement
advertiser ──1:N──→ block_placement
advertiser ──1:N──→ subscription
```

## Tables

### theme_template

Stores the shape definition for a mosaic theme. Each template represents one recognizable shape (heart, butterfly, wave, etc.).

```sql
CREATE TABLE theme_template (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,          -- "Love Letters"
    slug            VARCHAR(100) NOT NULL UNIQUE,    -- "love-letters"
    shape_type      VARCHAR(20) NOT NULL,            -- 'math', 'svg_path', 'raster'
    mask_definition TEXT NOT NULL,                    -- JS function body, SVG path, or serialized grid
    category        VARCHAR(30) NOT NULL,             -- 'universal', 'seasonal', 'regional', 'community'
    tags            TEXT[] DEFAULT '{}',              -- ['valentine', 'love', 'heart']
    season          VARCHAR(10),                      -- 'spring', 'summer', 'autumn', 'winter', NULL
    hemisphere      VARCHAR(10),                      -- 'north', 'south', 'both', NULL
    difficulty      VARCHAR(10) DEFAULT 'standard',   -- 'simple', 'standard', 'complex'
    grid_cols       INT NOT NULL DEFAULT 56,
    grid_rows       INT NOT NULL DEFAULT 36,
    preview_url     VARCHAR(500),                     -- S3 URL for admin preview
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMP DEFAULT now(),
    updated_at      TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_template_category ON theme_template(category);
CREATE INDEX idx_template_season ON theme_template(season, hemisphere);
```

**shape_type values:**
- `math`: mask_definition contains a JavaScript function body `(x, y, cols, rows) => boolean`
- `svg_path`: mask_definition contains an SVG path string, rasterized at runtime to grid
- `raster`: mask_definition contains a serialized boolean grid (JSON array of arrays)

### theme_palette

Color schemes that pair with a shape template. Multiple palettes per template allow visual variety even when reusing shapes.

```sql
CREATE TABLE theme_palette (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id     UUID NOT NULL REFERENCES theme_template(id),
    name            VARCHAR(50) NOT NULL,             -- "Warm Reds"
    mood            VARCHAR(20),                      -- 'warm', 'cool', 'earthy', 'vibrant', 'pastel'
    shape_colors    TEXT[] NOT NULL,                   -- 12-15 hex colors for shape area
    canvas_colors   TEXT[] NOT NULL,                   -- 12-15 hex colors for background area
    accent_color    VARCHAR(7) NOT NULL,               -- Primary accent for UI elements
    accent_soft     VARCHAR(7) NOT NULL,               -- Light accent for hover/selection states
    is_default      BOOLEAN DEFAULT false,
    created_at      TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_palette_template ON theme_palette(template_id);
```

### region

Geographic regions for theme localization. ~12 region groups instead of per-country.

```sql
CREATE TABLE region (
    code            VARCHAR(20) PRIMARY KEY,          -- 'EAST_ASIA', 'WEST_EUROPE'
    name            VARCHAR(100) NOT NULL,             -- 'East & Southeast Asia'
    hemisphere      VARCHAR(10) NOT NULL,              -- 'north', 'south', 'both'
    timezone_min    INT NOT NULL,                       -- UTC offset range start (e.g., +7)
    timezone_max    INT NOT NULL,                       -- UTC offset range end (e.g., +9)
    countries       TEXT[] NOT NULL,                    -- ['VN', 'TH', 'MY', 'PH', 'ID', 'SG']
    locale_patterns TEXT[] DEFAULT '{}',                -- ['vi', 'th', 'ms', 'fil', 'id']
    is_active       BOOLEAN DEFAULT true
);
```

**Region list:**
- `EAST_ASIA`: VN, TH, MY, PH, ID, SG, MM, KH, LA
- `NE_ASIA`: JP, KR, TW, CN, HK, MO
- `SOUTH_ASIA`: IN, BD, PK, LK, NP, BT
- `WEST_EUROPE`: UK, FR, DE, NL, ES, IT, PT, BE, CH, AT, IE
- `EAST_EUROPE`: PL, CZ, RO, HU, UA, BG, HR, SK, SI
- `NORTH_AMERICA`: US, CA
- `LATIN_AMERICA`: BR, MX, AR, CO, CL, PE, EC, VE
- `MIDDLE_EAST`: SA, AE, EG, TR, IR, IQ, JO, LB
- `OCEANIA`: AU, NZ, FJ
- `AFRICA`: NG, ZA, KE, GH, ET, TZ, EG
- `NORDIC`: SE, NO, DK, FI, IS
- `CIS`: RU, KZ, UZ, BY, GE, AM, AZ

### calendar_entry

Maps dates + regions to specific themes. The calendar engine's primary lookup table.

```sql
CREATE TABLE calendar_entry (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_date     DATE NOT NULL,
    region_code     VARCHAR(20) NOT NULL REFERENCES region(code),
    template_id     UUID NOT NULL REFERENCES theme_template(id),
    palette_id      UUID REFERENCES theme_palette(id),       -- NULL = use template's default
    priority        INT NOT NULL DEFAULT 100,                  -- Higher = wins conflict
    source          VARCHAR(20) NOT NULL,                      -- 'sponsored', 'regional_holiday', 'seasonal', 'universal', 'community'
    is_sponsored    BOOLEAN DEFAULT false,
    sponsor_name    VARCHAR(100),                               -- Brand name if sponsored
    title_override  VARCHAR(100),                               -- Custom title for the day
    sub_override    VARCHAR(200),                               -- Custom subtitle
    created_by      VARCHAR(50) DEFAULT 'system',
    created_at      TIMESTAMP DEFAULT now(),

    UNIQUE(target_date, region_code, source)
);

CREATE INDEX idx_calendar_date_region ON calendar_entry(target_date, region_code);
CREATE INDEX idx_calendar_source ON calendar_entry(source);
```

**Priority values (convention):**
- 1000: Sponsored (always wins)
- 500: Regional holiday
- 300: Community (voted/curated)
- 200: Seasonal auto-fill
- 100: Universal fallback

### advertiser

Registered websites that appear as tiles in the mosaic.

```sql
CREATE TABLE advertiser (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    url             VARCHAR(500) NOT NULL,
    domain          VARCHAR(200) NOT NULL UNIQUE,       -- Normalized domain for dedup
    thumbnail_url   VARCHAR(500),                        -- S3 URL of site screenshot/logo
    dominant_color  VARCHAR(7),                           -- Extracted from thumbnail for color matching
    category        VARCHAR(50),                          -- 'Tech', 'Food', 'Education'
    tier            VARCHAR(20) NOT NULL DEFAULT 'free', -- 'free', 'canvas', 'gallery', 'exhibition'
    block_size      INT NOT NULL DEFAULT 1,               -- 1, 2, 3, or 4
    target_regions  TEXT[] DEFAULT '{}',                   -- Empty = all regions
    is_active       BOOLEAN DEFAULT true,
    is_verified     BOOLEAN DEFAULT false,                 -- URL verified by admin/bot
    registered_at   TIMESTAMP DEFAULT now(),
    updated_at      TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_advertiser_tier ON advertiser(tier);
CREATE INDEX idx_advertiser_active ON advertiser(is_active);
```

### subscription

Billing and subscription tracking for paid advertisers.

```sql
CREATE TABLE subscription (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id   UUID NOT NULL REFERENCES advertiser(id),
    tier            VARCHAR(20) NOT NULL,
    block_size      INT NOT NULL,
    price_per_day   DECIMAL(10,2) NOT NULL,
    start_date      DATE NOT NULL,
    end_date        DATE,                               -- NULL = ongoing
    status          VARCHAR(20) DEFAULT 'active',       -- 'active', 'paused', 'cancelled', 'expired'
    payment_method  VARCHAR(20),
    created_at      TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_subscription_advertiser ON subscription(advertiser_id);
CREATE INDEX idx_subscription_status ON subscription(status);
```

### mosaic_snapshot

Pre-generated mosaic grid for a specific date + region. Created by nightly batch job.

```sql
CREATE TABLE mosaic_snapshot (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    calendar_entry_id   UUID NOT NULL REFERENCES calendar_entry(id),
    target_date         DATE NOT NULL,
    region_code         VARCHAR(20) NOT NULL,
    grid_data           JSONB NOT NULL,                   -- Full grid: [{x, y, color, blockId?}]
    theme_metadata      JSONB NOT NULL,                   -- {name, date, accent, accentSoft, sub}
    grid_cols           INT NOT NULL DEFAULT 56,
    grid_rows           INT NOT NULL DEFAULT 36,
    total_shape_tiles   INT NOT NULL,
    total_ad_tiles      INT NOT NULL,
    total_blocks        INT NOT NULL,
    fill_rate           DECIMAL(5,2),                     -- Percentage of shape filled by ads
    generated_at        TIMESTAMP DEFAULT now(),
    cdn_url             VARCHAR(500),                      -- CDN endpoint for this snapshot
    is_live             BOOLEAN DEFAULT false,             -- Becomes true at midnight target_date

    UNIQUE(target_date, region_code)
);

CREATE INDEX idx_snapshot_date_region ON mosaic_snapshot(target_date, region_code);
CREATE INDEX idx_snapshot_live ON mosaic_snapshot(is_live);
```

### block_placement

Individual block positions within a mosaic snapshot. Links advertisers to their position in the grid.

```sql
CREATE TABLE block_placement (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    snapshot_id     UUID NOT NULL REFERENCES mosaic_snapshot(id),
    advertiser_id   UUID REFERENCES advertiser(id),       -- NULL = house-grown tile
    block_x         INT NOT NULL,                          -- Top-left x position
    block_y         INT NOT NULL,                          -- Top-left y position
    block_size      INT NOT NULL DEFAULT 1,                -- 1, 2, 3, or 4
    tier            VARCHAR(20) NOT NULL,                   -- 'free', 'canvas', 'gallery', 'exhibition', 'house'
    color           VARCHAR(7) NOT NULL,                    -- Actual rendered color
    is_shape_area   BOOLEAN DEFAULT true,                   -- Inside the theme shape?
    placement_score DECIMAL(5,2),                           -- Color match quality (0-100)

    UNIQUE(snapshot_id, block_x, block_y)
);

CREATE INDEX idx_placement_snapshot ON block_placement(snapshot_id);
CREATE INDEX idx_placement_advertiser ON block_placement(advertiser_id);
```

### analytics_event

High-volume event tracking for views and clicks. Consider ClickHouse or BigQuery for production.

```sql
CREATE TABLE analytics_event (
    id              BIGSERIAL PRIMARY KEY,
    event_type      VARCHAR(10) NOT NULL,                 -- 'view', 'hover', 'click'
    snapshot_id     UUID NOT NULL,
    advertiser_id   UUID,
    block_id        UUID,
    user_ip_hash    VARCHAR(64),                           -- Hashed for privacy
    user_region     VARCHAR(20),
    user_agent      VARCHAR(500),
    referrer        VARCHAR(500),
    created_at      TIMESTAMP DEFAULT now()
);

-- Partition by month for manageability
-- CREATE TABLE analytics_event_2026_07 PARTITION OF analytics_event
--     FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');

CREATE INDEX idx_analytics_snapshot ON analytics_event(snapshot_id, created_at);
CREATE INDEX idx_analytics_advertiser ON analytics_event(advertiser_id, created_at);
```

## JSON Structures

### grid_data (mosaic_snapshot.grid_data)

```json
{
  "cells": [
    { "x": 0, "y": 0, "color": "#f5f0ea", "isShape": false },
    { "x": 15, "y": 10, "color": "#d64045", "isShape": true, "blockId": "uuid-1" },
    { "x": 15, "y": 11, "color": "#d84248", "isShape": true, "blockId": "uuid-1" }
  ]
}
```

### theme_metadata (mosaic_snapshot.theme_metadata)

```json
{
  "name": "Love Letters",
  "sub": "Valentine's Day",
  "date": "Feb 14",
  "accent": "#d64045",
  "accentSoft": "#fde8e8"
}
```

## Migration Notes

- Start with PostgreSQL for everything (Phase 1)
- Move analytics_event to ClickHouse when volume exceeds ~1M events/day
- Add Redis cache layer for mosaic_snapshot serving when traffic exceeds 10k concurrent
- CDN integration for pre-built JSON snapshots when going multi-region
