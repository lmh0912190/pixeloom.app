# DailyMosaic — UI/UX Design

## Design Philosophy

**Art first, commerce discovered.**

When a user lands on DailyMosaic, they should feel like they've walked into a digital art gallery — not an advertising platform. The mosaic artwork is the entire experience. Commercial elements (pricing, registration, brand listings) are accessible but never intrusive.

The design draws from gallery/museum aesthetics: warm neutral backgrounds, editorial typography, minimal chrome, generous whitespace around the artwork.

## Layout Architecture

### Above the Fold (100vh)

The mosaic occupies nearly the entire viewport. Supporting UI elements float over the canvas with minimal opacity:

```
┌──────────────────────────────────────────────┐
│  [daily·mosaic]  ❤️ 🌊 🦋 🎄               │  ← Floating pill nav (center-top)
│                                              │
│  Feb 14 — Today's Canvas                    │  ← Theme title (top-left float)
│  Love Letters                                │
│  Valentine's Day                 ● Live      │  ← Live badge (top-right float)
│                                              │
│  ┌──────────────────────────────────────┐    │
│  │                                      │    │
│  │          M O S A I C                 │    │
│  │        (full-bleed grid,             │    │
│  │         seamless tiles,              │    │
│  │         56×36 = 2,016 pixels)        │    │
│  │                                      │    │
│  └──────────────────────────────────────┘    │
│                                              │
│  ═══ ticker: stats scrolling ══════════      │  ← Gallery-style scrolling text
│                                              │
│  [legend]              [Claim your spot →]   │  ← Minimal bottom bar
└──────────────────────────────────────────────┘
```

### Below the Fold (on scroll)

Only revealed on scroll — never competes with the mosaic:
- "How It Works" section (3 steps)
- Featured brands carousel
- Theme calendar preview (upcoming 7 days)
- Footer

## Mosaic Grid Specifications

### Grid Dimensions
- **Columns**: 56
- **Rows**: 36
- **Total cells**: 2,016
- **Max width**: 1400px (centered)
- **Cell aspect ratio**: 1:1 (square)
- **Gap**: 0px (seamless — no pixel gaps between tiles)

### Seamless Design Rationale

Zero gap between tiles is critical for the mosaic illusion:
- From a distance: tiles merge into a recognizable shape (heart, butterfly, etc.)
- Up close: individual tiles become distinguishable through color boundaries
- This creates the "aha moment" — the transition from seeing art to discovering individual websites

No outlines, no borders, no visual separators between tiles in resting state.

### Tile Rendering

**Shape tiles (inside the theme shape):**
- Colors drawn from `theme_palette.shape_colors` (12-15 warm/vivid tones)
- House-grown tiles get slight per-tile color variation for organic feel
- Advertiser tiles use the advertiser's `dominant_color`

**Canvas tiles (outside the theme shape):**
- Colors drawn from `theme_palette.canvas_colors` (warm neutrals: cream, beige, off-white)
- Always warm neutral tones regardless of theme — creates consistent "gallery" backdrop
- Subtle radial gradient per tile for depth (barely perceptible)

### Block Sizes & Visibility

| Block | Grid cells | Visual at rest | Visual on hover |
|-------|-----------|----------------|-----------------|
| 1×1 (Free) | 1 | Single colored pixel, indistinguishable from house-grown | Scale 1.8×, tooltip appears |
| 2×2 (Canvas) | 4 | Subtle color cluster, no label | Scale 2.4×, tooltip with brand info |
| 3×3 (Gallery) | 9 | Visible brand initial (2 chars, 30% opacity) | Scale 2.8×, full tooltip |
| 4×4 (Exhibition) | 16 | Visible brand initial (3 chars, 35% opacity) | Scale 2.8×, prominent tooltip |

**Block labels at rest**: Only 3×3 and 4×4 blocks show faint text initials overlaid on their tiles. Text uses the advertiser's color lightened, at very low opacity — enough to sense a pattern when looking closely, but invisible from normal viewing distance. This preserves mosaic integrity while giving premium tiers visibility.

## Interaction Design

### Hover Behavior

