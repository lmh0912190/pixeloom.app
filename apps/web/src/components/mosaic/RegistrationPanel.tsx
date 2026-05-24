'use client';

import { useState } from 'react';
import { registerAdvertiser } from '@/lib/api';

interface Props {
  open: boolean;
  onClose: () => void;
  accent: string;
  accentSoft: string;
}

const TIERS = [
  { id: 'free' as const, label: 'Free', size: '1×1', price: '$0', desc: 'Random placement, tooltip on hover, link to your site.' },
  { id: 'canvas' as const, label: 'Canvas', size: '2×2', price: '$2/day', desc: 'Color-matched placement, click analytics dashboard.' },
  { id: 'gallery' as const, label: 'Gallery', size: '3×3', price: '$5/day', desc: 'Shape-interior priority, visible brand initial, featured listing.', recommended: true },
  { id: 'exhibition' as const, label: 'Exhibition', size: '4×4', price: '$12/day', desc: 'Center placement, logo visible at a glance, sponsored theme option.' },
];

type Tier = 'free' | 'canvas' | 'gallery' | 'exhibition';

export function RegistrationPanel({ open, onClose, accent, accentSoft }: Props) {
  const [selectedTier, setSelectedTier] = useState<Tier>('free');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await registerAdvertiser({ name, url, category, tier: selectedTier });
      if (data.error) {
        setResult({ success: false, message: data.error });
      } else {
        setResult({ success: true, message: data.message || 'Registration successful!' });
      }
    } catch {
      setResult({ success: false, message: 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          zIndex: 200, backdropFilter: 'blur(2px)',
        }}
      />
      <div style={{
        position: 'fixed', right: 0, top: 0, bottom: 0, width: '100%', maxWidth: 420,
        background: 'white', zIndex: 201, overflowY: 'auto', padding: '32px 24px',
        boxShadow: '-8px 0 48px rgba(0,0,0,0.12)',
        animation: 'slideIn 0.3s cubic-bezier(0.34,1.56,0.64,1)',
      }}>
        <style>{`@keyframes slideIn { from { transform: translateX(100%) } to { transform: translateX(0) } }`}</style>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h2 style={{ fontFamily: 'Newsreader, serif', fontWeight: 300, fontSize: 26, color: '#1a1a1a' }}>
              From a single pixel<br /><em style={{ color: accent }}>to a statement</em>
            </h2>
          </div>
          <button onClick={onClose} style={{ fontSize: 22, color: '#888', lineHeight: 1, padding: 4 }}>×</button>
        </div>

        {result ? (
          <div style={{
            background: result.success ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${result.success ? '#86efac' : '#fca5a5'}`,
            borderRadius: 10, padding: '16px 20px', color: result.success ? '#166534' : '#991b1b',
          }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{result.success ? 'Success!' : 'Error'}</div>
            <div style={{ fontSize: 14 }}>{result.message}</div>
            {result.success && (
              <button
                onClick={onClose}
                style={{ marginTop: 12, fontSize: 13, color: accent, fontWeight: 600 }}
              >
                Close panel →
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              {TIERS.map(tier => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTier(tier.id)}
                  style={{
                    border: `2px solid ${selectedTier === tier.id ? accent : 'rgba(0,0,0,0.08)'}`,
                    borderRadius: 10, padding: '12px 14px', textAlign: 'left',
                    background: selectedTier === tier.id ? accentSoft : 'white',
                    transition: 'all 0.15s',
                    position: 'relative',
                  }}
                >
                  {tier.recommended && (
                    <span style={{
                      position: 'absolute', top: -9, right: 12, fontSize: 9, fontWeight: 700,
                      letterSpacing: '0.08em', textTransform: 'uppercase',
                      background: accent, color: 'white', padding: '2px 8px', borderRadius: 4,
                    }}>Recommended</span>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{tier.label} <span style={{ fontWeight: 400, fontSize: 12, color: '#888' }}>{tier.size}</span></span>
                    <span style={{ fontWeight: 700, fontSize: 14, color: selectedTier === tier.id ? accent : '#1a1a1a' }}>{tier.price}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#888', lineHeight: 1.5 }}>{tier.desc}</div>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#888', display: 'block', marginBottom: 4 }}>
                  Website Name *
                </label>
                <input
                  required value={name} onChange={e => setName(e.target.value)}
                  placeholder="Your Brand"
                  style={{
                    width: '100%', padding: '10px 12px', border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#888', display: 'block', marginBottom: 4 }}>
                  Website URL *
                </label>
                <input
                  required type="url" value={url} onChange={e => setUrl(e.target.value)}
                  placeholder="https://yoursite.com"
                  style={{
                    width: '100%', padding: '10px 12px', border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit',
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#888', display: 'block', marginBottom: 4 }}>
                  Category
                </label>
                <input
                  value={category} onChange={e => setCategory(e.target.value)}
                  placeholder="Tech, Design, Education..."
                  style={{
                    width: '100%', padding: '10px 12px', border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '14px', borderRadius: 10, fontSize: 15, fontWeight: 600,
                background: loading ? '#ccc' : accent, color: 'white',
                transition: 'all 0.15s',
              }}
            >
              {loading ? 'Registering...' : selectedTier === 'free' ? 'Claim free spot' : `Register ${selectedTier} tile`}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
