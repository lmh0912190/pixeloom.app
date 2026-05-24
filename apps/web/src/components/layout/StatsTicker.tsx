'use client';

interface Props {
  shapeTiles: number;
  adTiles: number;
  openSpots: number;
  blocks: number;
  viewers: number;
  accent: string;
}

export function StatsTicker({ shapeTiles, adTiles, openSpots, blocks, viewers, accent }: Props) {
  const fillRate = shapeTiles > 0 ? Math.round((adTiles / shapeTiles) * 100) : 0;
  const items = [
    `${blocks} websites live`,
    `${openSpots.toLocaleString()} open spots`,
    `${fillRate}% filled`,
    `${viewers.toLocaleString()} viewers today`,
    `${adTiles.toLocaleString()} ad tiles`,
    `${shapeTiles.toLocaleString()} shape tiles total`,
  ];

  const text = items.join('  ·  ');

  return (
    <div style={{
      overflow: 'hidden', position: 'relative',
      borderTop: '1px solid rgba(0,0,0,0.06)',
      borderBottom: '1px solid rgba(0,0,0,0.06)',
      background: 'rgba(255,255,255,0.4)',
      padding: '7px 0',
    }}>
      <div style={{
        display: 'flex', whiteSpace: 'nowrap',
        animation: 'ticker 35s linear infinite',
      }}>
        {[text, text].map((t, i) => (
          <span key={i} style={{
            fontSize: 11, color: '#888', fontWeight: 400, letterSpacing: '0.02em',
            paddingRight: '4rem', flexShrink: 0,
          }}>
            {t.split('  ·  ').map((item, j) => (
              <span key={j}>
                {j > 0 && <span style={{ color: 'rgba(0,0,0,0.15)', margin: '0 12px' }}>·</span>}
                <span>{item}</span>
              </span>
            ))}
          </span>
        ))}
      </div>
      <style>{`@keyframes ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </div>
  );
}
