import { Suspense } from 'react';
import { fetchTodayMosaic } from '@/lib/api';
import { MosaicPageClient } from '@/components/MosaicPageClient';

export const revalidate = 300; // ISR every 5 minutes

export default async function HomePage() {
  let snapshot;
  try {
    snapshot = await fetchTodayMosaic();
  } catch {
    snapshot = null;
  }

  return (
    <main style={{ minHeight: '100vh', background: '#f5f0ea' }}>
      <Suspense fallback={<LoadingState />}>
        <MosaicPageClient initialSnapshot={snapshot} />
      </Suspense>
    </main>
  );
}

function LoadingState() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', color: '#888', fontSize: 14,
    }}>
      Loading today&apos;s mosaic...
    </div>
  );
}
