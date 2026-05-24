# DailyMosaic — Technical Specifications

## 1. Bin-Packing Algorithm

### Problem Statement

Given:
- A boolean mask `mask[ROWS][COLS]` defining the shape area
- A list of advertiser blocks with varying sizes (1×1, 2×2, 3×3, 4×4)
- Each block has a `dominant_color` extracted from its thumbnail

Place all blocks within the shape area such that:
1. Large blocks are placed in the shape interior (not touching edges)
2. Blocks are color-matched to the target palette for best mosaic quality
3. No overlaps
4. Remaining shape pixels are filled with house-grown tiles

### Algorithm: Greedy Interior-First Placement

```
function binPackBlocks(mask, advertisers, palette):
    occupied[ROWS][COLS] = false
    placements = []

    # Sort advertisers by size DESC (large first)
    sorted = advertisers.sortBy(a => -a.block_size)

    # Pre-compute target colors for each grid position
    targetColors[ROWS][COLS] = computeTargetColors(mask, palette)

    # Pre-compute interior depth map
    # depth[y][x] = minimum distance to nearest non-shape pixel
    depth = computeDepthMap(mask)

    for each advertiser in sorted:
        size = advertiser.block_size
        bestPos = null
        bestScore = -Infinity

        # Candidate positions: all (x,y) where size×size block fits
        for y in 0..ROWS-size:
            for x in 0..COLS-size:
                if not canPlace(x, y, size, mask, occupied):
                    continue

                # Score = interior depth + color match
                minDepth = min(depth[y+dy][x+dx] for dy,dx in 0..size)

                # Large blocks require deeper interior placement
                if size >= 3 and minDepth < 2:
                    continue  # Too close to edge
                if size >= 2 and minDepth < 1:
                    continue

                # Color match: how well does advertiser's color fit here?
                avgTarget = averageColor(
                    targetColors[y+dy][x+dx] for dy,dx in 0..size
                )
                colorScore = 1 - colorDistance(advertiser.dominant_color, avgTarget)

                # Combined score (depth weighted more for large blocks)
                score = minDepth * (size * 0.5) + colorScore * 10

                if score > bestScore:
                    bestScore = score
                    bestPos = (x, y)

        if bestPos:
            place(bestPos.x, bestPos.y, size, advertiser, occupied, placements)

    # Fill remaining shape pixels with house-grown tiles
    for y in 0..ROWS:
        for x in 0..COLS:
            if mask[y][x] and not occupied[y][x]:
                color = findClosestPaletteColor(targetColors[y][x], palette.shape_colors)
                placements.add(HouseGrownTile(x, y, color))

    return placements
```

### Helper: canPlace

```
function canPlace(x, y, size, mask, occupied):
    for dy in 0..size-1:
        for dx in 0..size-1:
            px = x + dx
            py = y + dy
            if px >= COLS or py >= ROWS: return false
            if not mask[py][px]: return false       # Must be inside shape
            if occupied[py][px]: return false         # Must not overlap
    return true
```

### Helper: computeDepthMap

Uses distance transform to compute how "deep" each shape pixel is from the edge. Edge pixels have depth 0, pixels one step inward have depth 1, etc.

```
function computeDepthMap(mask):
    depth[ROWS][COLS] = 0

    # BFS from all non-shape pixels inward
    queue = []
    for y in 0..ROWS:
        for x in 0..COLS:
            if not mask[y][x]:
                depth[y][x] = 0
                queue.add((x, y))
            else:
                depth[y][x] = INFINITY

    while queue not empty:
        (x, y) = queue.dequeue()
        for (nx, ny) in neighbors(x, y):  # 4-connected
            if mask[ny][nx] and depth[ny][nx] > depth[y][x] + 1:
                depth[ny][nx] = depth[y][x] + 1
                queue.add((nx, ny))

    return depth
```

### Placement Constraints Summary

| Block Size | Min Interior Depth | Position Preference | Label |
|-----------|-------------------|--------------------|----|
| 4×4 | ≥ 3 | Center of shape | 3-char initial, 35% opacity |
| 3×3 | ≥ 2 | Inner shape area | 2-char initial, 30% opacity |
| 2×2 | ≥ 1 | Shape interior, avoid edges | No label |
| 1×1 | ≥ 0 | Anywhere in shape | No label |

### Complexity

- Sorting: O(n log n) where n = number of advertisers
- Placement per advertiser: O(ROWS × COLS) worst case
- Total: O(n × ROWS × COLS) ≈ O(20 × 36 × 56) = O(40,320) — trivial
- Fill house-grown: O(ROWS × COLS) = O(2,016)

Total batch time per region: well under 1 second.

## 2. Shape Mask System

### Mathematical Masks

Defined as functions `(x, y, cols, rows) → boolean`. Stored as JavaScript function bodies in `theme_template.mask_definition`.

**Examples:**

