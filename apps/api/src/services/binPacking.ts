import type { MosaicCell, MosaicBlock, Tier } from '@mosaic/shared';
import { colorDistance, findClosestColor, varyColor, blockPixelColor } from './colorUtils.js';
import { computeDepthMap, computeTargetColors } from './shapeMask.js';

interface AdvertiserInput {
  id: string;
  name: string;
  url: string;
  category: string;
  tier: Tier;
  blockSize: number;
  dominantColor: string;
}

interface PlacementResult {
  cells: MosaicCell[];
  blocks: Record<string, MosaicBlock>;
  stats: {
    shapeTiles: number;
    adTiles: number;
    openSpots: number;
    totalBlocks: number;
  };
}

export function binPackAndFill(
  mask: boolean[][],
  advertisers: AdvertiserInput[],
  shapeColors: string[],
  canvasColors: string[],
  rows: number,
  cols: number,
): PlacementResult {
  const occupied: boolean[][] = Array.from({ length: rows }, () =>
    new Array<boolean>(cols).fill(false),
  );

  const depth = computeDepthMap(mask, rows, cols);
  const targetColors = computeTargetColors(mask, shapeColors, canvasColors, rows, cols);

  const cells: MosaicCell[] = [];
  const blocks: Record<string, MosaicBlock> = {};

  const sorted = [...advertisers].sort((a, b) => b.blockSize - a.blockSize);

  function canPlace(x: number, y: number, size: number): boolean {
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const px = x + dx, py = y + dy;
        if (px >= cols || py >= rows) return false;
        if (!mask[py][px]) return false;
        if (occupied[py][px]) return false;
      }
    }
    return true;
  }

  function minDepth(x: number, y: number, size: number): number {
    let min = Infinity;
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        min = Math.min(min, depth[y + dy][x + dx]);
      }
    }
    return min;
  }

  function avgTargetColor(x: number, y: number, size: number): string {
    const colors: string[] = [];
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        colors.push(targetColors[y + dy][x + dx]);
      }
    }
    return colors[0];
  }

  for (const adv of sorted) {
    const size = adv.blockSize;
    let bestPos: [number, number] | null = null;
    let bestScore = -Infinity;

    for (let y = 0; y <= rows - size; y++) {
      for (let x = 0; x <= cols - size; x++) {
        if (!canPlace(x, y, size)) continue;

        const md = minDepth(x, y, size);
        if (size >= 4 && md < 3) continue;
        if (size >= 3 && md < 2) continue;
        if (size >= 2 && md < 1) continue;

        const avgTarget = avgTargetColor(x, y, size);
        const maxDist = 100;
        const colorScore = 1 - Math.min(colorDistance(adv.dominantColor, avgTarget), maxDist) / maxDist;
        const score = md * (size * 0.5) + colorScore * 10;

        if (score > bestScore) {
          bestScore = score;
          bestPos = [x, y];
        }
      }
    }

    if (bestPos) {
      const [bx, by] = bestPos;
      const blockId = `block-${adv.id}`;
      const initial = adv.name.slice(0, size >= 4 ? 3 : 2).toUpperCase();

      blocks[blockId] = {
        ad: { name: adv.name, url: adv.url, cat: adv.category, initial },
        x: bx, y: by, size, tier: adv.tier,
      };

      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) {
          occupied[by + dy][bx + dx] = true;
          cells.push({
            x: bx + dx,
            y: by + dy,
            c: blockPixelColor(adv.dominantColor, dx, dy),
            b: blockId,
          });
        }
      }
    }
  }

  // Count shape tiles
  let shapeTiles = 0;
  let adTiles = 0;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (mask[y][x]) shapeTiles++;
    }
  }
  adTiles = cells.filter(c => c.b).length;

  // Fill remaining shape cells with house-grown tiles
  let seed = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!occupied[y][x]) {
        const color = mask[y][x]
          ? varyColor(findClosestColor(targetColors[y][x], shapeColors), seed++)
          : canvasColors[(y * cols + x) % canvasColors.length];
        cells.push({ x, y, c: color });
      }
    }
  }

  const openSpots = shapeTiles - adTiles;

  return {
    cells,
    blocks,
    stats: { shapeTiles, adTiles, openSpots, totalBlocks: Object.keys(blocks).length },
  };
}
