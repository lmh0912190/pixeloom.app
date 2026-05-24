# DailyMosaic — Development Roadmap

## Phase 1: MVP — Prove the Concept (Week 1-6)

### Goal
Launch a working DailyMosaic with 3-5 themes, free registration, and basic interaction. Validate that people actually visit, explore, and sign up.

### Deliverables

**Week 1-2: Core Backend**
- [ ] Database schema (PostgreSQL): theme_template, theme_palette, region, calendar_entry, advertiser, mosaic_snapshot, block_placement
- [ ] Shape mask system: math-based masks for 5 initial shapes (heart, wave, butterfly, tree, star)
- [ ] Palette system: 2 palettes per shape (warm + cool)
- [ ] Bin-packing algorithm with mixed-size block support
- [ ] Nightly batch job: resolve theme → generate mosaic → save snapshot

**Week 3-4: Frontend**
- [ ] Next.js app with CSS Grid mosaic rendering
- [ ] Seamless tile grid (zero gap)
- [ ] Hover interaction: block highlighting, tooltip with brand info
- [ ] Click-through: open advertiser URL in new tab
- [ ] Theme display: title, date, accent colors
- [ ] Registration slide-out panel (form → save to DB)
- [ ] Responsive: desktop + mobile layouts

**Week 5-6: Launch Prep**
- [ ] Advertiser registration flow (URL + name + category → verify → approve)
- [ ] Seed 100-200 free registrations from indie communities
- [ ] Basic analytics: page views, unique visitors, click counts
- [ ] Deploy: Vercel (frontend) + Railway/Fly.io (backend) + Supabase (PostgreSQL)
- [ ] Product Hunt launch post + Hacker News Show HN

### Success Metrics
- 500+ unique visitors in first week
- 100+ free registrations in first month
- Average session > 30 seconds (people actually exploring, not bouncing)

## Phase 2: Daily Engine — Build the Habit (Week 7-14)

### Goal
Automate daily theme rotation, add regional awareness, introduce paid tiers.

### Deliverables

**Theme Engine**
- [ ] Calendar engine with 4-priority resolution (sponsored → regional → seasonal → universal)
- [ ] 20+ additional shapes (animals, nature, symbols)
- [ ] Seasonal auto-fill pools (spring/summer/autumn/winter per hemisphere)
- [ ] Region detection (IP → country → region group)
- [ ] Pre-generate mosaics for 3-5 initial regions (EAST_ASIA, WEST_EUROPE, NORTH_AMERICA)

**Monetization**
- [ ] Paid tier implementation: Canvas ($2/day), Gallery ($5/day), Exhibition ($12/day)
- [ ] Stripe integration for subscription billing
- [ ] Advertiser dashboard: view current placement, upcoming schedule, basic analytics
- [ ] Block size upgrade flow: free → paid seamless transition

**Engagement**
- [ ] Social sharing: "Share today's mosaic" with OG image generation
- [ ] Upcoming themes preview (next 7 days)
- [ ] Email digest: weekly highlights for registered viewers
- [ ] Gallery archive: browse past daily mosaics

### Success Metrics
- 3+ paid subscribers
- 500+ free registrations
- 30%+ return visitor rate (daily habit forming)
- Social shares generating >10% of new traffic

## Phase 3: Scale — Grow Revenue (Week 15-26)

### Goal
Expand to all regions, introduce sponsored themes, optimize for advertiser ROI.

### Deliverables

**Content Scale**
- [ ] 80-100 shape templates (math + SVG import pipeline)
- [ ] All 12 region groups active with localized calendars
- [ ] SVG import tool: Figma/Illustrator → mask conversion
- [ ] AI-assisted shape generation pipeline (generate → review → approve)
- [ ] Community theme voting system

**Revenue Features**
- [ ] Sponsored theme days: brands pay for custom daily theme
- [ ] Analytics dashboard v2: impressions, clicks, CTR, geographic breakdown
- [ ] Position bidding: premium pricing for center-of-shape placement
- [ ] API access for programmatic block management

**Performance**
- [ ] Migrate mosaic serving to CDN (CloudFront/Cloudflare)
- [ ] Canvas-based rendering for better performance at scale
- [ ] ClickHouse for analytics event storage
- [ ] Redis caching for mosaic snapshot serving

**Growth**
- [ ] SEO: daily-changing content = fresh crawl target
- [ ] Partnerships: design communities, startup directories
- [ ] Referral program: existing advertisers invite others for extended free tier
- [ ] Embeddable widget: "Featured on DailyMosaic" badge for advertiser sites

### Success Metrics
- $1,000+ MRR
- 2,000+ registered websites
- 50,000+ monthly unique visitors
- 5+ sponsored theme days sold

## Phase 4: Mature — Platform Effects (Month 7+)

### Goal
Transform from a novel product into a sustainable platform with network effects.

### Potential Features
- NFT/collectible daily mosaic archive
- Advertiser-created custom shapes (community marketplace)
- Real-time mosaic updates (new registrations appear immediately)
- Multi-language support for UI
- White-label: themed mosaic pages for events/conferences
- API marketplace: let developers build on top of mosaic data

## Technology Decisions Log

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Frontend framework | Next.js (React) | SSR for SEO, fast iteration, Vercel deployment |
| Backend language | Java (Spring Boot) or Node.js | Hung's expertise in Java; Node.js for faster MVP |
| Database | PostgreSQL | Relational model fits well, JSON support for grid data |
| Mosaic rendering (MVP) | CSS Grid | Simple, DOM-based hover/click |
| Mosaic rendering (scale) | HTML Canvas | Performance at 2000+ tiles |
| Batch scheduling | Spring @Scheduled or node-cron | Nightly mosaic generation |
| CDN | Cloudflare or CloudFront | Global mosaic delivery |
| Analytics | ClickHouse | High-volume event ingestion |
| Payments | Stripe | Subscription billing |
| Deployment (MVP) | Vercel + Railway | Fast, affordable |
| Deployment (scale) | AWS / GCP | Full control, multi-region |

## Prototype Reference

Current prototype (v4) implements:
- Seamless 56×36 mosaic grid with zero gaps
- 4 themes with mathematical masks (heart, wave, butterfly, tree)
- Mixed-size blocks (1×1 to 4×4) with bin-packing placement
- Block-level hover highlighting with tooltips
- Art-first layout with floating nav, gallery aesthetics
- Slide-out registration panel with tier pricing
- Advertiser count slider for fill-rate simulation

Prototype file: `daily-mosaic-v4.jsx` (React component)
