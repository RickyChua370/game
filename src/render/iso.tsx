// Tiny isometric building kit for the "watch your state grow" styles.
// Everything is drawn upright in screen space at a base point (x, y).
import type { ReactNode } from 'react';
export type SiteKind =
  | 'port' | 'airport' | 'industrial' | 'water' | 'housing' | 'datacentre' | 'paddy' | 'council' | 'pond';

const C = 0.866;
const S = 0.5;

export function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export interface Palette {
  wall: string;
  roof: string; // party colour
  roofNeutral: string;
  glass: string;
  metal: string;
  ground: string;
  outline: string;
  water: string;
}

const pt = (x: number, y: number, a: number, b: number, z: number) =>
  `${(x + (a - b) * C).toFixed(1)},${(y + (a + b) * S - z).toFixed(1)}`;

export function Box({ x, y, w, d, h, color, top, outline, sw = 0.4 }: {
  x: number; y: number; w: number; d: number; h: number; color: string; top?: string; outline?: string; sw?: number;
}) {
  const hw = w / 2, hd = d / 2;
  const o = { stroke: outline ?? 'none', strokeWidth: sw, strokeLinejoin: 'round' as const };
  return (
    <g>
      <polygon points={[pt(x, y, -hw, hd, 0), pt(x, y, hw, hd, 0), pt(x, y, hw, hd, h), pt(x, y, -hw, hd, h)].join(' ')} fill={shade(color, 0.86)} {...o} />
      <polygon points={[pt(x, y, hw, -hd, 0), pt(x, y, hw, hd, 0), pt(x, y, hw, hd, h), pt(x, y, hw, -hd, h)].join(' ')} fill={shade(color, 0.7)} {...o} />
      <polygon points={[pt(x, y, -hw, -hd, h), pt(x, y, hw, -hd, h), pt(x, y, hw, hd, h), pt(x, y, -hw, hd, h)].join(' ')} fill={top ?? color} {...o} />
    </g>
  );
}

export function House({ x, y, s, wall, roof, outline }: { x: number; y: number; s: number; wall: string; roof: string; outline?: string }) {
  const hw = s / 2, h = s * 0.8, rh = s * 0.6;
  const apex = `${x.toFixed(1)},${(y - h - rh).toFixed(1)}`;
  const o = { stroke: outline ?? 'none', strokeWidth: 0.4, strokeLinejoin: 'round' as const };
  return (
    <g>
      <Box x={x} y={y} w={s} d={s} h={h} color={wall} outline={outline} />
      <polygon points={`${pt(x, y, -hw, hw, h)} ${pt(x, y, hw, hw, h)} ${apex}`} fill={shade(roof, 0.92)} {...o} />
      <polygon points={`${pt(x, y, hw, -hw, h)} ${pt(x, y, hw, hw, h)} ${apex}`} fill={shade(roof, 0.72)} {...o} />
    </g>
  );
}

export function Tree({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - s * 0.9} stroke="#6b4f33" strokeWidth={s * 0.22} />
      <ellipse cx={x} cy={y - s * 1.2} rx={s * 0.75} ry={s * 0.82} fill={color} />
      <ellipse cx={x - s * 0.22} cy={y - s * 1.42} rx={s * 0.32} ry={s * 0.28} fill="#ffffff" opacity={0.18} />
    </g>
  );
}

export function Tank({ x, y, r, h, color, outline }: { x: number; y: number; r: number; h: number; color: string; outline?: string }) {
  return (
    <g stroke={outline ?? 'none'} strokeWidth={0.4}>
      <path d={`M${x - r},${y} v${-h} a${r},${r * 0.5} 0 0 0 ${2 * r},0 v${h} a${r},${r * 0.5} 0 0 1 ${-2 * r},0z`} fill={shade(color, 0.78)} />
      <ellipse cx={x} cy={y - h} rx={r} ry={r * 0.5} fill={color} />
    </g>
  );
}

export function Crane({ x, y, h, color }: { x: number; y: number; h: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={0.9} strokeLinecap="round" fill="none">
      <line x1={x} y1={y} x2={x} y2={y - h} />
      <line x1={x - h * 0.25} y1={y - h} x2={x + h * 0.65} y2={y - h} />
      <line x1={x + h * 0.5} y1={y - h} x2={x + h * 0.5} y2={y - h * 0.55} strokeWidth={0.5} />
      <rect x={x + h * 0.44} y={y - h * 0.55} width={h * 0.12} height={h * 0.08} fill={color} />
    </g>
  );
}

