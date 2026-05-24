# DailyMosaic — Content Strategy & Theme Calendar

## Core Challenge

A global audience means no single cultural calendar works everywhere. Vietnam's Liberation Day (30/4) is irrelevant in Europe; Christmas isn't universally celebrated; even "seasons" flip between hemispheres.

## Solution: 3-Layer Theme System

### Layer 1 — Universal (~60% of days)

Themes that work for any human, anywhere. No cultural, religious, or political association.

**Categories:**
- **Nature**: cherry blossom, autumn leaf, snowflake, sun, ocean wave, mountain, rainbow, rain
- **Animals**: cat, dog, dolphin, butterfly, turtle, bird, whale, owl, penguin
- **Symbols**: heart, star, music note, book, peace sign, globe, lightbulb, infinity
- **Abstract**: spiral, fractal, mandala, geometric pattern, wave form, yin-yang
- **Concepts**: tree of life, hot air balloon, compass, anchor, crown, diamond

**Global events (date-fixed):**
- Jan 1: New Year (fireworks shape)
- Mar 8: International Women's Day
- Apr 22: Earth Day (globe)
- Jun 5: World Environment Day
- Jun 8: World Oceans Day (wave)
- Oct 31: Halloween (pumpkin — widely recognized globally)
- Dec 31: New Year's Eve

Target: 80-100 universal shapes with 3-5 palette variants each = 300-400 combinations.

### Layer 2 — Localized (~30% of days)

Region-specific themes served based on user's detected location (IP → timezone → browser locale).

**Region groups (~12 groups instead of 200 countries):**

| Region Code | Countries | Key Dates |
|-------------|-----------|-----------|
| `EAST_ASIA` | VN, TH, MY, PH, ID, SG | Tết, Songkran, Hari Raya, Mid-Autumn |
| `NE_ASIA` | JP, KR, TW, CN, HK | Lunar New Year, Tanabata, Chuseok |
| `SOUTH_ASIA` | IN, BD, PK, LK, NP | Diwali, Holi, Eid |
| `WEST_EUROPE` | UK, FR, DE, NL, ES, IT, PT | Christmas, Easter, Carnival, Bastille Day |
| `EAST_EUROPE` | PL, CZ, RO, HU, UA, BG | Orthodox holidays, regional festivals |
| `NORTH_AMERICA` | US, CA | Thanksgiving, July 4th, Canada Day |
| `LATIN_AMERICA` | BR, MX, AR, CO, CL, PE | Día de los Muertos, Carnival |
| `MIDDLE_EAST` | SA, AE, EG, TR, IR | Ramadan, Eid, Nowruz |
| `OCEANIA` | AU, NZ | ANZAC Day, Australia Day |
| `AFRICA` | NG, ZA, KE, GH, ET | Africa Day, regional festivals |
| `NORDIC` | SE, NO, DK, FI, IS | Midsummer, Lucia |
| `CIS` | RU, KZ, UZ, BY | Maslenitsa, Navruz |

**Same-day, different-theme example (February 14):**
- `WEST_EUROPE`, `NORTH_AMERICA`, `EAST_ASIA`: Valentine's Day → Heart
- `SOUTH_ASIA`: Basant Panchami (in some years) → Spring flowers, or Valentine fallback
- `MIDDLE_EAST`: No Valentine → Seasonal winter theme or universal fallback

**Conflict resolution:**
When a date has both a regional holiday and a universal event, regional wins (it's more relevant to that audience). Sponsored theme always wins over both.

### Layer 3 — Trending/Community (~10% of days)

- **Community vote**: Users propose and vote on next week's theme
- **Viral events**: Solar eclipse, World Cup final, major movie release → admin-triggered special theme
- **Sponsored themes**: Brands pay for a custom theme day (their industry-related shape)

## Themes to Avoid

- **National politics**: Independence days, military victories, national heroes (always divisive from outside)
- **Religious specifics**: Cross, crescent, menorah as primary shape (localized tier can reference festivals without using religious symbols directly)
- **Copyrighted characters**: Disney, Marvel, anime characters, sports logos
- **Controversial figures**: Any real person as shape
- **Anything interpretable as supporting/opposing a political position**

Safe alternative: Instead of a Vietnamese flag for 30/4, use a "spring/renewal" theme localized to `EAST_ASIA_VN`. Instead of a cross for Easter, use "spring eggs" or "butterfly" (metamorphosis/renewal).

## Shape Library Architecture

### Shape Types

**1. Mathematical shapes (code-defined)**
```
mask(x, y) → boolean
```
Resolution-independent, parameterizable. Heart, star, circle, wave, spiral, infinity, diamond. ~30-40 shapes. Easiest to create and maintain.

**2. SVG path imports (design-defined)**
Designers create shapes in Figma/Illustrator → export SVG path → rasterize to grid mask. Any complexity: country outlines, animal silhouettes, complex symbols. Primary source for regional and specialized themes.

**3. AI-generated silhouettes**
Image generation → black/white silhouette → threshold to mask. Infinite scale, requires human review. Good for community-suggested themes.

### Palette System

Each shape template has 3-5 palette variants:

| Palette | Use Case | Example Colors |
|---------|----------|----------------|
| Warm | Energy, celebration, passion | Reds, oranges, ambers |
| Cool | Calm, ocean, winter | Blues, teals, cyans |
| Earthy | Nature, autumn, grounding | Browns, greens, olive |
| Vibrant | Festive, playful, summer | Mixed saturated colors |
| Pastel | Soft, spring, gentle | Light pinks, lavenders, mint |

Canvas (background) tiles always use warm neutral tones (cream, beige, off-white) regardless of shape palette — this creates consistent contrast and a "gallery" feel.

## Content Pipeline

### Annual Planning Cycle

**Q4 (for next year):**
- Review regional holiday calendar for all 12 regions
- Commission/create new SVG shapes for regional themes
- Finalize sponsored theme partnerships
- Pre-populate `calendar_entry` table for fixed dates

**Monthly:**
- Verify upcoming regional themes for accuracy
- Review community-submitted themes for next month
- Refresh universal pool rotation (no repeats within 30 days)

**Nightly (automated):**
- Resolve theme for each region for tomorrow
- Run mosaic generator with current advertiser pool
- Push pre-built snapshots to CDN
- Notify advertisers of their placement in tomorrow's art

### Content Volume Planning

| Content Type | Count Needed | Creation Method |
|-------------|-------------|-----------------|
| Universal shapes | 80-100 | Math + SVG import |
| Regional shapes | 50-80 (5-7 per region) | SVG import |
| Palette variants | 3-5 per shape | Algorithm + designer review |
| Total combinations | 400-900 | Sufficient for 2+ years |

Year 2+ can reuse shapes with new palettes — viewers won't notice/care since the advertiser tiles change the composition fundamentally.
