'use client';

interface Props {
  themeName: string;
  accent: string;
}

export function FloatingNav({ themeName, accent }: Props) {
  return (
    <nav style={{
      position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)',
      zIndex: 100, display: 'flex', alignItems: 'center', gap: 16,
      background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)',
      borderRadius: 100, padding: '8px 20px',
      boxShadow: '0 2px 20px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)',
    }}>
      <span style={{
        fontFamily: 'Newsreader, serif', fontSize: 14, fontWeight: 300, letterSpacing: '-0.01em',
        color: '#1a1a1a', whiteSpace: 'nowrap',
      }}>
        daily<em style={{ color: accent, fontStyle: 'italic' }}>mosaic</em>
      </span>
      <div style={{ width: 1, height: 14, background: 'rgba(0,0,0,0.1)' }} />
      <span style={{ fontSize: 11, color: '#888', fontWeight: 500, letterSpacing: '0.03em', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {themeName}
      </span>
    </nav>
  );
}