/** Deterministic random numbers so mockups look the same every load. */
export function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export interface Drawable { y: number; el: ReactNode }

/** A cluster of buildings around a town. tier 0 = KL-style skyline, 1 = city, 2 = town, 3 = small town. */
export function settlement(id: string, x: number, y: number, tier: number, p: Palette, k = 1, ours = true): Drawable[] {
  const r = rng([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991 + 1);
  const count = [22, 16, 9, 5][tier];
  const spread = [16, 13, 9, 6][tier] * k;
  const out: Drawable[] = [];
  for (let i = 0; i < count; i++) {
    const ang = r() * Math.PI * 2;
    const dist = Math.sqrt(r()) * spread;
    const bx = x + Math.cos(ang) * dist * 1.3;
    const by = y + Math.sin(ang) * dist * 0.7;
    const central = 1 - dist / spread;
    const s = (2.4 + r() * 1.6) * k;
    let el: ReactNode;
    if (tier === 0) {
      el = <Box x={bx} y={by} w={s} d={s} h={(6 + central * 26 * r() + 4) * k} color={p.glass} top={shade(p.glass, 1.1)} outline={p.outline} />;
    } else if (tier <= 1 && r() < 0.45 + central * 0.4) {
      el = <Box x={bx} y={by} w={s} d={s} h={(4 + central * 14 * r() + 3) * k} color={p.wall} top={ours && r() < 0.5 ? p.roof : p.roofNeutral} outline={p.outline} />;
    } else {
      el = <House x={bx} y={by} s={s * 0.9} wall={p.wall} roof={ours && r() < 0.65 ? p.roof : p.roofNeutral} outline={p.outline} />;
    }
    out.push({ y: by, el: <g key={`${id}-${i}`}>{el}</g> });
  }
  return out;
}

/** A special landmark for each kind of site. */
export function landmark(kind: SiteKind, x: number, y: number, p: Palette, k = 1): ReactNode {
  switch (kind) {
    case 'port':
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Box key={i} x={x - 6 * k + (i % 3) * 3.4 * k} y={y + Math.floor(i / 3) * 2.2 * k} w={2.6 * k} d={1.6 * k} h={1.6 * k}
              color={['#d9534f', '#3b7dd8', '#f0ad4e', '#5cb85c', '#3b7dd8', '#d9534f'][i]} outline={p.outline} />
          ))}
          <Crane x={x + 5 * k} y={y + 1 * k} h={13 * k} color="#e05a2b" />
          <Crane x={x + 10 * k} y={y + 3 * k} h={13 * k} color="#e05a2b" />
          <path d={`M${x - 22 * k},${y + 8 * k} h${16 * k} l${-2 * k},${3 * k} h${-13 * k}z`} fill="#34505a" />
          <rect x={x - 18 * k} y={y + 5.5 * k} width={6 * k} height={2.5 * k} fill="#f0ad4e" />
          <rect x={x - 11.5 * k} y={y + 5.5 * k} width={4 * k} height={2.5 * k} fill="#3b7dd8" />
        </g>
      );
    case 'airport':
      return (
        <g>
          <polygon points={`${x - 16 * k},${y + 2 * k} ${x + 10 * k},${y - 9 * k} ${x + 13 * k},${y - 7 * k} ${x - 13 * k},${y + 4 * k}`} fill="#8b8f94" />
          <polygon points={`${x - 12 * k},${y + 9 * k} ${x + 14 * k},${y - 2 * k} ${x + 17 * k},${y} ${x - 9 * k},${y + 11 * k}`} fill="#8b8f94" />
          <Box x={x + 2 * k} y={y + 6 * k} w={9 * k} d={4 * k} h={3 * k} color="#eef2f5" top="#cfd8de" outline={p.outline} />
          <path transform={`translate(${x - 4 * k} ${y - 14 * k}) rotate(-25) scale(${0.5 * k})`} d="M0 0h18l6-4h3l-3 6 3 6h-3l-6-4H0z M8 0l-4-8h3l7 8z M8 4l-4 8h3l7-8z" fill="#ffffff" stroke="#34505a" strokeWidth={0.8} />
        </g>
      );
    case 'industrial':
      return (
        <g>
          <Box x={x - 3 * k} y={y} w={7 * k} d={5 * k} h={3 * k} color="#c7c9cc" top="#a9adb3" outline={p.outline} />
          <Box x={x + 5 * k} y={y + 2 * k} w={6 * k} d={4 * k} h={2.6 * k} color="#c7c9cc" top="#a9adb3" outline={p.outline} />
          <Box x={x + 1 * k} y={y - 4 * k} w={1.3 * k} d={1.3 * k} h={11 * k} color="#9a7b62" outline={p.outline} />
          <circle cx={x + 2 * k} cy={y - 17 * k} r={2.4 * k} fill="#ffffff" opacity={0.7} />
          <circle cx={x + 4.5 * k} cy={y - 20 * k} r={3 * k} fill="#ffffff" opacity={0.5} />
        </g>
      );
    case 'water':
      return (
        <g>
          <Tank x={x - 4 * k} y={y} r={3 * k} h={2.5 * k} color="#8fc9e8" outline={p.outline} />
          <Tank x={x + 3.5 * k} y={y + 2 * k} r={3 * k} h={2.5 * k} color="#8fc9e8" outline={p.outline} />
          <Box x={x + 1 * k} y={y - 5 * k} w={4 * k} d={3 * k} h={4 * k} color={p.wall} top={p.roof} outline={p.outline} />
        </g>
      );
    case 'housing':
      return (
        <g>
          {[0, 1, 2].map((i) => <Box key={i} x={x - 5 * k + i * 4.4 * k} y={y + i * 1.2 * k} w={3.4 * k} d={3 * k} h={(9 + i) * k} color={p.wall} top={p.roof} outline={p.outline} />)}
        </g>
      );
    case 'datacentre':
      return (
        <g>
          <Box x={x - 3 * k} y={y} w={8 * k} d={5 * k} h={3 * k} color="#eef2f5" top="#7fb3d5" outline={p.outline} />
          <Box x={x + 5 * k} y={y + 3 * k} w={6 * k} d={4 * k} h={2.6 * k} color="#eef2f5" top="#7fb3d5" outline={p.outline} />
        </g>
      );
    case 'paddy':
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <polygon key={i} points={`${x - 18 * k + i * 6 * k},${y + 6 * k} ${x - 12 * k + i * 6 * k},${y + 6 * k} ${x - 4 * k + i * 6 * k},${y - 6 * k} ${x - 10 * k + i * 6 * k},${y - 6 * k}`}
              fill={i % 3 === 1 ? '#d9c46a' : i % 2 ? '#8fbf5a' : '#a8cf6b'} opacity={0.95} />
          ))}
          <House x={x + 18 * k} y={y + 2 * k} s={3 * k} wall={p.wall} roof={p.roofNeutral} outline={p.outline} />
        </g>
      );
    case 'council':
      return (
        <g>
          <Box x={x} y={y} w={6 * k} d={5 * k} h={4 * k} color={p.wall} top={shade(p.wall, 0.95)} outline={p.outline} />
          <path d={`M${x - 2.6 * k},${y - 6 * k} a${2.6 * k},${2.6 * k} 0 0 1 ${5.2 * k},0z`} fill="#e8c35a" stroke={p.outline} strokeWidth={0.4} />
        </g>
      );
    case 'pond':
      return (
        <g>
          <ellipse cx={x} cy={y} rx={9 * k} ry={4.5 * k} fill={p.water} stroke="#c9b48a" strokeWidth={1.2 * k} strokeDasharray={`${1.5 * k} ${1 * k}`} />
          <Crane x={x + 6 * k} y={y - 1 * k} h={12 * k} color="#f0a020" />
          <Box x={x - 6 * k} y={y - 2 * k} w={2.4 * k} d={2 * k} h={1.6 * k} color="#f0c020" outline={p.outline} />
        </g>
      );
  }
}

export function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - 5 * s} stroke="#7a5a3a" strokeWidth={0.8 * s} />
      {[0, 60, 120, 180, 240, 300].map((a) => {
        const cx = x + Math.cos((a * Math.PI) / 180) * 2.2 * s;
        const cy = y - 5 * s + Math.sin((a * Math.PI) / 180) * 1.1 * s;
        return <ellipse key={a} cx={cx} cy={cy} rx={2.4 * s} ry={0.9 * s} transform={`rotate(${a} ${cx} ${cy})`} fill="#5f9446" />;
      })}
    </g>
  );
}
