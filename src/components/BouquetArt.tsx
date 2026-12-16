import { useId, type ReactElement } from 'react';
import type { BloomKind, FlowerArt } from '../../shared/catalog';

/**
 * Hand-drawn style bouquet illustration that reacts to the customer's choices
 * (stem count, flower colours, wrapper). Used until real product photos arrive,
 * and as the live preview on the product page.
 */

export interface BouquetArtProps {
  art: FlowerArt;
  /** One hex per flower head, in arrangement order. */
  colors: string[];
  wrapper?: string;
  className?: string;
  title?: string;
  /** Extra stems added on top of the bouquet (drawn in their own shape and colour). */
  extras?: ExtraBloom[];
}

export interface ExtraBloom {
  kind: BloomKind;
  color: string;
  /** Second tone (two-tone carnations). */
  color2?: string;
}

/* ── colour helpers ─────────────────────────────────────────────────────── */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const value = parseInt(clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** amount < 0 darkens toward a warm brown, > 0 lightens toward white. */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const target = amount < 0 ? [74, 30, 28] : [255, 255, 255];
  const t = Math.min(1, Math.abs(amount));
  const mix = (from: number, to: number) => Math.round(from + (to - from) * t);
  return `rgb(${mix(r, target[0])}, ${mix(g, target[1])}, ${mix(b, target[2])})`;
}

