-- ============================================================
-- DailyMosaic — Initial Schema
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- theme_template
-- ============================================================
CREATE TABLE IF NOT EXISTS theme_template (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    shape_type      VARCHAR(20) NOT NULL CHECK (shape_type IN ('math', 'svg_path', 'raster')),
    mask_definition TEXT NOT NULL,
    category        VARCHAR(30) NOT NULL CHECK (category IN ('universal', 'seasonal', 'regional', 'community')),
    tags            TEXT[] DEFAULT '{}',
    season          VARCHAR(10) CHECK (season IN ('spring', 'summer', 'autumn', 'winter')),
    hemisphere      VARCHAR(10) CHECK (hemisphere IN ('north', 'south', 'both')),
    difficulty      VARCHAR(10) DEFAULT 'standard' CHECK (difficulty IN ('simple', 'standard', 'complex')),
    grid_cols       INT NOT NULL DEFAULT 56,
    grid_rows       INT NOT NULL DEFAULT 36,
    preview_url     VARCHAR(500),
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_template_category ON theme_template(category);
CREATE INDEX idx_template_season ON theme_template(season, hemisphere);

-- ============================================================
-- theme_palette
-- ============================================================
CREATE TABLE IF NOT EXISTS theme_palette (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id     UUID NOT NULL REFERENCES theme_template(id) ON DELETE CASCADE,
    name            VARCHAR(50) NOT NULL,
    mood            VARCHAR(20) CHECK (mood IN ('warm', 'cool', 'earthy', 'vibrant', 'pastel')),
    shape_colors    TEXT[] NOT NULL,
    canvas_colors   TEXT[] NOT NULL,
    accent_color    VARCHAR(7) NOT NULL,
    accent_soft     VARCHAR(7) NOT NULL,
    is_default      BOOLEAN DEFAULT false,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_palette_template ON theme_palette(template_id);

-- ============================================================
-- region
-- ============================================================
CREATE TABLE IF NOT EXISTS region (
    code            VARCHAR(20) PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    hemisphere      VARCHAR(10) NOT NULL CHECK (hemisphere IN ('north', 'south', 'both')),
    timezone_min    INT NOT NULL,
    timezone_max    INT NOT NULL,
    countries       TEXT[] NOT NULL,
    locale_patterns TEXT[] DEFAULT '{}',
    is_active       BOOLEAN DEFAULT true
);

-- ============================================================
-- calendar_entry
-- ============================================================
CREATE TABLE IF NOT EXISTS calendar_entry (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_date     DATE NOT NULL,
    region_code     VARCHAR(20) NOT NULL REFERENCES region(code),
    template_id     UUID NOT NULL REFERENCES theme_template(id),
    palette_id      UUID REFERENCES theme_palette(id),
    priority        INT NOT NULL DEFAULT 100,
    source          VARCHAR(20) NOT NULL CHECK (source IN ('sponsored', 'regional_holiday', 'seasonal', 'universal', 'community')),
    is_sponsored    BOOLEAN DEFAULT false,
    sponsor_name    VARCHAR(100),
    title_override  VARCHAR(100),
    sub_override    VARCHAR(200),
    created_by      VARCHAR(50) DEFAULT 'system',
    created_at      TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(target_date, region_code, source)
);

CREATE INDEX idx_calendar_date_region ON calendar_entry(target_date, region_code);
CREATE INDEX idx_calendar_source ON calendar_entry(source);

-- ============================================================
-- advertiser
-- ============================================================
CREATE TABLE IF NOT EXISTS advertiser (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    url             VARCHAR(500) NOT NULL,
    domain          VARCHAR(200) NOT NULL UNIQUE,
    thumbnail_url   VARCHAR(500),
    dominant_color  VARCHAR(7) DEFAULT '#888888',
    category        VARCHAR(50),
    tier            VARCHAR(20) NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'canvas', 'gallery', 'exhibition')),
    block_size      INT NOT NULL DEFAULT 1 CHECK (block_size IN (1, 2, 3, 4)),
    target_regions  TEXT[] DEFAULT '{}',
    is_active       BOOLEAN DEFAULT true,
    is_verified     BOOLEAN DEFAULT false,
    registered_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_advertiser_tier ON advertiser(tier);
CREATE INDEX idx_advertiser_active ON advertiser(is_active);

-- ============================================================
-- subscription
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id   UUID NOT NULL REFERENCES advertiser(id) ON DELETE CASCADE,
    tier            VARCHAR(20) NOT NULL,
    block_size      INT NOT NULL,
    price_per_day   DECIMAL(10,2) NOT NULL,
    start_date      DATE NOT NULL,
    end_date        DATE,
    status          VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled', 'expired')),
    payment_method  VARCHAR(20),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscription_advertiser ON subscription(advertiser_id);
CREATE INDEX idx_subscription_status ON subscription(status);

-- ============================================================
-- mosaic_snapshot
-- ============================================================
CREATE TABLE IF NOT EXISTS mosaic_snapshot (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    calendar_entry_id   UUID REFERENCES calendar_entry(id),
    target_date         DATE NOT NULL,
    region_code         VARCHAR(20) NOT NULL,
    grid_data           JSONB NOT NULL,
    theme_metadata      JSONB NOT NULL,
    grid_cols           INT NOT NULL DEFAULT 56,
    grid_rows           INT NOT NULL DEFAULT 36,
    total_shape_tiles   INT NOT NULL DEFAULT 0,
    total_ad_tiles      INT NOT NULL DEFAULT 0,
    total_blocks        INT NOT NULL DEFAULT 0,
    fill_rate           DECIMAL(5,2) DEFAULT 0,
    generated_at        TIMESTAMPTZ DEFAULT NOW(),
    cdn_url             VARCHAR(500),
    is_live             BOOLEAN DEFAULT false,

    UNIQUE(target_date, region_code)
);

CREATE INDEX idx_snapshot_date_region ON mosaic_snapshot(target_date, region_code);
CREATE INDEX idx_snapshot_live ON mosaic_snapshot(is_live);

-- ============================================================
-- block_placement
-- ============================================================
CREATE TABLE IF NOT EXISTS block_placement (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    snapshot_id     UUID NOT NULL REFERENCES mosaic_snapshot(id) ON DELETE CASCADE,
    advertiser_id   UUID REFERENCES advertiser(id),
    block_x         INT NOT NULL,
    block_y         INT NOT NULL,
    block_size      INT NOT NULL DEFAULT 1,
    tier            VARCHAR(20) NOT NULL,
    color           VARCHAR(7) NOT NULL,
    is_shape_area   BOOLEAN DEFAULT true,
    placement_score DECIMAL(5,2),

    UNIQUE(snapshot_id, block_x, block_y)
);

CREATE INDEX idx_placement_snapshot ON block_placement(snapshot_id);
CREATE INDEX idx_placement_advertiser ON block_placement(advertiser_id);

-- ============================================================
-- analytics_event
-- ============================================================
CREATE TABLE IF NOT EXISTS analytics_event (
    id              BIGSERIAL PRIMARY KEY,
    event_type      VARCHAR(10) NOT NULL CHECK (event_type IN ('view', 'hover', 'click')),
    snapshot_id     UUID NOT NULL,
    advertiser_id   UUID,
    block_id        UUID,
    user_ip_hash    VARCHAR(64),
    user_region     VARCHAR(20),
    user_agent      VARCHAR(500),
    referrer        VARCHAR(500),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_analytics_snapshot ON analytics_event(snapshot_id, created_at);
CREATE INDEX idx_analytics_advertiser ON analytics_event(advertiser_id, created_at);

-- ============================================================
-- SEED: Regions
-- ============================================================
INSERT INTO region (code, name, hemisphere, timezone_min, timezone_max, countries, locale_patterns) VALUES
  ('EAST_ASIA',     'East & Southeast Asia',  'north',  7,  9,  ARRAY['VN','TH','MY','PH','ID','SG','MM','KH','LA'], ARRAY['vi','th','ms','fil','id']),
  ('NE_ASIA',       'Northeast Asia',          'north',  8,  9,  ARRAY['JP','KR','TW','CN','HK','MO'],                ARRAY['ja','ko','zh']),
  ('SOUTH_ASIA',    'South Asia',              'north',  5,  6,  ARRAY['IN','BD','PK','LK','NP','BT'],                ARRAY['hi','bn','ta','ur']),
  ('WEST_EUROPE',   'Western Europe',          'north',  0,  2,  ARRAY['GB','FR','DE','NL','ES','IT','PT','BE','CH','AT','IE'], ARRAY['fr','de','es','it','nl','pt']),
  ('EAST_EUROPE',   'Eastern Europe',          'north',  2,  3,  ARRAY['PL','CZ','RO','HU','UA','BG','HR','SK','SI'], ARRAY['pl','cs','ro','hu','uk','bg']),
  ('NORTH_AMERICA', 'North America',           'north', -8, -5,  ARRAY['US','CA'],                                    ARRAY['en']),
  ('LATIN_AMERICA', 'Latin America',           'south', -5, -3,  ARRAY['BR','MX','AR','CO','CL','PE','EC','VE'],      ARRAY['pt','es']),
  ('MIDDLE_EAST',   'Middle East',             'north',  3,  4,  ARRAY['SA','AE','EG','TR','IR','IQ','JO','LB'],      ARRAY['ar','tr','fa']),
  ('OCEANIA',       'Oceania',                 'south',  8, 12,  ARRAY['AU','NZ','FJ'],                               ARRAY['en']),
  ('AFRICA',        'Africa',                  'both',  -1,  3,  ARRAY['NG','ZA','KE','GH','ET','TZ'],                ARRAY['sw','yo','am']),
  ('NORDIC',        'Nordic',                  'north',  1,  2,  ARRAY['SE','NO','DK','FI','IS'],                     ARRAY['sv','no','da','fi','is']),
  ('CIS',           'CIS',                     'north',  3,  6,  ARRAY['RU','KZ','UZ','BY','GE','AM','AZ'],           ARRAY['ru','kk','uz','be']),
  ('GLOBAL',        'Global Fallback',         'both',  -12, 14, ARRAY[]::TEXT[],                                     ARRAY[]::TEXT[])
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- SEED: Theme Templates (5 initial shapes)
-- ============================================================
INSERT INTO theme_template (name, slug, shape_type, mask_definition, category, tags, difficulty) VALUES
  (
    'Love Letters', 'heart', 'math',
    'const nx=(x-cols/2)/(cols*0.27);const ny=(y-rows*0.36)/(rows*0.31);return Math.pow(nx*nx+ny*ny-1,3)-nx*nx*ny*ny*ny<=0;',
    'universal', ARRAY['love','heart','valentine'], 'simple'
  ),
  (
    'Ocean Wave', 'wave', 'math',
    'const w1=Math.sin(x*0.2)*5;const w2=Math.sin(x*0.12+2)*3.5;const w3=Math.sin(x*0.32+1)*2;const center=rows*0.5+w1+w2;return Math.abs(y-center)<=5.5+w3;',
    'universal', ARRAY['ocean','wave','water','nature'], 'simple'
  ),
  (
    'Butterfly', 'butterfly', 'math',
    'const cx=cols/2,cy=rows/2;const dx=x-cx,dy=y-cy;const angle=Math.atan2(dy,dx);const dist=Math.sqrt(dx*dx*0.65+dy*dy);const wing=11+7*Math.sin(2*angle)+2.5*Math.cos(4*angle);const body=Math.abs(dx)<=1.2&&Math.abs(dy)<=13;return(dist<=wing&&dist>2.5)||body;',
    'universal', ARRAY['butterfly','nature','spring'], 'standard'
  ),
  (
    'Christmas Tree', 'christmas-tree', 'math',
    'const cx=cols/2;if(y>=2&&y<=4&&Math.abs(x-cx)<=1.5)return true;if(y>=5&&y<=29){const p=(y-5)/24;const hw=2+p*20+Math.sin(y*1.1)*0.9;return x>=cx-hw&&x<=cx+hw;}return y>=30&&y<=34&&Math.abs(x-cx)<=3;',
    'universal', ARRAY['christmas','tree','winter','holiday'], 'standard'
  ),
  (
    'Star', 'star', 'math',
    'const cx=cols/2,cy=rows/2;const dx=x-cx,dy=y-cy;const angle=Math.atan2(dy,dx);const dist=Math.sqrt(dx*dx+dy*dy);const r=10+5*Math.cos(5*angle);return dist<=r*0.7;',
    'universal', ARRAY['star','night','celestial'], 'simple'
  )
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- SEED: Theme Palettes
-- ============================================================
INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Warm Reds',
  'warm',
  ARRAY['#d64045','#e84855','#c1292e','#ef5b5b','#b91c1c','#dc2626','#e11d48','#be123c','#f43f5e','#d64c4c','#c53030','#a12020'],
  ARRAY['#f5f0ea','#f0ebe4','#ede8e0','#e8e2d8','#f2ece5','#efe9e2','#ead9ca','#f8f4ef','#f6f1eb','#f1ece5','#eee8e0','#f3ede6'],
  '#d64045',
  '#fde8e8',
  true
FROM theme_template t WHERE t.slug = 'heart';

INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Cool Blues',
  'cool',
  ARRAY['#1e40af','#2563eb','#1d4ed8','#3b82f6','#60a5fa','#1e3a8a','#2c4fa3','#4c68c8','#5b7fd4','#1a3a8a','#2d5eb8','#3868c8'],
  ARRAY['#f5f0ea','#f0ebe4','#ede8e0','#e8e2d8','#f2ece5','#efe9e2','#ead9ca','#f8f4ef','#f6f1eb','#f1ece5','#eee8e0','#f3ede6'],
  '#2563eb',
  '#dbeafe',
  false
FROM theme_template t WHERE t.slug = 'wave';

INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Ocean Teals',
  'cool',
  ARRAY['#0d9488','#14b8a6','#0f766e','#2dd4bf','#06b6d4','#0891b2','#0e7490','#0c7d73','#118c84','#107a72','#0f8080','#0a7a7a'],
  ARRAY['#f5f0ea','#f0ebe4','#ede8e0','#e8e2d8','#f2ece5','#efe9e2','#ead9ca','#f8f4ef','#f6f1eb','#f1ece5','#eee8e0','#f3ede6'],
  '#0d9488',
  '#ccfbf1',
  true
FROM theme_template t WHERE t.slug = 'wave';

INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Spring Pastels',
  'pastel',
  ARRAY['#f472b6','#fb7185','#a78bfa','#818cf8','#38bdf8','#4ade80','#facc15','#fb923c','#e879f9','#c084fc','#67e8f9','#86efac'],
  ARRAY['#f5f0ea','#f0ebe4','#ede8e0','#e8e2d8','#f2ece5','#efe9e2','#ead9ca','#f8f4ef','#f6f1eb','#f1ece5','#eee8e0','#f3ede6'],
  '#f472b6',
  '#fce7f3',
  true
FROM theme_template t WHERE t.slug = 'butterfly';

INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Winter Greens',
  'earthy',
  ARRAY['#15803d','#16a34a','#166534','#22c55e','#4ade80','#14532d','#1a7540','#1f8a4a','#2d9e5e','#186a38','#1c7c42','#208048'],
  ARRAY['#f5f0ea','#f0ebe4','#ede8e0','#e8e2d8','#f2ece5','#efe9e2','#ead9ca','#f8f4ef','#f6f1eb','#f1ece5','#eee8e0','#f3ede6'],
  '#16a34a',
  '#dcfce7',
  true
FROM theme_template t WHERE t.slug = 'christmas-tree';

INSERT INTO theme_palette (template_id, name, mood, shape_colors, canvas_colors, accent_color, accent_soft, is_default)
SELECT
  t.id,
  'Golden Night',
  'vibrant',
  ARRAY['#f59e0b','#d97706','#b45309','#fbbf24','#fcd34d','#92400e','#a85c20','#c07030','#d48040','#b86820','#c87030','#d88040'],
  ARRAY['#1a1a2e','#16213e','#0f3460','#1a1a35','#15173a','#12163a','#181830','#1c1c3c','#141428','#111130','#131335','#141438'],
  '#f59e0b',
  '#fef3c7',
  true
FROM theme_template t WHERE t.slug = 'star';
