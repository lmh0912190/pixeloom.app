# DailyMosaic — Business Model & Go-to-Market

## Revenue Model: Block-based Subscription

Advertisers rent blocks of pixels measured in NxN squares. Pricing scales super-linearly because larger blocks provide disproportionately more visibility.

### Pricing Tiers

| Tier | Block Size | Pixels | Price | Placement | Features |
|------|-----------|--------|-------|-----------|----------|
| **Free** | 1×1 | 1 | $0 | Random within shape | Tooltip on hover, link to site |
| **Canvas** | 2×2 | 4 | $2/day | Color-matched placement | Click analytics |
| **Gallery** | 3×3 | 9 | $5/day | Shape-interior priority | Featured in brand list, visible brand mark |
| **Exhibition** | 4×4 | 16 | $12/day | Prime center placement | Logo visible at glance, sponsored theme option |

### Why Super-linear Pricing Works

A 4×4 block (16 pixels) costs $12/day, not $8 (16 × $0.50). This is justified because:
- Larger blocks are recognizable at a glance (logo/initial visible)
- Center placement = highest attention density
- Visual hierarchy means paid brands naturally stand out
- Scarcity: limited prime positions within each daily shape

### Additional Revenue Streams

- **Sponsored Theme Days**: Brands pay premium ($50-200/day) to have the daily theme relate to their industry (e.g., a travel brand sponsors an "airplane" shape day)
- **Gallery Archive**: Past daily mosaics become collectible/shareable digital art
- **API Access**: Let advertisers programmatically manage their blocks, check analytics

## Go-to-Market Strategy

### The Cold-Start Problem

Pixel advertising platforms face a chicken-and-egg problem: no traffic → no advertisers → no content → no traffic. Most Million Dollar Homepage clones died here.

### Solution: House-grown Tiles

Empty tile positions are filled with **default tiles** that have color tones matching the daily theme. This ensures the mosaic always looks complete and beautiful, regardless of advertiser count.

Three types of house-grown tiles:

1. **Color tiles** — Solid or gradient fills matching the target color at that grid position. Ensures shape recognition even at 0% fill.

2. **Content tiles** — Fun facts, inspirational quotes, mini artwork, or CTA messages ("Your website could be here"). Adds value for viewers while serving as natural advertising for the platform itself.

3. **Community tiles** — User-submitted artwork/images (free, non-commercial). Increases tile color diversity for better mosaic quality while building community engagement.

### Design Principle for House-grown Tiles

Tiles must be good enough that the mosaic looks complete, but clearly "placeholder" when zoomed in — creating natural urgency for advertisers to claim spots. The sweet spot: beautiful from afar, identifiable as open spots up close.

### Phased Launch

**Phase 1 — Seed (Month 1-2)**
- Build MVP with ~5 themes
- Offer free 1×1 blocks to first 500 registrants
- Target indie maker communities (Product Hunt, Indie Hackers, Hacker News)
- Goal: 200-500 free registrations to prove concept

**Phase 2 — Grow (Month 3-4)**
- Introduce paid tiers (Canvas, Gallery, Exhibition)
- Daily theme engine with 4+ themes
- Social sharing features (share today's mosaic)
- Goal: First paying customers, validate willingness to pay

**Phase 3 — Scale (Month 5+)**
- Regional themes, expanded shape library
- Sponsored theme days
- Analytics dashboard for advertisers
- Goal: Sustainable recurring revenue

### Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Too few advertisers | Mosaic looks empty | House-grown tiles solve completely |
| Too many free, few paid | No revenue | Cap free slots (e.g., 500 max), visual hierarchy makes paid attractive |
| Spam/scam registrations | Quality degradation | URL verification, thumbnail review, 1 free block per domain |
| Ad blockers | Reduced visibility | Content is art, not traditional ads — less likely to be blocked |
| Low return visits | No daily habit | Social sharing, email digest, theme calendar anticipation |

## SWOT Analysis

**Strengths**
- Novel concept combining art + advertising
- Daily theme creates habit loop for viewers
- Subscription model provides recurring revenue
- Low initial development cost
- House-grown tiles eliminate cold-start risk

**Weaknesses**
- Mosaic quality depends on advertiser thumbnail variety
- SEO backlink value for advertisers is low (Google recognizes paid links)
- No first-mover advantage comparable to Alex Tew's novelty

**Opportunities**
- Tie to events/holidays for viral moments
- NFT/collectible market for daily art archives
- Gamification (vote for themes, early registration perks)
- AI-powered theme generation scales content infinitely
- Brand partnerships for sponsored theme days

**Threats**
- Declining attention spans
- Competition from social media advertising with measurable ROI
- Ad blocker evolution
- Cultural sensitivity risks with regional themes
