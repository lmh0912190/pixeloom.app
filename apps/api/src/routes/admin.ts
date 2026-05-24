import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query, queryOne } from '../db/client.js';
import { runBatchNow } from '../cron/nightlyBatch.js';
import type { RegionCode } from '@mosaic/shared';

function requireAdmin(req: { headers: Record<string, string | string[] | undefined> }, reply: { status: (c: number) => { send: (b: unknown) => unknown } }): boolean {
  const auth = req.headers['x-admin-password'] as string;
  if (auth !== process.env.ADMIN_PASSWORD) {
    reply.status(401).send({ error: 'Unauthorized' });
    return false;
  }
  return true;
}

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/admin/force-regenerate/:region/:date', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;

    const { region, date } = req.params as { region: string; date: string };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return reply.status(400).send({ error: 'Invalid date format' });
    }

    const { generateMosaic } = await import('../services/mosaicGenerator.js');
    const d = new Date(date + 'T00:00:00Z');
    const snapshot = await generateMosaic(d, region as RegionCode);

    return reply.send({ success: !!snapshot, region, date });
  });

  app.post('/api/admin/batch/today', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;
    const { days = 0 } = req.query as { days?: number };
    runBatchNow(Number(days)).catch(console.error);
    return reply.send({ started: true, daysFromNow: Number(days) });
  });

  app.post('/api/admin/calendar-entry', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;

    const Schema = z.object({
      targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      regionCode: z.string(),
      templateId: z.string().uuid(),
      paletteId: z.string().uuid().optional(),
      priority: z.number().default(100),
      source: z.enum(['sponsored', 'regional_holiday', 'seasonal', 'universal', 'community']),
      isSponsored: z.boolean().default(false),
      sponsorName: z.string().optional(),
      titleOverride: z.string().optional(),
      subOverride: z.string().optional(),
    });

    const parsed = Schema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.issues });

    const d = parsed.data;
    const row = await queryOne<{ id: string }>(`
      INSERT INTO calendar_entry
        (target_date, region_code, template_id, palette_id, priority, source,
         is_sponsored, sponsor_name, title_override, sub_override, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'admin')
      ON CONFLICT (target_date, region_code, source)
        DO UPDATE SET
          template_id = EXCLUDED.template_id,
          palette_id = EXCLUDED.palette_id,
          priority = EXCLUDED.priority,
          is_sponsored = EXCLUDED.is_sponsored,
          sponsor_name = EXCLUDED.sponsor_name,
          title_override = EXCLUDED.title_override,
          sub_override = EXCLUDED.sub_override
      RETURNING id
    `, [d.targetDate, d.regionCode, d.templateId, d.paletteId || null, d.priority, d.source, d.isSponsored, d.sponsorName || null, d.titleOverride || null, d.subOverride || null]);

    return reply.status(201).send({ id: row!.id });
  });

  app.get('/api/admin/content-coverage', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;

    const { month } = req.query as { month?: string };
    const rows = await query<{
      region_code: string;
      covered_days: string;
      total_days: string;
    }>(`
      SELECT
        r.code AS region_code,
        COUNT(DISTINCT ce.target_date) AS covered_days,
        (SELECT COUNT(*) FROM generate_series(
          DATE_TRUNC('month', $1::DATE),
          DATE_TRUNC('month', $1::DATE) + INTERVAL '1 month' - INTERVAL '1 day',
          INTERVAL '1 day'
        )) AS total_days
      FROM region r
      LEFT JOIN calendar_entry ce
        ON ce.region_code = r.code
        AND DATE_TRUNC('month', ce.target_date) = DATE_TRUNC('month', $1::DATE)
      WHERE r.is_active = true
      GROUP BY r.code
      ORDER BY r.code
    `, [month || new Date().toISOString().slice(0, 7) + '-01']);

    return reply.send({ month, coverage: rows });
  });

  app.get('/api/admin/advertisers', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;

    const rows = await query<{
      id: string; name: string; domain: string; tier: string;
      block_size: number; is_active: boolean; is_verified: boolean; registered_at: string;
    }>(`
      SELECT id, name, domain, tier, block_size, is_active, is_verified, registered_at
      FROM advertiser ORDER BY registered_at DESC LIMIT 100
    `);

    return reply.send({ advertisers: rows });
  });

  app.patch('/api/admin/advertiser/:id', async (req, reply) => {
    if (!requireAdmin(req as never, reply as never)) return;

    const { id } = req.params as { id: string };
    const Schema = z.object({
      isActive: z.boolean().optional(),
      isVerified: z.boolean().optional(),
      dominantColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    });

    const parsed = Schema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.issues });

    const { isActive, isVerified, dominantColor } = parsed.data;
    await query(`
      UPDATE advertiser SET
        is_active = COALESCE($1, is_active),
        is_verified = COALESCE($2, is_verified),
        dominant_color = COALESCE($3, dominant_color),
        updated_at = NOW()
      WHERE id = $4
    `, [isActive ?? null, isVerified ?? null, dominantColor ?? null, id]);

    return reply.send({ updated: true });
  });
}
