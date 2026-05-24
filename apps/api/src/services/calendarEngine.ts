import { query, queryOne } from '../db/client.js';
import type { RegionCode } from '@mosaic/shared';

interface ResolvedTheme {
  templateId: string;
  paletteId: string;
  name: string;
  slug: string;
  shapeType: string;
  maskDefinition: string;
  shapeColors: string[];
  canvasColors: string[];
  accentColor: string;
  accentSoft: string;
  paletteName: string;
  sub: string;
  calendarEntryId: string | null;
}

export async function resolveTheme(
  date: Date,
  regionCode: RegionCode,
): Promise<ResolvedTheme | null> {
  const dateStr = date.toISOString().slice(0, 10);

  const sponsored = await queryOne<{
    calendar_entry_id: string;
    template_id: string;
    palette_id: string;
    title_override: string | null;
    sub_override: string | null;
    name: string;
    slug: string;
    shape_type: string;
    mask_definition: string;
    shape_colors: string[];
    canvas_colors: string[];
    accent_color: string;
    accent_soft: string;
    palette_name: string;
    source: string;
  }>(`
    SELECT
      ce.id AS calendar_entry_id, ce.template_id, ce.palette_id,
      ce.title_override, ce.sub_override, ce.source,
      tt.name, tt.slug, tt.shape_type, tt.mask_definition,
      tp.shape_colors, tp.canvas_colors, tp.accent_color, tp.accent_soft, tp.name AS palette_name
    FROM calendar_entry ce
    JOIN theme_template tt ON tt.id = ce.template_id
    JOIN theme_palette tp ON tp.id = COALESCE(ce.palette_id, (
      SELECT id FROM theme_palette WHERE template_id = ce.template_id AND is_default = true LIMIT 1
    ))
    WHERE ce.target_date = $1
      AND (ce.region_code = $2 OR ce.region_code = 'GLOBAL')
    ORDER BY ce.priority DESC
    LIMIT 1
  `, [dateStr, regionCode]);

  if (sponsored) {
    return {
      templateId: sponsored.template_id,
      paletteId: sponsored.palette_id,
      name: sponsored.title_override || sponsored.name,
      slug: sponsored.slug,
      shapeType: sponsored.shape_type,
      maskDefinition: sponsored.mask_definition,
      shapeColors: sponsored.shape_colors,
      canvasColors: sponsored.canvas_colors,
      accentColor: sponsored.accent_color,
      accentSoft: sponsored.accent_soft,
      paletteName: sponsored.palette_name,
      sub: sponsored.sub_override || sponsored.source,
      calendarEntryId: sponsored.calendar_entry_id,
    };
  }

  // Fallback: pick a random active universal theme
  const rows = await query<{
    template_id: string;
    palette_id: string;
    name: string;
    slug: string;
    shape_type: string;
    mask_definition: string;
    shape_colors: string[];
    canvas_colors: string[];
    accent_color: string;
    accent_soft: string;
    palette_name: string;
  }>(`
    SELECT
      tt.id AS template_id,
      tp.id AS palette_id,
      tt.name, tt.slug, tt.shape_type, tt.mask_definition,
      tp.shape_colors, tp.canvas_colors, tp.accent_color, tp.accent_soft, tp.name AS palette_name
    FROM theme_template tt
    JOIN theme_palette tp ON tp.template_id = tt.id AND tp.is_default = true
    WHERE tt.is_active = true AND tt.category = 'universal'
    ORDER BY RANDOM()
    LIMIT 1
  `);

  const row = rows[0];
  if (!row) return null;

  return {
    templateId: row.template_id,
    paletteId: row.palette_id,
    name: row.name,
    slug: row.slug,
    shapeType: row.shape_type,
    maskDefinition: row.mask_definition,
    shapeColors: row.shape_colors,
    canvasColors: row.canvas_colors,
    accentColor: row.accent_color,
    accentSoft: row.accent_soft,
    paletteName: row.palette_name,
    sub: 'Daily Art',
    calendarEntryId: null,
  };
}
