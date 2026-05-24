import { GRID_COLS, GRID_ROWS } from '@mosaic/shared';

export type MaskFn = (x: number, y: number, cols: number, rows: number) => boolean;

function evalMathMask(maskDefinition: string): MaskFn {
  // eslint-disable-next-line no-new-func
  return new Function('x', 'y', 'cols', 'rows', `return (${maskDefinition});`) as MaskFn;
}

export function buildMask(
  shapeType: string,
  maskDefinition: string,
  cols = GRID_COLS,
  rows = GRID_ROWS,
): boolean[][] {
  const grid: boolean[][] = Array.from({ length: rows }, () =>
    new Array<boolean>(cols).fill(false),
  );

  if (shapeType === 'math') {
    const fn = evalMathMask(maskDefinition);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        try {
          grid[y][x] = fn(x, y, cols, rows);
        } catch {
          grid[y][x] = false;
        }
      }
    }
  } else if (shapeType === 'raster') {
    const raster = JSON.parse(maskDefinition) as boolean[][];
    for (let y = 0; y < Math.min(rows, raster.length); y++) {
      for (let x = 0; x < Math.min(cols, (raster[y] || []).length); x++) {
        grid[y][x] = raster[y][x];
      }
    }
  }
  // svg_path requires canvas — not implemented in Node MVP (use raster pre-computed)

  return grid;
}

export function computeDepthMap(mask: boolean[][], rows: number, cols: number): number[][] {
  const INF = 99999;
  const depth: number[][] = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(INF),
  );

  const queue: [number, number][] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!mask[y][x]) {
        depth[y][x] = 0;
        queue.push([x, y]);
      }
    }
  }

  let i = 0;
  while (i < queue.length) {
    const [x, y] = queue[i++];
    for (const [nx, ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (mask[ny][nx] && depth[ny][nx] > depth[y][x] + 1) {
        depth[ny][nx] = depth[y][x] + 1;
        queue.push([nx, ny]);
      }
    }
  }

  return depth;
}

export function computeTargetColors(
  mask: boolean[][],
  shapeColors: string[],
  canvasColors: string[],
  rows: number,
  cols: number,
): string[][] {
  const grid: string[][] = Array.from({ length: rows }, () => new Array<string>(cols).fill(''));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const palette = mask[y][x] ? shapeColors : canvasColors;
      grid[y][x] = palette[(y * cols + x) % palette.length];
    }
  }
  return grid;
}
