'use client';

import { useEffect, useRef, useState } from 'react';
import type { MosaicBlock } from '@mosaic/shared';

interface Props {
  block: MosaicBlock;
  mouseX: number;
  mouseY: number;
  accent: string;
}

const TIER_LABELS: Record<string, string> = {
  free: '1×1 Free',
  canvas: '2×2 Canvas',
  gallery: '3×3 Gallery',
  exhibition: '4×4 Exhibition',
  house: 'Open Spot',
};

export function Tooltip({ block, mouseX, mouseY, accent }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: mouseX + 16, top: mouseY - 10 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = mouseX + 16;
    let top = mouseY - 10;
    if (left + rect.width > vw - 16) left = mouseX - rect.width - 16;
    if (top + rect.height > vh - 16) top = vh - rect.height - 16;

    setPos({ left, top });
  }, [mouseX, mouseY]);

  if (!block.ad) return null;

  return (
    <div
      ref={ref}
      style={{
        position: 'fixed',
        left: pos.left,
        top: pos.top,
        zIndex: 1000,
        background: 'white',
        borderRadius: 12,
        padding: '12px 14px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 1px 4px rgba(0,0,0,0.08)',
        minWidth: 200,
        maxWidth: 260,
        pointerEvents: 'none',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(4px) } to { opacity:1; transform:translateY(0) } }`}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 6,
          background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontWeight: 700, fontSize: 13, flexShrink: 0,
        }}>
          {block.ad.initial}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a', lineHeight: 1.3 }}>
            {block.ad.name}
          </div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>
            {block.ad.url}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        {block.ad.cat && (
          <span style={{
            fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
            background: '#f5f0ea', color: '#888', padding: '2px 7px', borderRadius: 4,
          }}>
            {block.ad.cat}
          </span>
        )}
        <span style={{
          fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
          background: accent + '18', color: accent, padding: '2px 7px', borderRadius: 4,
        }}>
          {TIER_LABELS[block.tier] || block.tier}
        </span>
      </div>
      <div style={{
        fontSize: 12, fontWeight: 600, color: accent, display: 'flex', alignItems: 'center', gap: 4,
      }}>
        Visit site →
      </div>
    </div>
  );
}