Heart:
```javascript
// Implicit heart curve
const nx = (x - cols/2) / (cols * 0.27);
const ny = (y - rows * 0.36) / (rows * 0.31);
return Math.pow(nx*nx + ny*ny - 1, 3) - nx*nx*ny*ny*ny <= 0;
```

Star (5-pointed):
```javascript
const cx = cols/2, cy = rows/2;
const dx = x - cx, dy = y - cy;
const angle = Math.atan2(dy, dx);
const dist = Math.sqrt(dx*dx + dy*dy);
const r = 10 + 5 * Math.cos(5 * angle);
return dist <= r * 0.7;
```

Wave:
```javascript
const w1 = Math.sin(x * 0.2) * 5;
const w2 = Math.sin(x * 0.12 + 2) * 3.5;
const w3 = Math.sin(x * 0.32 + 1) * 2;
const center = rows * 0.5 + w1 + w2;
return Math.abs(y - center) <= 5.5 + w3;
```

Butterfly:
```javascript
const cx = cols/2, cy = rows/2;
const dx = x - cx, dy = y - cy;
const angle = Math.atan2(dy, dx);
const dist = Math.sqrt(dx*dx*0.65 + dy*dy);
const wing = 11 + 7 * Math.sin(2*angle) + 2.5 * Math.cos(4*angle);
const body = Math.abs(dx) <= 1.2 && Math.abs(dy) <= 13;
return (dist <= wing && dist > 2.5) || body;
```

Christmas Tree:
```javascript
const cx = cols/2;
if (y >= 2 && y <= 4 && Math.abs(x - cx) <= 1.5) return true; // Star
if (y >= 5 && y <= 29) { // Tree body
    const p = (y - 5) / 24;
    const hw = 2 + p * 20 + Math.sin(y * 1.1) * 0.9;
    return x >= cx - hw && x <= cx + hw;
}
return y >= 30 && y <= 34 && Math.abs(x - cx) <= 3; // Trunk
```

### SVG Path Masks

For complex shapes designed in vector tools:

```
function svgPathToMask(svgPath, cols, rows):
    # Create offscreen canvas at grid resolution
    canvas = createCanvas(cols, rows)
    ctx = canvas.getContext('2d')

    # Scale SVG path to fit grid
    path = new Path2D(svgPath)
    ctx.fill(path)

    # Read pixel data → boolean grid
    imageData = ctx.getImageData(0, 0, cols, rows)
    mask = []
    for y in 0..rows:
        row = []
        for x in 0..cols:
            alpha = imageData.data[(y * cols + x) * 4 + 3]
            row.push(alpha > 128)  # Threshold
        mask.push(row)
    return mask
```

## 3. Color Matching

### Extracting Dominant Color from Thumbnails

When an advertiser registers, their website thumbnail is analyzed:

```
function extractDominantColor(imageUrl):
    image = loadImage(imageUrl)
    resized = resize(image, 50, 50)  # Small for speed

    # K-means clustering with k=5
    colors = kMeansColors(resized, k=5)

    # Pick the most saturated, non-gray cluster center
    dominant = colors
        .filter(c => saturation(c) > 0.15)  # Skip grays
        .sortBy(c => -saturation(c) * luminance_weight(c))
        .first()

    return dominant || colors[0]  # Fallback to most common
```

### Color Distance (CIE76)

For comparing how well an advertiser's color fits a target position:

```
function colorDistance(hex1, hex2):
    lab1 = hexToLab(hex1)
    lab2 = hexToLab(hex2)
    return sqrt(
        (lab1.L - lab2.L)^2 +
        (lab1.a - lab2.a)^2 +
        (lab1.b - lab2.b)^2
    )
```

Using CIELAB color space because it's perceptually uniform — a distance of 10 in CIELAB looks like the same "amount of difference" regardless of which colors are compared.

### Per-Tile Color Variation

House-grown tiles get slight brightness variation for organic feel:

```
function varyColor(baseHex, seed):
    r = seededRandom(seed)
    brightness = 1.0 + (r - 0.5) * 0.08  # ±4% variation
    return adjustBrightness(baseHex, brightness)
```

For multi-pixel advertiser blocks, each pixel gets slight variation:

```
function blockPixelColor(baseColor, localX, localY):
    brightness = 1.0 + ((localX + localY) % 3 - 1) * 0.04
    return adjustBrightness(baseColor, brightness)
```

## 4. Region Detection

### Resolution Chain

```
function detectRegion(request):
    # 1. Explicit override (query param or cookie)
    if request.query.region:
        return validateRegion(request.query.region)

    # 2. IP geolocation
    ip = request.headers['X-Forwarded-For'] || request.ip
    geo = geoipLookup(ip)  # MaxMind GeoLite2
    if geo.country:
        region = countryToRegion(geo.country)
        if region: return region

    # 3. Browser locale
    locale = request.headers['Accept-Language']  # e.g., "vi,en-US;q=0.9"
    primaryLocale = parseLocale(locale).first()  # "vi"
    region = localeToRegion(primaryLocale)
    if region: return region

    # 4. Timezone
    # Client sends timezone via JS: Intl.DateTimeFormat().resolvedOptions().timeZone
    tz = request.query.tz  # "Asia/Ho_Chi_Minh"
    region = timezoneToRegion(tz)
    if region: return region

    # 5. Fallback
    return 'GLOBAL'  # Universal themes only
```

