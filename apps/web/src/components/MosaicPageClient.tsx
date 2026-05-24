'use client';

import { useState } from 'react';
import type { MosaicSnapshot } from '@mosaic/shared';
import { MosaicGrid } from './mosaic/MosaicGrid';
import { RegistrationPanel } from './mosaic/RegistrationPanel';
import { FloatingNav } from './layout/FloatingNav';
import { StatsTicker } from './layout/StatsTicker';

interface Props {
  initialSnapshot: MosaicSnapshot | null;
}

export function MosaicPageClient({ initialSnapshot }: Props) {
  const [panelOpen, setPanelOpen] = useState(false);

  if (!initialSnapshot) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        height: '100vh', gap: 16, color: '#888',
      }}>
        <div style={{ fontSize: 40 }}>🎨</div>
        <div style={{ fontFamily: 'Newsreader, serif', fontSize: 22, fontWeight: 300, color: '#1a1a1a' }}>
          Today&apos;s mosaic is being prepared
        </div>
        <div style={{ fontSize: 14 }}>Check back in a few minutes or run the batch manually.</div>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: 8, padding: '10px 24px', borderRadius: 8,
            background: '#1a1a1a', color: 'white', fontSize: 14, fontWeight: 500,
          }}
        >
          Refresh
        </button>
      </div>
    );
  }

  const { theme, stats } = initialSnapshot;

  return (
    <>
      <FloatingNav themeName={theme.name} accent={theme.accent} />

      <div style={{
        padding: '72px 16px 0',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}>
        {/* Theme header */}
        <div style={{
          maxWidth: 1400, margin: '0 auto', width: '100%',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
          paddingBottom: 10, paddingLeft: 4, paddingRight: 4,
        }}>
          <div>
            <div style={{ fontSize: 11, color: '#888', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>
              {theme.date}
            </div>
            <h1 style={{
              fontFamily: 'Newsreader, serif', fontWeight: 300, fontSize: 'clamp(22px, 3vw, 36px)',
              color: '#1a1a1a', letterSpacing: '-0.02em', lineHeight: 1.1,
            }}>
              <em style={{ color: theme.accent, fontStyle: 'italic' }}>{theme.name}</em>
            </h1>
            <div style={{ fontSize: 12, color: '#aaa', marginTop: 3 }}>{theme.sub}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
              background: '#22c55e',
              animation: 'pulse 2s infinite',
            }} />
            <span style={{ fontSize: 11, color: '#888', fontWeight: 500 }}>Live</span>
          </div>
        </div>

        {/* Mosaic */}
        <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%' }}>
          <MosaicGrid snapshot={initialSnapshot} onOpenTileClick={() => setPanelOpen(true)} />
        </div>

        {/* Stats ticker */}
        <div style={{ marginTop: 12 }}>
          <StatsTicker {...stats} accent={theme.accent} />
        </div>

        {/* Bottom bar */}
        <div style={{
          maxWidth: 1400, margin: '0 auto', width: '100%',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 4px', marginTop: 0,
        }}>
          <div style={{ fontSize: 11, color: '#aaa' }}>
            <span style={{ color: '#888' }}>{stats.blocks}</span> websites ·{' '}
            <span style={{ color: '#888' }}>{stats.openSpots}</span> open spots
          </div>
          <button
            onClick={() => setPanelOpen(true)}
            style={{
              padding: '9px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
              background: theme.accent, color: 'white', transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            Claim your spot →
          </button>
        </div>

        {/* Below fold */}
        <section style={{
          maxWidth: 900, margin: '48px auto', padding: '0 16px',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24,
        }}>
          {[
            { step: '1', title: 'Register', desc: 'Submit your website URL. Free 1×1 spots are always available.' },
            { step: '2', title: 'Appear', desc: "Tomorrow's mosaic places your tile using color-matching to the daily theme." },
            { step: '3', title: 'Grow', desc: 'Viewers hover to discover you, click to visit. Analytics show daily reach.' },
          ].map(card => (
            <div key={card.step} style={{
              background: 'white', borderRadius: 12, padding: '20px 22px',
              boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', background: theme.accentSoft,
                color: theme.accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: 13, marginBottom: 12,
              }}>
                {card.step}
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6 }}>{card.title}</div>
              <div style={{ fontSize: 13, color: '#888', lineHeight: 1.6 }}>{card.desc}</div>
            </div>
          ))}
        </section>

        <footer style={{ textAlign: 'center', padding: '24px 16px 40px', color: '#bbb', fontSize: 12 }}>
          DailyMosaic — Art from the web, every day.
        </footer>
      </div>

      <RegistrationPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        accent={theme.accent}
        accentSoft={theme.accentSoft}
      />

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1 }
          50% { opacity: 0.4 }
        }
      `}</style>
    </>
  );
}