**On any tile within an advertiser block:**
1. Entire block highlights (brightness +25%, subtle white outline)
2. Rest of mosaic dims slightly (opacity 0.85) — spotlight effect
3. Tooltip appears near cursor with:
   - Brand icon (colored square with initial)
   - Brand name + URL
   - Category tag + daily view count
   - Tier badge (e.g., "3×3 Gallery")
   - "Visit site →" CTA

**On a house-grown shape tile:**
1. Tile scales slightly (1.3×)
2. Tooltip: "An open canvas — this tile is waiting for a story. Your website could live here."
3. Cursor changes to crosshair

**On a canvas tile (outside shape):**
- No interaction (cursor: default)
- No tooltip
- These tiles are structural background, not interactive

### Click Behavior

- **Advertiser tile**: Opens advertiser URL in new tab, fires `click` analytics event
- **House-grown tile**: Opens slide-out registration panel
- **Canvas tile**: No action

### Slide-out Registration Panel

Triggered by clicking any open spot or the bottom CTA button. Slides in from the right, overlaying the mosaic with a dim backdrop.

Content:
- Headline: "From a single pixel to a statement"
- 4 pricing cards (Free → Exhibition), stacked vertically
- Each card shows: tier name, block size, price, feature list, CTA button
- Gallery tier highlighted as "recommended" (uses accent color)

Panel width: 400px max, 90vw on mobile. Dismissible via × button or backdrop click.

## Navigation

### Floating Pill Nav (Fixed Top-Center)

Minimal navigation that stays visible but doesn't dominate:
- Logo: "daily*mosaic*" in serif + italic accent
- Theme selector: 4 small circular buttons with emoji icons
- No hamburger menu, no links in nav — keeps focus on art

### Theme Switching

Clicking a theme button in the nav:
- Smoothly transitions the entire mosaic (background colors, shape, tile colors)
- Updates theme title, accent color, ticker text
- In production: would fetch the actual pre-built mosaic for that theme
- In prototype: regenerates grid client-side

## Typography

**Headings**: Newsreader (or Instrument Serif) — editorial, art-gallery feel
- Theme name: 36px, weight 300, tight letter-spacing
- Section headings: 26-28px, weight 300

**Body**: DM Sans — clean, modern sans-serif
- Navigation: 12-13px, weight 500
- Labels/tags: 10-11px, weight 600, uppercase, wide letter-spacing
- Tooltips: 11-14px, weight 400-700
- Ticker: 11px, weight 400

**Accent text**: Theme name and key words in italic serif + theme accent color

## Color System

### Base Palette (constant)
- Page background: `#f5f0ea` (warm cream)
- Card background: `#ffffff`
- Primary text: `#1a1a1a`
- Secondary text: `#888888`
- Tertiary text: `#aaaaaa` / `#bbbbbb`
- Border: `rgba(0,0,0,0.05)` to `rgba(0,0,0,0.08)`

### Theme-dependent Colors
Each theme provides:
- `accent`: Primary brand color for CTAs, links, highlights
- `accentSoft`: Light background tint for selected states
- `shape_colors[]`: 12-15 colors for mosaic shape tiles
- `canvas_colors[]`: 12-15 warm neutral tones for background tiles

### Dark Mode Consideration
For Phase 1, light mode only (gallery aesthetic works best in light).
Phase 2: Consider dark mode where canvas tiles become dark grays and shape tiles remain vivid — could look stunning but needs separate palette testing.

## Responsive Behavior

### Desktop (1200px+)
Full 56-column grid, floating nav, all interactions active.

### Tablet (768-1199px)
Reduce to 42-column grid, theme title smaller, tooltip repositioning.

### Mobile (< 768px)
Reduce to 28-column grid (fewer, larger tiles). Touch-hold replaces hover for tooltips. Bottom sheet replaces slide-out panel for registration. Ticker becomes static stats bar.

## Animation

All animations are subtle and purposeful — never decorative:
- **Page load**: Mosaic fades up (0.8s ease)
- **Theme switch**: Cross-fade (0.6s)
- **Tile hover**: Scale with spring easing (0.2s cubic-bezier)
- **Tooltip**: Fade in (0.15s)
- **Ticker**: Continuous scroll (35s linear infinite)
- **Live badge**: Gentle pulse (2s infinite)

No particle effects, no parallax, no scroll animations. The mosaic itself is the visual interest.