function isDark(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

const LEAF = ['#6c8a5f', '#58744f', '#88a084', '#7d9874'];
const ROUND = (value: number) => Math.round(value * 10) / 10;

function polar(radius: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;
  return [ROUND(radius * Math.cos(radians)), ROUND(radius * Math.sin(radians))];
}

/* ── single blooms (drawn around 0,0 with radius r) ───────────────────── */

function Rose({ r, c }: { r: number; c: string }) {
  const edge = shade(c, -0.28);
  const deep = shade(c, -0.42);
  const petals = [0, 72, 144, 216, 288].map((start, index) => {
    const [x1, y1] = polar(r * 0.92, start);
    const [cx, cy] = polar(r * 1.08, start + 36);
    const [x2, y2] = polar(r * 0.86, start + 74);
    return <path key={index} d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} />;
  });
  const inner = [20, 140, 260].map((start, index) => {
    const [x1, y1] = polar(r * 0.6, start);
    const [cx, cy] = polar(r * 0.74, start + 55);
    const [x2, y2] = polar(r * 0.55, start + 112);
    return <path key={index} d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`} />;
  });
  return (
    <g>
      <circle r={r} fill={c} />
      <circle r={r * 0.72} fill={shade(c, -0.07)} />
      <g fill="none" stroke={edge} strokeWidth={r * 0.06} strokeLinecap="round">
        {petals}
        {inner}
      </g>
      <path
        d={`M${-r * 0.05},${-r * 0.1} C${r * 0.25},${-r * 0.28} ${r * 0.32},${r * 0.12} 0,${r * 0.22} C${-r * 0.36},${r * 0.3} ${-r * 0.42},${-r * 0.2} ${-r * 0.05},${-r * 0.38} C${r * 0.38},${-r * 0.52} ${r * 0.56},${r * 0.08} ${r * 0.3},${r * 0.42}`}
        fill="none"
        stroke={deep}
        strokeWidth={r * 0.07}
        strokeLinecap="round"
      />
      <ellipse cx={-r * 0.34} cy={-r * 0.4} rx={r * 0.26} ry={r * 0.13} fill="#fff" opacity={0.2} transform={`rotate(-30 ${-r * 0.34} ${-r * 0.4})`} />
    </g>
  );
}

function Tulip({ r, c }: { r: number; c: string }) {
  return (
    <g transform={`translate(0 ${r * 0.1})`}>
      <path
        d={`M${-r * 0.55},${r * 0.5} C${-r * 0.78},${-r * 0.2} ${-r * 0.36},${-r * 0.95} 0,${-r * 1.02} C${r * 0.36},${-r * 0.95} ${r * 0.78},${-r * 0.2} ${r * 0.55},${r * 0.5} Q0,${r * 0.78} ${-r * 0.55},${r * 0.5}Z`}
        fill={shade(c, -0.16)}
      />
      <path
        d={`M${-r * 0.62},${r * 0.42} C${-r * 0.84},${-r * 0.35} ${-r * 0.46},${-r * 0.86} ${-r * 0.08},${-r * 0.98} C${-r * 0.02},${-r * 0.4} ${r * 0.06},${r * 0.1} ${r * 0.12},${r * 0.72} Q${-r * 0.3},${r * 0.74} ${-r * 0.62},${r * 0.42}Z`}
        fill={c}
      />
      <path
        d={`M${r * 0.62},${r * 0.42} C${r * 0.84},${-r * 0.35} ${r * 0.46},${-r * 0.86} ${r * 0.08},${-r * 0.98} C${r * 0.02},${-r * 0.4} ${-r * 0.06},${r * 0.1} ${-r * 0.12},${r * 0.72} Q${r * 0.3},${r * 0.74} ${r * 0.62},${r * 0.42}Z`}
        fill={shade(c, 0.1)}
      />
      <path d={`M0,${-r * 0.55} L0,${r * 0.62}`} stroke={shade(c, -0.25)} strokeWidth={r * 0.04} opacity={0.5} />
      <ellipse cx={-r * 0.36} cy={-r * 0.25} rx={r * 0.1} ry={r * 0.34} fill="#fff" opacity={0.22} />
    </g>
  );
}

function Sunflower({ r, c }: { r: number; c: string }) {
  const count = 16;
  const back = Array.from({ length: count }, (_, i) => (
    <ellipse key={`b${i}`} cx={0} cy={-r * 0.62} rx={r * 0.17} ry={r * 0.42} transform={`rotate(${(360 / count) * i + 11})`} fill={shade(c, -0.14)} />
  ));
  const front = Array.from({ length: count }, (_, i) => (
    <ellipse key={`f${i}`} cx={0} cy={-r * 0.6} rx={r * 0.16} ry={r * 0.4} transform={`rotate(${(360 / count) * i})`} fill={c} />
  ));
  const seeds = Array.from({ length: 18 }, (_, i) => {
    const [x, y] = polar(r * (i < 12 ? 0.3 : 0.14), (360 / (i < 12 ? 12 : 6)) * i + (i < 12 ? 0 : 20));
    return <circle key={i} cx={x} cy={y} r={r * 0.045} fill="#7a5130" />;
  });
  return (
    <g>
      {back}
      {front}
      <circle r={r * 0.44} fill="#4a2c18" />
      <circle r={r * 0.44} fill="none" stroke="#2f1b0f" strokeWidth={r * 0.05} />
      {seeds}
    </g>
  );
}

function scallop(radius: number, bumps: number, depth: number): string {
  let d = '';
  for (let i = 0; i <= bumps; i += 1) {
    const angle = (360 / bumps) * i;
    const [x, y] = polar(radius, angle);
    if (i === 0) {
      d += `M${x},${y}`;
    } else {
      const [cx, cy] = polar(radius * (1 + depth), angle - 180 / bumps);
      d += ` Q${cx},${cy} ${x},${y}`;
    }
  }
  return `${d}Z`;
}

function Carnation({ r, c }: { r: number; c: string }) {
  return (
    <g>
      <path d={scallop(r * 0.9, 16, 0.18)} fill={c} stroke={shade(c, -0.22)} strokeWidth={r * 0.03} />
      <path d={scallop(r * 0.66, 13, 0.2)} fill={shade(c, -0.08)} stroke={shade(c, -0.24)} strokeWidth={r * 0.03} transform="rotate(12)" />
      <path d={scallop(r * 0.4, 9, 0.24)} fill={shade(c, -0.16)} stroke={shade(c, -0.3)} strokeWidth={r * 0.03} transform="rotate(-8)" />
      <circle r={r * 0.12} fill={shade(c, -0.3)} />
    </g>
  );
}

function Gerbera({ r, c }: { r: number; c: string }) {
  const count = 20;
  const petals = Array.from({ length: count }, (_, i) => (
    <ellipse key={i} cx={0} cy={-r * 0.6} rx={r * 0.12} ry={r * 0.38} transform={`rotate(${(360 / count) * i})`} fill={i % 2 ? c : shade(c, -0.08)} />
  ));
  return (
    <g>
      {petals}
      <circle r={r * 0.3} fill={shade(c, -0.55)} />
      <circle r={r * 0.3} fill="none" stroke={shade(c, 0.4)} strokeWidth={r * 0.06} strokeDasharray={`${r * 0.05} ${r * 0.06}`} />
      <circle r={r * 0.14} fill="#3b2a1c" />
    </g>
  );
}

function Lily({ r, c }: { r: number; c: string }) {
  const petal = `M0,0 C${r * 0.32},${-r * 0.3} ${r * 0.22},${-r * 0.86} 0,${-r * 1.08} C${-r * 0.22},${-r * 0.86} ${-r * 0.32},${-r * 0.3} 0,0Z`;
  return (
    <g>
      {[30, 90, 150, 210, 270, 330].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path d={petal} fill="#fbf3f4" stroke={shade(c, -0.15)} strokeWidth={r * 0.03} />
          <path d={`M0,${-r * 0.08} L0,${-r * 0.78}`} stroke={c} strokeWidth={r * 0.22} strokeLinecap="round" opacity={0.85} />
          {[0.32, 0.48, 0.62].map((t, i) => (
            <circle key={t} cx={i % 2 ? r * 0.09 : -r * 0.09} cy={-r * t} r={r * 0.035} fill={shade(c, -0.45)} />
          ))}
        </g>
      ))}
      {[0, 60, 120, 180, 240, 300].map((angle) => {
        const [x, y] = polar(r * 0.32, angle + 15);
        return <circle key={angle} cx={x} cy={y} r={r * 0.06} fill="#9a4a24" />;
      })}
      <circle r={r * 0.1} fill="#d9e0a6" />
    </g>
  );
}

function Peony({ r, c }: { r: number; c: string }) {
  return (
    <g>
      <path d={scallop(r * 0.96, 9, 0.22)} fill={shade(c, -0.06)} stroke={shade(c, -0.2)} strokeWidth={r * 0.03} />
      <path d={scallop(r * 0.76, 8, 0.26)} fill={c} stroke={shade(c, -0.18)} strokeWidth={r * 0.03} transform="rotate(20)" />
      <path d={scallop(r * 0.54, 7, 0.3)} fill={shade(c, 0.12)} stroke={shade(c, -0.16)} strokeWidth={r * 0.03} transform="rotate(-14)" />
      <path d={scallop(r * 0.32, 6, 0.34)} fill={shade(c, 0.22)} stroke={shade(c, -0.14)} strokeWidth={r * 0.03} transform="rotate(30)" />
    </g>
  );
}

function TwoToneCarnation({ r, c, c2 }: { r: number; c: string; c2: string }) {
  return (
    <g>
      <path d={scallop(r * 0.9, 16, 0.18)} fill={c2} stroke={c} strokeWidth={r * 0.09} />
      <path d={scallop(r * 0.66, 13, 0.2)} fill={shade(c2, -0.04)} stroke={c} strokeWidth={r * 0.08} transform="rotate(12)" />
      <path d={scallop(r * 0.4, 9, 0.24)} fill={shade(c2, -0.08)} stroke={c} strokeWidth={r * 0.07} transform="rotate(-8)" />
    </g>
  );
}

function MiniBloom({ r, c }: { r: number; c: string }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((angle) => {
        const [x, y] = polar(r * 0.45, angle);
        return <circle key={angle} cx={x} cy={y} r={r * 0.55} fill={c} stroke={shade(c, -0.18)} strokeWidth={r * 0.06} />;
      })}
      <circle r={r * 0.32} fill={shade(c, -0.2)} />
    </g>
  );
}

const BLOOMS: Record<BloomKind, (props: { r: number; c: string }) => ReactElement> = {
  rose: Rose,
  tulip: Tulip,
  sunflower: Sunflower,
  carnation: Carnation,
  gerbera: Gerbera,
  lily: Lily,
  peony: Peony,
};

/** One bloom on its own, for option cards. */
export function BloomIcon({ kind, color, color2, className }: { kind: BloomKind; color: string; color2?: string; className?: string }) {
  const Bloom = BLOOMS[kind];
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      {color2 && kind === 'carnation' ? <TwoToneCarnation r={44} c={color} c2={color2} /> : <Bloom r={44} c={color} />}
    </svg>
  );
}
const MIXED_ORDER: Array<keyof typeof BLOOMS> = ['rose', 'carnation', 'tulip', 'rose', 'carnation'];

/* ── layout ───────────────────────────────────────────────────────────── */

interface Head {
  x: number;
  y: number;
  r: number;
  c: string;
  kind: keyof typeof BLOOMS | 'mini';
  tilt: number;
  c2?: string;
}

function layoutHeads(
  count: number,
  cx: number,
  cy: number,
  maxRadius: number,
  kindAt: (i: number) => Head['kind'],
  colors: string[],
  color2At: (i: number) => string | undefined = () => undefined,
): Head[] {
  const n = Math.max(1, count);
  const R = Math.min(maxRadius, 46 + 17 * Math.sqrt(n));
  const base = (R / Math.sqrt(n)) * 1.16 + 6;
  const heads: Head[] = [];
  for (let i = 0; i < n; i += 1) {
    const dist = R * Math.sqrt((i + 0.5) / n);
    const theta = i * 137.508;
    const [dx, dy] = polar(dist, theta);
    const y = cy + dy * 0.78;
    const depth = (y - (cy - R)) / (2 * R); // 0 back → 1 front
    heads.push({
      x: cx + dx * 1.12,
      y,
      r: base * (0.88 + depth * 0.22),
      c: colors[i % Math.max(1, colors.length)] ?? '#e9dfd4',
      kind: kindAt(i),
      c2: color2At(i),
      tilt: ((i * 47) % 40) - 20,
    });
  }
  return heads.sort((a, b) => a.y - b.y);
}

function Leaves({ cx, cy, spread }: { cx: number; cy: number; spread: number }) {
  const leaves = [
    { a: 200, d: 1.02, s: 1 },
    { a: 228, d: 0.98, s: 0.9 },
    { a: 252, d: 1.04, s: 0.85 },
    { a: 290, d: 1.04, s: 0.85 },
    { a: 314, d: 0.98, s: 0.9 },
    { a: 340, d: 1.02, s: 1 },
    { a: 175, d: 0.95, s: 0.8 },
    { a: 5, d: 0.95, s: 0.8 },
  ];
  return (
    <g>
      {leaves.map((leaf, index) => {
        const [dx, dy] = polar(spread * leaf.d, leaf.a);
        const x = cx + dx * 1.12;
        const y = cy + dy * 0.8;
        return (
          <ellipse
            key={index}
            cx={x}
            cy={y}
            rx={11 * leaf.s}
            ry={30 * leaf.s}
            fill={LEAF[index % LEAF.length]}
            transform={`rotate(${leaf.a + 90} ${x} ${y})`}
          />
        );
      })}
    </g>
  );
}

function Bow({ x, y, color }: { x: number; y: number; color: string }) {
  const dark = shade(color, -0.25);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-4,6 C-10,30 -22,52 -30,66 L-20,64 L-16,74 C-8,54 -2,32 2,8Z" fill={dark} />
      <path d="M4,6 C10,30 22,52 30,66 L20,64 L16,74 C8,54 2,32 -2,8Z" fill={color} />
      <path d="M0,0 C-18,-22 -48,-20 -46,-2 C-44,14 -16,10 0,0Z" fill={color} stroke={dark} strokeWidth="1.5" />
      <path d="M0,0 C18,-22 48,-20 46,-2 C44,14 16,10 0,0Z" fill={color} stroke={dark} strokeWidth="1.5" />
      <path d="M-30,-4 C-22,-8 -12,-6 -4,-1" fill="none" stroke={dark} strokeWidth="1.2" opacity="0.6" />
      <path d="M30,-4 C22,-8 12,-6 4,-1" fill="none" stroke={dark} strokeWidth="1.2" opacity="0.6" />
      <ellipse rx="8" ry="7" fill={dark} />
    </g>
  );
}

function renderHead(head: Head, index: number) {
  const Bloom = head.kind === 'mini' ? MiniBloom : BLOOMS[head.kind];
  return (
    <g key={index} transform={`translate(${ROUND(head.x)} ${ROUND(head.y)}) rotate(${head.tilt})`}>
      {head.c2 && head.kind === 'carnation' ? <TwoToneCarnation r={head.r} c={head.c} c2={head.c2} /> : <Bloom r={head.r} c={head.c} />}
    </g>
  );
}

/* ── main ─────────────────────────────────────────────────────────────── */

export default function BouquetArt({ art, colors, wrapper = '#F1D3D0', className, title, extras = [] }: BouquetArtProps) {
  const uid = useId().replace(/:/g, '');
  const ribbon = isDark(wrapper) ? '#F3E6D3' : '#8d1a21';
  const isThumbelina = art === 'thumbelina';

  if (isThumbelina) {
    const blooms = colors.length;
    const heads = layoutHeads(
      blooms,
      200,
      205,
      92,
      () => 'mini',
      colors,
    ).map((head) => ({ ...head, r: head.r * 0.78 }));
    const babysBreath = Array.from({ length: 26 + blooms * 2 }, (_, i) => {
      const [dx, dy] = polar(28 + ((i * 37) % 70), i * 97);
      return { x: 200 + dx * 1.15, y: 205 + dy * 0.8, r: 2.5 + ((i * 13) % 3) };
    });
    return (
      <svg viewBox="0 0 400 500" className={className} role="img" aria-label={title ?? 'Thumbelina bouquet illustration'}>
        <defs>
          <pattern id={`burlap-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={wrapper} />
            <path d="M0,4 H8 M4,0 V8" stroke={shade(wrapper, -0.18)} strokeWidth="1.4" opacity="0.55" />
          </pattern>
        </defs>
        <ellipse cx="200" cy="474" rx="92" ry="9" fill="#000" opacity="0.06" />
        <g stroke="#5f7a52" strokeWidth="5" strokeLinecap="round">
          <path d="M188 400 L182 470" />
          <path d="M200 400 L200 474" />
          <path d="M212 400 L218 470" />
        </g>
        <Leaves cx={200} cy={205} spread={96} />
        <g fill="#fff" stroke="#e7dfd4" strokeWidth="0.8">
          {babysBreath.map((dot, i) => (
            <circle key={i} cx={ROUND(dot.x)} cy={ROUND(dot.y)} r={dot.r} />
          ))}
        </g>
        {heads.map(renderHead)}
        <path d="M200 412 L112 262 Q156 292 200 286 Q244 292 288 262 Z" fill={`url(#burlap-${uid})`} />
        <path d="M112 262 Q156 292 200 286 Q244 292 288 262" fill="none" stroke={shade(wrapper, -0.25)} strokeWidth="2" strokeDasharray="5 4" />
        <path d="M200 412 L112 262 Q150 286 176 288 Z" fill="#fff" opacity="0.12" />
        <Bow x={200} y={352} color="#d9c2a0" />
      </svg>
    );
  }

  // Base flowers, with any added stems spread evenly through them.
  const baseKind = (i: number): BloomKind => (art === 'mixed' ? MIXED_ORDER[i % MIXED_ORDER.length] : (art as BloomKind));
  const slots: Array<{ kind: BloomKind; color: string; color2?: string }> = colors.map((color, i) => ({ kind: baseKind(i), color }));
  extras.forEach((extra, i) => {
    const at = Math.round(((i + 0.5) / extras.length) * slots.length);
    slots.splice(Math.min(slots.length, at + i), 0, { kind: extra.kind, color: extra.color, color2: extra.color2 });
  });
  const count = Math.max(1, slots.length);
  const heads = layoutHeads(
    count,
    200,
    178,
    132,
    (i) => slots[i]?.kind ?? baseKind(i),
    slots.map((slot) => slot.color),
    (i) => slots[i]?.color2,
  );
  const spread = Math.min(132, 46 + 17 * Math.sqrt(count)) + 8;
  const wrapDark = shade(wrapper, -0.14);
  const wrapLight = shade(wrapper, 0.18);

  return (
    <svg viewBox="0 0 400 500" className={className} role="img" aria-label={title ?? 'Bouquet illustration'}>
      <defs>
        <linearGradient id={`wrap-back-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor={wrapDark} />
          <stop offset="0.5" stopColor={wrapper} />
          <stop offset="1" stopColor={wrapDark} />
        </linearGradient>
        <linearGradient id={`wrap-front-${uid}`} x1="0" x2="1" y1="0" y2="0.3">
          <stop offset="0" stopColor={wrapLight} />
          <stop offset="0.48" stopColor={wrapper} />
          <stop offset="0.52" stopColor={wrapDark} />
          <stop offset="1" stopColor={wrapper} />
        </linearGradient>
      </defs>

      <ellipse cx="200" cy="482" rx="110" ry="10" fill="#000" opacity="0.06" />

      {/* stems */}
      <g stroke="#5f7a52" strokeWidth="6" strokeLinecap="round">
        <path d="M186 430 L176 488" />
        <path d="M200 430 L200 492" />
        <path d="M214 430 L224 488" />
      </g>

      {/* back paper */}
      <path d="M200 446 L40 150 Q58 62 138 74 Q200 30 262 74 Q342 62 360 150 Z" fill={`url(#wrap-back-${uid})`} />
      <path d="M138 74 L200 446 L262 74" fill="none" stroke={shade(wrapper, -0.2)} strokeWidth="1.2" opacity="0.35" />

      <Leaves cx={200} cy={178} spread={spread} />

      {heads.map(renderHead)}

      {/* front paper */}
      <path d="M200 458 L82 250 Q140 288 200 278 Q260 288 318 250 Z" fill={`url(#wrap-front-${uid})`} />
      <path d="M82 250 Q140 288 200 278 Q260 288 318 250" fill="none" stroke={shade(wrapper, -0.22)} strokeWidth="1.5" opacity="0.5" />
      <path d="M200 458 L82 250 Q120 276 160 282 Z" fill="#fff" opacity="0.14" />

      <Bow x={200} y={392} color={ribbon} />
    </svg>
  );
}
