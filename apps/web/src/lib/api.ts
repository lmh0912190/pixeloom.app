import type { MosaicSnapshot } from '@mosaic/shared';

const BASE = process.env.NEXT_PUBLIC_API_URL || '';

export async function fetchTodayMosaic(region?: string): Promise<MosaicSnapshot> {
  const url = `${BASE}/api/mosaic/today${region ? `?region=${region}` : ''}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) throw new Error(`Failed to fetch mosaic: ${res.status}`);
  return res.json() as Promise<MosaicSnapshot>;
}

export async function fetchMosaicByDate(date: string, region?: string): Promise<MosaicSnapshot> {
  const url = `${BASE}/api/mosaic/${date}${region ? `?region=${region}` : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch mosaic: ${res.status}`);
  return res.json() as Promise<MosaicSnapshot>;
}

export async function registerAdvertiser(data: {
  name: string;
  url: string;
  category?: string;
  tier?: 'free' | 'canvas' | 'gallery' | 'exhibition';
}) {
  const res = await fetch(`${BASE}/api/advertiser/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function trackClick(snapshotDate: string, advertiserId: string) {
  await fetch(`${BASE}/api/analytics/click`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ snapshotDate, advertiserId }),
  }).catch(() => {});
}
