function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function rgbToXyz(r: number, g: number, b: number): [number, number, number] {
  const rl = rgbToLinear(r);
  const gl = rgbToLinear(g);
  const bl = rgbToLinear(b);
  const x = rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041;
  return [x, y, z];
}

function xyzToLab(x: number, y: number, z: number): [number, number, number] {
  const f = (t: number) =>
    t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116;
  const fx = f(x / 0.95047);
  const fy = f(y / 1.0);
  const fz = f(z / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function hexToLab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  const [x, y, z] = rgbToXyz(r, g, b);
  return xyzToLab(x, y, z);
}

export function colorDistance(hex1: string, hex2: string): number {
  const [l1, a1, b1] = hexToLab(hex1);
  const [l2, a2, b2] = hexToLab(hex2);
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}

export function findClosestColor(target: string, palette: string[]): string {
  let best = palette[0];
  let bestDist = Infinity;
  for (const color of palette) {
    const d = colorDistance(target, color);
    if (d < bestDist) {
      bestDist = d;
      best = color;
    }
  }
  return best;
}

export function averageHex(colors: string[]): string {
  if (colors.length === 0) return '#888888';
  let r = 0, g = 0, b = 0;
  for (const c of colors) {
    const [cr, cg, cb] = hexToRgb(c);
    r += cr; g += cg; b += cb;
  }
  r = Math.round(r / colors.length);
  g = Math.round(g / colors.length);
  b = Math.round(b / colors.length);
  return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

export function varyColor(hex: string, seed: number): string {
  const pseudo = Math.abs(Math.sin(seed * 9301 + 49297) * 233280) % 1;
  const brightness = 1.0 + (pseudo - 0.5) * 0.08;
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
  return `#${clamp(r * brightness).toString(16).padStart(2,'0')}${clamp(g * brightness).toString(16).padStart(2,'0')}${clamp(b * brightness).toString(16).padStart(2,'0')}`;
}

export function blockPixelColor(base: string, lx: number, ly: number): string {
  const brightness = 1.0 + ((lx + ly) % 3 - 1) * 0.04;
  const [r, g, b] = hexToRgb(base);
  const clamp = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
  return `#${clamp(r * brightness).toString(16).padStart(2,'0')}${clamp(g * brightness).toString(16).padStart(2,'0')}${clamp(b * brightness).toString(16).padStart(2,'0')}`;
}
