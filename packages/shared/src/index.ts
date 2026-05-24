export type Tier = 'free' | 'canvas' | 'gallery' | 'exhibition';
export type RegionCode =
  | 'EAST_ASIA'
  | 'NE_ASIA'
  | 'SOUTH_ASIA'
  | 'WEST_EUROPE'
  | 'EAST_EUROPE'
  | 'NORTH_AMERICA'
  | 'LATIN_AMERICA'
  | 'MIDDLE_EAST'
  | 'OCEANIA'
  | 'AFRICA'
  | 'NORDIC'
  | 'CIS'
  | 'GLOBAL';

export type ShapeType = 'math' | 'svg_path' | 'raster';
export type ThemeCategory = 'universal' | 'seasonal' | 'regional' | 'community';
export type ThemeSource = 'sponsored' | 'regional_holiday' | 'seasonal' | 'universal' | 'community';

export interface ThemeMetadata {
  name: string;
  sub: string;
  date: string;
  accent: string;
  accentSoft: string;
}

export interface MosaicCell {
  x: number;
  y: number;
  c: string;
  b?: string;
}

export interface MosaicBlock {
  ad?: {
    name: string;
    url: string;
    cat: string;
    initial: string;
  };
  x: number;
  y: number;
  size: number;
  tier: Tier | 'house';
}

export interface MosaicStats {
  shapeTiles: number;
  adTiles: number;
  openSpots: number;
  blocks: number;
  viewers: number;
}

export interface MosaicSnapshot {
  version: number;
  date: string;
  region: RegionCode;
  theme: ThemeMetadata;
  grid: { cols: number; rows: number };
  cells: MosaicCell[];
  blocks: Record<string, MosaicBlock>;
  stats: MosaicStats;
}

export interface AdvertiserPublic {
  id: string;
  name: string;
  url: string;
  category: string;
  tier: Tier;
  blockSize: number;
}

export interface RegisterAdvertiserInput {
  name: string;
  url: string;
  category?: string;
  tier?: Tier;
  blockSize?: number;
  targetRegions?: RegionCode[];
}

export const TIER_BLOCK_SIZE: Record<Tier, number> = {
  free: 1,
  canvas: 2,
  gallery: 3,
  exhibition: 4,
};

export const TIER_PRICE_PER_DAY: Record<Tier, number> = {
  free: 0,
  canvas: 2,
  gallery: 5,
  exhibition: 12,
};

export const GRID_COLS = 56;
export const GRID_ROWS = 36;
