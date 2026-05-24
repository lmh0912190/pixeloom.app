import { query, queryOne } from '../db/client.js';
import { resolveTheme } from './calendarEngine.js';
import { buildMask } from './shapeMask.js';
import { binPackAndFill } from './binPacking.js';
import type { RegionCode, MosaicSnapshot } from '@mosaic/shared';
import { GRID_COLS, GRID_ROWS } from '@mosaic/shared';

export async function generateMosaic(
  date: Date,
  regionCode: RegionCode,
): Promise<MosaicSnapshot | null> {
  const theme = await resolveTheme(date, regionCode);
  if (!theme) {
    console.error(`No theme resolved for ${regionCode} on ${date.toISOString().slice(0, 10)}`);
    return null;
  }

  const cols = GRID_COLS;
  const rows = GRID_ROWS;

  const advertisers = await query<{
    id: string;
    name: string;
    url: string;
    category: string | null;
    tier: string;
    block_size: number;
    dominant_color: string;
  }>(`
    SELECT id, name, url, category, tier, block_size, dominant_color
    FROM advertiser
    WHERE is_active = true
      AND (target_regions = '{}' OR $1 = ANY(target_regions))
    ORDER BY block_size DESC, registered_at ASC
  `, [regionCode]);

  const mask = buildMask(theme.shapeType, theme.maskDefinition, cols, rows);

  const { cells, blocks, stats } = binPackAndFill(
    mask,
    advertisers.map(a => ({
      id: a.id,
      name: a.name,
      url: a.url,
      category: a.category || 'General',
      tier: a.tier as 'free' | 'canvas' | 'gallery' | 'exhibition',
      blockSize: a.block_size,
      dominantColor: a.dominant_color,
    })),
    theme.shapeColors,
    theme.canvasColors,
    rows,
    cols,
  );

  const dateStr = date.toISOString().slice(0, 10);
  const themeMeta = {
    name: theme.name,
    sub: theme.sub,
    date: formatDisplayDate(date),
    accent: theme.accentColor,
    accentSoft: theme.accentSoft,
  };

  const gridData = { cells };

  // Upsert snapshot
  const existing = await queryOne<{ id: string }>(
    'SELECT id FROM mosaic_snapshot WHERE target_date = $1 AND region_code = $2',
    [dateStr, regionCode],
  );

  let snapshotId: string;

  if (existing) {
    await query(`
      UPDATE mosaic_snapshot SET
        grid_data = $1, theme_metadata = $2,
        total_shape_tiles = $3, total_ad_tiles = $4, total_blocks = $5,
        fill_rate = $6, generated_at = NOW(), is_live = false
      WHERE id = $7
    `, [
      JSON.stringify(gridData),
      JSON.stringify(themeMeta),
      stats.shapeTiles,
      stats.adTiles,
      stats.totalBlocks,
      stats.shapeTiles > 0 ? Math.round((stats.adTiles / stats.shapeTiles) * 100 * 100) / 100 : 0,
      existing.id,
    ]);
    snapshotId = existing.id;
  } else {
    const row = await queryOne<{ id: string }>(`
      INSERT INTO mosaic_snapshot
        (calendar_entry_id, target_date, region_code, grid_data, theme_metadata,
         grid_cols, grid_rows, total_shape_tiles, total_ad_tiles, total_blocks, fill_rate, is_live)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false)
      RETURNING id
    `, [
      theme.calendarEntryId,
      dateStr,
      regionCode,
      JSON.stringify(gridData),
      JSON.stringify(themeMeta),
      cols,
      rows,
      stats.shapeTiles,
      stats.adTiles,
      stats.totalBlocks,
      stats.shapeTiles > 0 ? Math.round((stats.adTiles / stats.shapeTiles) * 100 * 100) / 100 : 0,
    ]);
    snapshotId = row!.id;
  }

  // Activate snapshot
  await query(
    'UPDATE mosaic_snapshot SET is_live = true WHERE id = $1',
    [snapshotId],
  );

  const snapshot: MosaicSnapshot = {
    version: 1,
    date: dateStr,
    region: regionCode,
    theme: themeMeta,
    grid: { cols, rows },
    cells,
    blocks,
    stats: {
      shapeTiles: stats.shapeTiles,
      adTiles: stats.adTiles,
      openSpots: stats.openSpots,
      blocks: stats.totalBlocks,
      viewers: 0,
    },
  };

  return snapshot;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const ALL_REGIONS: RegionCode[] = [
  'EAST_ASIA','NE_ASIA','SOUTH_ASIA','WEST_EUROPE','EAST_EUROPE',
  'NORTH_AMERICA','LATIN_AMERICA','MIDDLE_EAST','OCEANIA','AFRICA','NORDIC','CIS','GLOBAL',
];
