import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query, queryOne } from '../db/client.js';
import { detectRegion } from '../services/regionDetector.js';
import { generateMosaic } from '../services/mosaicGenerator.js';
import redis from '../services/redis.js';
import type { MosaicSnapshot, RegionCode } from '@mosaic/shared';
import crypto from 'node:crypto';

const CACHE_TTL = 300; // 5 minutes

export async function mosaicRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/mosaic/today', {
    config: {
      rateLimit: { max: 60, timeWindow: '1 minute' },
    },
  }, async (req, reply) => {
    const ip = (req.headers['x-forwarded-for'] as string || req.ip).split(',')[0].trim();
    const acceptLanguage = req.headers['accept-language'] || '';
    const regionOverride = (req.query as Record<string, string>).region;

    const region = await detectRegion(ip, acceptLanguage, regionOverride);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const dateStr = today.toISOString().slice(0, 10);

    const cacheKey = `mosaic:${dateStr}:${region}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      trackView(cached, ip, region);
      return reply.type('application/json').send(cached);
    }

    let snapshot = await loadSnapshot(dateStr, region);
    if (!snapshot) {
      snapshot = await generateMosaic(today, region);
    }

    if (!snapshot) {
      return reply.status(503).send({ error: 'No mosaic available' });
    }

    const body = JSON.stringify(snapshot);
    await redis.setex(cacheKey, CACHE_TTL, body);
    trackView(body, ip, region);

    return reply.type('application/json').send(body);
  });

  app.get('/api/mosaic/:date', {
    config: {
      rateLimit: { max: 30, timeWindow: '1 minute' },
    },
  }, async (req, reply) => {
    const { date } = req.params as { date: string };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return reply.status(400).send({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    const ip = (req.headers['x-forwarded-for'] as string || req.ip).split(',')[0].trim();
    const acceptLanguage = req.headers['accept-language'] || '';
    const regionOverride = (req.query as Record<string, string>).region;
    const region = await detectRegion(ip, acceptLanguage, regionOverride);

    const cacheKey = `mosaic:${date}:${region}`;
    const cached = await redis.get(cacheKey);
    if (cached) return reply.type('application/json').send(cached);

    const snapshot = await loadSnapshot(date, region);
    if (!snapshot) return reply.status(404).send({ error: 'Mosaic not found for this date' });

    const body = JSON.stringify(snapshot);
    await redis.setex(cacheKey, 3600, body); // Historical: cache 1h
    return reply.type('application/json').send(body);
  });
}

async function loadSnapshot(
  dateStr: string,
  region: RegionCode,
): Promise<MosaicSnapshot | null> {
  const row = await queryOne<{
    grid_data: { cells: MosaicSnapshot['cells'] };
    theme_metadata: MosaicSnapshot['theme'];
    grid_cols: number;
    grid_rows: number;
    total_shape_tiles: number;
    total_ad_tiles: number;
    total_blocks: number;
  }>(
    'SELECT grid_data, theme_metadata, grid_cols, grid_rows, total_shape_tiles, total_ad_tiles, total_blocks FROM mosaic_snapshot WHERE target_date = $1 AND region_code = $2 AND is_live = true',
    [dateStr, region],
  );

  if (!row) return null;

  // Rebuild blocks map from cells
  const cells = row.grid_data.cells;
  const blocks: MosaicSnapshot['blocks'] = {};

  const blockIds = [...new Set(cells.filter(c => c.b).map(c => c.b!))];
  if (blockIds.length > 0) {
    const placements = await query<{
      id: string;
      advertiser_id: string | null;
      block_x: number;
      block_y: number;
      block_size: number;
      tier: string;
      ad_name: string | null;
      ad_url: string | null;
      ad_category: string | null;
    }>(`
      SELECT bp.id, bp.advertiser_id, bp.block_x, bp.block_y, bp.block_size, bp.tier,
             a.name AS ad_name, a.url AS ad_url, a.category AS ad_category
      FROM block_placement bp
      LEFT JOIN advertiser a ON a.id = bp.advertiser_id
      WHERE bp.snapshot_id = (SELECT id FROM mosaic_snapshot WHERE target_date = $1 AND region_code = $2)
        AND bp.advertiser_id IS NOT NULL
    `, [dateStr, region]);

    for (const p of placements) {
      const blockId = `block-${p.advertiser_id}`;
      if (!blocks[blockId]) {
        blocks[blockId] = {
          ad: {
            name: p.ad_name || '',
            url: p.ad_url || '',
            cat: p.ad_category || 'General',
            initial: (p.ad_name || '?').slice(0, p.block_size >= 4 ? 3 : 2).toUpperCase(),
          },
          x: p.block_x,
          y: p.block_y,
          size: p.block_size,
          tier: p.tier as 'free' | 'canvas' | 'gallery' | 'exhibition',
        };
      }
    }
  }

  const viewersKey = `viewers:${dateStr}:${region}`;
  const viewersStr = await redis.get(viewersKey);
  const viewers = viewersStr ? parseInt(viewersStr, 10) : 0;

  return {
    version: 1,
    date: dateStr,
    region,
    theme: row.theme_metadata,
    grid: { cols: row.grid_cols, rows: row.grid_rows },
    cells,
    blocks,
    stats: {
      shapeTiles: row.total_shape_tiles,
      adTiles: row.total_ad_tiles,
      openSpots: row.total_shape_tiles - row.total_ad_tiles,
      blocks: row.total_blocks,
      viewers,
    },
  };
}

function trackView(body: string, ip: string, region: string): void {
  try {
    const snapshot = JSON.parse(body) as MosaicSnapshot;
    const ipHash = crypto.createHash('sha256').update(ip).digest('hex');
    const viewersKey = `viewers:${snapshot.date}:${region}`;
    redis.incr(viewersKey).catch(() => {});
    redis.expire(viewersKey, 86400 * 7).catch(() => {});

    query(
      'INSERT INTO analytics_event (event_type, snapshot_id, user_ip_hash, user_region) SELECT $1, id, $2, $3 FROM mosaic_snapshot WHERE target_date = $4 AND region_code = $5',
      ['view', ipHash, region, snapshot.date, region],
    ).catch(() => {});
  } catch {}
}