### Country-to-Region Mapping

Static lookup table, updated rarely:

```json
{
    "VN": "EAST_ASIA",
    "TH": "EAST_ASIA",
    "JP": "NE_ASIA",
    "KR": "NE_ASIA",
    "US": "NORTH_AMERICA",
    "CA": "NORTH_AMERICA",
    "UK": "WEST_EUROPE",
    "FR": "WEST_EUROPE",
    "IN": "SOUTH_ASIA",
    "AU": "OCEANIA"
}
```

## 5. Mosaic Snapshot JSON Schema

The pre-generated snapshot served to clients:

```json
{
    "version": 1,
    "date": "2026-02-14",
    "region": "EAST_ASIA",
    "theme": {
        "name": "Love Letters",
        "sub": "Valentine's Day",
        "date": "Feb 14",
        "accent": "#d64045",
        "accentSoft": "#fde8e8"
    },
    "grid": {
        "cols": 56,
        "rows": 36
    },
    "cells": [
        { "x": 0, "y": 0, "c": "#f5f0ea" },
        { "x": 20, "y": 12, "c": "#d64045", "b": "block-uuid-1" },
        { "x": 21, "y": 12, "c": "#d84248", "b": "block-uuid-1" }
    ],
    "blocks": {
        "block-uuid-1": {
            "ad": {
                "name": "StartupHub",
                "url": "startuphub.io",
                "cat": "Business",
                "initial": "S"
            },
            "x": 20, "y": 12,
            "size": 4,
            "tier": "exhibition"
        }
    },
    "stats": {
        "shapeTiles": 820,
        "adTiles": 156,
        "openSpots": 664,
        "blocks": 20,
        "viewers": 14328
    }
}
```

**Optimization**: `cells` array uses shortened keys (`c` for color, `b` for blockId) to minimize JSON size. A 2,016-cell grid with short keys is ~80-120KB uncompressed, ~15-25KB gzipped — well within CDN serving budgets.

## 6. Client-Side Rendering

### Canvas vs CSS Grid

**Phase 1 (MVP): CSS Grid**
- Simpler to implement
- Natural DOM hover/click events
- Works with React state management
- Performance acceptable up to ~2,000 tiles

**Phase 2 (Scale): HTML Canvas**
- Better performance for large grids
- Custom hit-testing for hover (calculate tile from mouse position)
- Reduces DOM node count from 2,016 to 1 (single canvas)
- Tooltip rendered as floating DOM element positioned from canvas coordinates

### CSS Grid Implementation (MVP)

```css
.mosaic-grid {
    display: grid;
    grid-template-columns: repeat(56, 1fr);
    max-width: 1400px;
    margin: 0 auto;
    border-radius: 8px;
    overflow: hidden;
    /* No gap — seamless tiles */
}

.mosaic-tile {
    aspect-ratio: 1;
    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
                filter 0.15s,
                opacity 0.15s;
}

.mosaic-tile.advertiser:hover {
    transform: scale(2.4);
    z-index: 30;
    filter: brightness(1.25);
}

.mosaic-tile.shape:hover {
    transform: scale(1.8);
    z-index: 20;
}

/* Block highlight: dim all others when one block is hovered */
.mosaic-grid.block-active .mosaic-tile:not(.block-highlighted) {
    opacity: 0.85;
}
```

### Canvas Implementation (Scale)

```javascript
function renderMosaic(canvas, snapshot) {
    const ctx = canvas.getContext('2d');
    const cellW = canvas.width / snapshot.grid.cols;
    const cellH = canvas.height / snapshot.grid.rows;

    // Render all cells
    for (const cell of snapshot.cells) {
        ctx.fillStyle = cell.c;
        ctx.fillRect(cell.x * cellW, cell.y * cellH, cellW, cellH);
    }

    // Render block labels (3×3 and 4×4 only)
    for (const [id, block] of Object.entries(snapshot.blocks)) {
        if (block.size >= 3) {
            const cx = (block.x + block.size/2) * cellW;
            const cy = (block.y + block.size/2) * cellH;
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.font = `${block.size >= 4 ? 18 : 13}px DM Sans`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(block.ad.initial, cx, cy);
        }
    }
}

function hitTest(mouseX, mouseY, snapshot) {
    const cellW = canvas.width / snapshot.grid.cols;
    const cellH = canvas.height / snapshot.grid.rows;
    const gridX = Math.floor(mouseX / cellW);
    const gridY = Math.floor(mouseY / cellH);
    const cell = snapshot.cells[gridY * snapshot.grid.cols + gridX];
    return cell?.b ? snapshot.blocks[cell.b] : null;
}
```
