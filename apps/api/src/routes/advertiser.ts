import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query, queryOne } from '../db/client.js';
import { TIER_BLOCK_SIZE } from '@mosaic/shared';

const RegisterSchema = z.object({
  name: z.string().min(1).max(100),
  url: z.string().url().max(500),
  category: z.string().max(50).optional(),
  tier: z.enum(['free', 'canvas', 'gallery', 'exhibition']).optional().default('free'),
  targetRegions: z.array(z.string()).optional().default([]),
});

function normalizeDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  }
}

function pickDominantColor(): string {
  const colors = ['#3b82f6','#ef4444','#10b981','#f59e0b','#8b5cf6','#06b6d4','#f97316','#84cc16'];
  return colors[Math.floor(Math.random() * colors.length)];
}

export async function advertiserRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/advertiser/register', {
    config: {
      rateLimit: { max: 5, timeWindow: '1 hour' },
    },
  }, async (req, reply) => {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', issues: parsed.error.issues });
    }

    const { name, url, category, tier, targetRegions } = parsed.data;
    const domain = normalizeDomain(url);
    const blockSize = TIER_BLOCK_SIZE[tier];

    const existing = await queryOne<{ id: string; tier: string }>(
      'SELECT id, tier FROM advertiser WHERE domain = $1',
      [domain],
    );

    if (existing) {
      return reply.status(409).send({
        error: 'Domain already registered',
        advertiserId: existing.id,
        currentTier: existing.tier,
      });
    }

    const row = await queryOne<{ id: string }>(`
      INSERT INTO advertiser (name, url, domain, dominant_color, category, tier, block_size, target_regions)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `, [name, url, domain, pickDominantColor(), category || null, tier, blockSize, targetRegions]);

    return reply.status(201).send({
      advertiserId: row!.id,
      name,
      domain,
      tier,
      blockSize,
      message: `Registered as ${tier} tier. Your website will appear in tomorrow's mosaic.`,
    });
  });

  app.get('/api/advertiser/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const adv = await queryOne<{
      id: string; name: string; url: string; domain: string;
      category: string | null; tier: string; block_size: number;
      is_active: boolean; is_verified: boolean; registered_at: string;
    }>(
      'SELECT id, name, url, domain, category, tier, block_size, is_active, is_verified, registered_at FROM advertiser WHERE id = $1',
      [id],
    );

    if (!adv) return reply.status(404).send({ error: 'Advertiser not found' });
    return reply.send(adv);
  });

  app.get('/api/advertiser/:id/analytics', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { range = '7d' } = req.query as { range?: string };

    const days = range === '30d' ? 30 : range === '7d' ? 7 : 1;

    const events = await query<{
      event_type: string;
      count: string;
      date: string;
    }>(`
      SELECT event_type, COUNT(*) AS count, created_at::DATE AS date
      FROM analytics_event
      WHERE advertiser_id = $1
        AND created_at >= NOW() - INTERVAL '${days} days'
      GROUP BY event_type, created_at::DATE
      ORDER BY date DESC, event_type
    `, [id]);

    const totals = { views: 0, hovers: 0, clicks: 0 };
    for (const e of events) {
      const c = parseInt(e.count, 10);
      if (e.event_type === 'view') totals.views += c;
      else if (e.event_type === 'hover') totals.hovers += c;
      else if (e.event_type === 'click') totals.clicks += c;
    }

    return reply.send({ range, totals, daily: events });
  });

  app.put('/api/advertiser/:id/block', async (req, reply) => {
    const { id } = req.params as { id: string };
    const Schema = z.object({
      tier: z.enum(['free', 'canvas', 'gallery', 'exhibition']),
      dominantColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      targetRegions: z.array(z.string()).optional(),
    });

    const parsed = Schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Validation failed', issues: parsed.error.issues });
    }

    const { tier, dominantColor, targetRegions } = parsed.data;
    const blockSize = TIER_BLOCK_SIZE[tier];

    await query(`
      UPDATE advertiser SET
        tier = $1, block_size = $2,
        dominant_color = COALESCE($3, dominant_color),
        target_regions = COALESCE($4, target_regions),
        updated_at = NOW()
      WHERE id = $5
    `, [tier, blockSize, dominantColor || null, targetRegions ? JSON.stringify(targetRegions) : null, id]);

    return reply.send({ advertiserId: id, tier, blockSize });
  });
}
