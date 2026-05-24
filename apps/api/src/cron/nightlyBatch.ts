import cron from 'node-cron';
import { generateMosaic, ALL_REGIONS } from '../services/mosaicGenerator.js';
import type { RegionCode } from '@mosaic/shared';

export function startNightlyBatch(): void {
  // Run at 00:05 UTC every day (after midnight, allowing calendar_entry to settle)
  cron.schedule('5 0 * * *', async () => {
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);

    console.log(`[batch] Starting nightly generation for ${tomorrow.toISOString().slice(0, 10)}`);
    const start = Date.now();

    for (const region of ALL_REGIONS) {
      try {
        await generateMosaic(tomorrow, region as RegionCode);
        console.log(`[batch] ✓ ${region}`);
      } catch (err) {
        console.error(`[batch] ✗ ${region}`, err);
      }
    }

    console.log(`[batch] Done in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  }, { timezone: 'UTC' });

  console.log('[batch] Nightly mosaic generator scheduled (00:05 UTC)');
}

export async function runBatchNow(daysFromNow = 0): Promise<void> {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(0, 0, 0, 0);

  console.log(`[batch] Manual run for ${date.toISOString().slice(0, 10)}`);

  for (const region of ALL_REGIONS) {
    try {
      await generateMosaic(date, region as RegionCode);
      console.log(`[batch] ✓ ${region}`);
    } catch (err) {
      console.error(`[batch] ✗ ${region}`, err);
    }
  }
}
