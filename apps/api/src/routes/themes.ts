import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { detectRegion } from '../services/regionDetector.js';

export async function themeRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/themes/upcoming', async (req, reply) => {
    const ip = (req.headers['x-forwarded-for'] as string || req.ip).split(',')[0].trim();
    const acceptLanguage = req.headers['accept-language'] || '';
    const regionOverride = (req.query as Record<string, string>).region;
    const region = await detectRegion(ip, acceptLanguage, regionOverride);

    const rows = await query<{
      target_date: string;
      name: string;
      slug: string;
      accent_color: string;
      source: string;
    }>(`
      SELECT
        ce.target_date::TEXT,
        COALESCE(ce.title_override, tt.name) AS name,
        tt.slug,
        tp.accent_color,
        ce.source
      FROM calendar_entry ce
      JOIN theme_template tt ON tt.id = ce.template_id
      JOIN theme_palette tp ON tp.id = COALESCE(ce.palette_id,
        (SELECT id FROM theme_palette WHERE template_id = ce.template_id AND is_default = true LIMIT 1)
      )
      WHERE ce.target_date >= CURRENT_DATE
        AND (ce.region_code = $1 OR ce.region_code = 'GLOBAL')
      ORDER BY ce.target_date ASC, ce.priority DESC
      LIMIT 7
    `, [region]);

    return reply.send({ region, upcoming: rows });
  });

  app.get('/api/themes/templates', async (_req, reply) => {
    const rows = await query<{
      id: string; name: string; slug: string; category: string; tags: string[];
    }>(`
      SELECT id, name, slug, category, tags
      FROM theme_template WHERE is_active = true
      ORDER BY name
    `);
    return reply.send({ templates: rows });
  });
}
