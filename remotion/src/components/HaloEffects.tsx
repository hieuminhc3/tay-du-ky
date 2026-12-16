import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { CharacterSlug, EmotionVfx, StagePropSpec } from '../types';

const INK = '#4D3B2E';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export type HaloVfxKind =
  | 'lotus-halo'
  | 'bagua-halo'
  | 'battle-aura'
  | 'demon-aura'
  | 'moon-water-halo';

const LOTUS_SLUGS = new Set<CharacterSlug>([
  'phat-to-nhu-lai',
  'quan-am-bo-tat',
  'van-thu-bo-tat',
  'pho-hien-bo-tat',
  'phat-di-lac',
  'la-han',
]);

const BAGUA_SLUGS = new Set<CharacterSlug>([
  'thai-thuong-lao-quan',
  'bo-de-to-su',
  'thai-at-thien-ton',
  'ngoc-hoang',
]);

const MOON_WATER_SLUGS = new Set<CharacterSlug>([
  'hang-nga',
  'tho-ngoc',
  'dong-hai-long-vuong',
  'thuy-duc-tinh-quan',
]);

const DEMON_SLUGS = new Set<CharacterSlug>([
  'hong-hai-nhi',
  'trau-xanh',
  'dai-bang',
  'gau-den',
  'bach-cot-tinh',
  'hoang-mi-dai-vuong',
  'kim-mao-hong',
  'su-tu-chin-dau',
  'su-tu-xanh',
  'voi-trang',
  'chuot-dia-dung',
  'ho-luc-dai-tien',
  'loc-luc-dai-tien',
  'duong-luc-dai-tien',
]);

export function isHaloVfx(vfx: EmotionVfx): boolean {
  return (
    vfx === 'aura' ||
    vfx === 'lotus-halo' ||
    vfx === 'bagua-halo' ||
    vfx === 'battle-aura' ||
    vfx === 'demon-aura' ||
    vfx === 'moon-water-halo'
  );
}

export function resolveHaloKind(slug: CharacterSlug, vfx: EmotionVfx): HaloVfxKind | null {
  if (
    vfx === 'lotus-halo' ||
    vfx === 'bagua-halo' ||
    vfx === 'battle-aura' ||
    vfx === 'demon-aura' ||
    vfx === 'moon-water-halo'
  ) {
    return vfx;
  }
  if (vfx !== 'aura') return null;
  if (LOTUS_SLUGS.has(slug)) return 'lotus-halo';
  if (BAGUA_SLUGS.has(slug)) return 'bagua-halo';
  if (MOON_WATER_SLUGS.has(slug)) return 'moon-water-halo';
  if (DEMON_SLUGS.has(slug)) return 'demon-aura';
  return 'battle-aura';
}

function demonPalette(slug: CharacterSlug): { core: string; mid: string; rim: string; wisp: string } {
  if (slug === 'hong-hai-nhi') {
    return { core: '#FF8A38', mid: '#D8401E', rim: '#7A1B12', wisp: '#FFD26A' };
  }
  if (slug === 'trau-xanh' || slug === 'su-tu-xanh') {
    return { core: '#68B4C2', mid: '#3A6B82', rim: '#243C4F', wisp: '#B6ECF5' };
  }
  if (slug === 'bach-cot-tinh') {
    return { core: '#8ADEC8', mid: '#488B7C', rim: '#244A44', wisp: '#D8FFF4' };
  }
  return { core: '#B680D4', mid: '#6E4682', rim: '#3B234A', wisp: '#EAC9FF' };
}

/**
 * Character-attached Halo & Aura System (5 faction archetypes in 2D storybook ink-cel style).
 * Rendered behind body & head inside ChibiRig (right above ground shadow) so character contours stay crisp.
 */
export const CharacterHalo: React.FC<{
  slug: CharacterSlug;
  vfx: EmotionVfx;
  frame: number;
  headX: number;
  headY: number;
  bodyX: number;
  groundY: number;
  uid: string;
}> = ({ slug, vfx, frame, headX, headY, bodyX, groundY, uid }) => {
  const kind = resolveHaloKind(slug, vfx);
  if (!kind) return null;

  const fadeIn = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const gradId = `haloGrad-${kind}-${uid}`;

  // 1. LIÊN HOA PHẬT QUANG (Sacred Buddhist Lotus Halo)
  if (kind === 'lotus-halo') {
    const pulse = 1 + Math.sin(frame * 0.09) * 0.035;
    const rotOuter = frame * 0.28;
    const rotInner = -frame * 0.2;
    const cy = headY + 34;
    return (
      <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <radialGradient id={gradId}>
            <stop offset="0%" stopColor="#FFFCE0" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#FFE184" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#F5AE36" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity={fadeIn * 0.92} transform={`translate(${headX}, ${cy}) scale(1.22)`}>
          {/* Warm sacred glow */}
          <circle r={420 * pulse} fill={`url(#${gradId})`} />

          {/* Outer slowly rotating dharma sunburst rays */}
          <g transform={`rotate(${rotOuter})`}>
            <circle r="312" fill="none" stroke="#C98A2C" strokeWidth="7" opacity="0.55" />
            <circle r="312" fill="none" stroke="#FFF4BE" strokeWidth="3.5" strokeDasharray="24 14" opacity="0.85" />
            {Array.from({ length: 24 }, (_, i) => {
              const isLong = i % 2 === 0;
              return (
                <path
                  key={i}
                  transform={`rotate(${i * 15})`}
                  d={isLong ? 'M-6,-320 L0,-395 L6,-320 Z' : 'M-4,-320 L0,-360 L4,-320 Z'}
                  fill="#FFF2B0"
                  opacity={isLong ? 0.8 : 0.52}
                />
              );
            })}
          </g>

          {/* Counter-rotating 12-petal sculpted lotus ring */}
          <g transform={`rotate(${rotInner}) scale(${pulse})`} strokeLinejoin="round">
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 30})`}>
                <path
                  d="M0,-292 C28,-258 32,-216 0,-188 C-32,-216 -28,-258 0,-292 Z"
                  fill={i % 2 === 0 ? '#FFE799' : '#FFF4CC'}
                  stroke="#9C6526"
                  strokeWidth="4.5"
                  opacity="0.72"
                />
                <path d="M0,-278 C10,-252 10,-224 0,-206" fill="none" stroke="#FFFDF5" strokeWidth="2.6" opacity="0.7" />
              </g>
            ))}
            <circle r="218" fill="none" stroke="#FFF5C2" strokeWidth="5" opacity="0.8" />
          </g>

          {/* Gentle rising golden dharma motes & lotus petals */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const p = ((frame * 0.018 + i * 0.17) % 1);
            const mx = Math.sin(i * 2.3 + frame * 0.05) * 280;
            const my = 260 - p * 640;
            const op = Math.sin(p * Math.PI) * 0.82;
            return (
              <path
                key={i}
                d="M0,-14 C8,-4 8,6 0,14 C-8,6 -8,-4 0,-14 Z"
                transform={`translate(${mx}, ${my}) rotate(${frame * 1.6 + i * 45})`}
                fill={i % 2 === 0 ? '#FFF6C4' : '#F8B9B2'}
                stroke="#9C6526"
                strokeWidth="2"
                opacity={op}
              />
            );
          })}
        </g>
      </svg>
    );
  }

  // 2. TIÊN KHÍ BÁT QUÁI (Daoist Bagua & Auspicious Celestial Mist)
  if (kind === 'bagua-halo') {
    const rot = frame * 0.24;
    const pulse = 1 + Math.sin(frame * 0.08) * 0.028;
    const cy = headY + 46;
    const trigrams: Array<[number, number, number]> = [
      [1, 1, 1],
      [0, 1, 1],
      [1, 0, 1],
      [0, 0, 1],
      [1, 1, 0],
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, 0],
    ];
    return (
      <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <radialGradient id={gradId}>
            <stop offset="0%" stopColor="#F4FBF5" stopOpacity="0.62" />
            <stop offset="52%" stopColor="#D7E6B8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#A6C892" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity={fadeIn * 0.92} transform={`translate(${headX}, ${cy}) scale(1.24)`}>
          <circle r={390 * pulse} fill={`url(#${gradId})`} />

          {/* Octagonal Bagua celestial ring */}
          <g transform={`rotate(${rot}) scale(${pulse})`} strokeLinecap="round" strokeLinejoin="round">
            <circle r="310" fill="none" stroke="#7A5622" strokeWidth="7" opacity="0.72" />
            <circle r="310" fill="none" stroke="#F8DC82" strokeWidth="4" opacity="0.95" />
            <circle r="236" fill="none" stroke="#C89C46" strokeWidth="4.5" strokeDasharray="16 12" opacity="0.82" />

            {/* Eight golden trigrams around the perimeter */}
            {trigrams.map((bars, idx) => (
              <g key={idx} transform={`rotate(${idx * 45}) translate(0, -274)`} stroke="#E8BF5A" strokeWidth="6.5">
                {bars.map((solid, row) => {
                  const ry = (row - 1) * 14;
                  return solid ? (
                    <line key={row} x1="-26" y1={ry} x2="26" y2={ry} />
                  ) : (
                    <g key={row}>
                      <line x1="-26" y1={ry} x2="-5" y2={ry} />
                      <line x1="5" y1={ry} x2="26" y2={ry} />
                    </g>
                  );
                })}
              </g>
            ))}
          </g>

          {/* Two drifting auspicious Daoist cloud wisps embracing the figure */}
          {[-1, 1].map((side) => {
            const driftY = Math.sin(frame * 0.07 + side) * 16;
            return (
              <g
                key={side}
                transform={`translate(${side * 255}, ${135 + driftY}) scale(${side * 0.92}, 0.92)`}
                opacity="0.72"
                stroke={INK}
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M-78,12 C-96,-6 -76,-28 -52,-20 C-44,-48 -12,-50 4,-28 C24,-50 62,-36 58,-12 C82,-16 96,4 78,20 C62,32 -56,32 -78,12 Z"
                  fill="#FBF3DF"
                />
                <path d="M-38,-2 C-38,-14 -22,-16 -18,-6 M14,-10 C28,-14 36,-2 24,6" fill="none" strokeWidth="3.5" opacity="0.65" />
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  // 3. KHÍ THẾ CHIẾN THẦN (Heroic Battle Aura with Ink Flames + Ground Pressure Ring)
  if (kind === 'battle-aura') {
    const pulse = 0.9 + Math.sin(frame * 0.28) * 0.1;
    const groundPulse = (frame % 26) / 26;
    return (
      <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <radialGradient id={gradId} cx="50%" cy="66%" r="52%">
            <stop offset="0%" stopColor="#FFF5B0" stopOpacity="0.75" />
            <stop offset="54%" stopColor="#FF9D2E" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#E34B26" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity={fadeIn * 0.88}>
          {/* Ground pressure ring pulsing under feet */}
          <ellipse
            cx={bodyX + 18}
            cy={groundY - 4}
            rx={170 + groundPulse * 140}
            ry={28 + groundPulse * 26}
            fill="none"
            stroke="#FFD666"
            strokeWidth={6 - groundPulse * 3.5}
            opacity={(1 - groundPulse) * 0.72}
          />
          <ellipse cx={bodyX + 24} cy={groundY - 350} rx={340 * pulse} ry={455 * pulse} fill={`url(#${gradId})`} />

          {/* Storybook cel-shaded rising battle flame silhouettes */}
          <g transform={`translate(${bodyX + 24}, ${groundY - 12}) scale(1.24, 1.32)`} strokeLinejoin="round">
            {[-175, -95, 0, 102, 185].map((fx, i) => {
              const h = (i === 2 ? 1.15 : i === 1 || i === 3 ? 0.92 : 0.72) + Math.sin(frame * 0.34 + i * 1.9) * 0.14;
              const skew = Math.sin(frame * 0.22 + i * 1.5) * 6;
              return (
                <g key={i} transform={`translate(${fx}, 0) scale(1, ${h}) skewX(${skew})`}>
                  <path
                    d="M-64,0 C-88,-135 -26,-275 -4,-445 C22,-315 84,-165 62,0 Z"
                    fill={i % 2 === 0 ? '#FFA530' : '#F26B28'}
                    stroke={INK}
                    strokeWidth="4.5"
                    opacity="0.68"
                  />
                  <path
                    d="M-36,0 C-46,-92 -12,-195 0,-305 C14,-210 44,-105 34,0 Z"
                    fill="#FFF0A0"
                    opacity="0.76"
                  />
                </g>
              );
            })}
          </g>

          {/* Crackling sparks & vertical wind energy streaks */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const p = ((frame * 0.048 + i * 0.17) % 1);
            const sx = bodyX - 180 + i * 78 + Math.sin(frame * 0.25 + i * 3) * 20;
            const sy = groundY - 50 - p * 740;
            return (
              <path
                key={i}
                d="M0,-28 L4,-4 L14,0 L4,4 L0,28 L-4,4 L-14,0 L-4,-4 Z"
                transform={`translate(${sx}, ${sy}) scale(${0.65 + (i % 3) * 0.2})`}
                fill={i % 2 === 0 ? '#FFF8CC' : '#FFBF47'}
                opacity={Math.sin(p * Math.PI) * 0.88}
              />
            );
          })}
        </g>
      </svg>
    );
  }

  // 4. YÊU KHÍ / MA QUANG (Storybook Demonic Mist & Will-o-Wisps)
  if (kind === 'demon-aura') {
    const pal = demonPalette(slug);
    const pulse = 0.92 + Math.sin(frame * 0.18) * 0.08;
    const rot = frame * 0.65;
    return (
      <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <radialGradient id={gradId} cx="50%" cy="62%" r="52%">
            <stop offset="0%" stopColor={pal.core} stopOpacity="0.65" />
            <stop offset="56%" stopColor={pal.mid} stopOpacity="0.36" />
            <stop offset="100%" stopColor={pal.rim} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity={fadeIn * 0.88}>
          <ellipse cx={bodyX + 26} cy={groundY - 340} rx={365 * pulse} ry={455 * pulse} fill={`url(#${gradId})`} />

          {/* Swirling ominous mist tendrils around base */}
          <g transform={`translate(${bodyX + 24}, ${groundY - 96}) scale(1.24, 1.28)`} strokeLinejoin="round" strokeLinecap="round">
            {[-1, 1].map((side) => {
              const wave = Math.sin(frame * 0.14 + side) * 22;
              return (
                <path
                  key={side}
                  d={`M${side * 40},95 C${side * 225},${40 + wave} ${side * 270},${-130 - wave} ${side * 165},${-295 + wave} C${side * 215},${-145 - wave} ${side * 145},${-10 + wave} ${side * 25},60 Z`}
                  fill={pal.mid}
                  stroke={INK}
                  strokeWidth="5"
                  opacity="0.72"
                />
              );
            })}
            {/* Jagged dark-magic ring */}
            <circle
              cy="-220"
              r={255 * pulse}
              fill="none"
              stroke={pal.wisp}
              strokeWidth="5"
              strokeDasharray="18 28 8 24"
              transform={`rotate(${rot} 0 -220)`}
              opacity="0.65"
            />
          </g>

          {/* Floating demonic will-o-wisps */}
          {[0, 1, 2, 3, 4].map((i) => {
            const p = ((frame * 0.026 + i * 0.21) % 1);
            const wx = bodyX - 185 + i * 95 + Math.sin(frame * 0.13 + i * 2.4) * 32;
            const wy = groundY - 80 - p * 690;
            const op = Math.sin(p * Math.PI) * 0.86;
            return (
              <g key={i} transform={`translate(${wx}, ${wy})`} opacity={op}>
                <path
                  d="M0,-26 C14,-8 16,12 0,20 C-16,12 -14,-8 0,-26 Z"
                  fill={pal.core}
                  stroke={INK}
                  strokeWidth="3.5"
                />
                <circle cy="2" r="5.5" fill={pal.wisp} />
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  // 5. NGUYỆT QUANG / THỦY QUANG (Lunar Silver Disc & Aqua Water Ripples)
  const pulse = 1 + Math.sin(frame * 0.08) * 0.03;
  const ripple = (frame % 48) / 48;
  const cy = headY + 38;
  return (
    <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
      <defs>
        <radialGradient id={gradId}>
          <stop offset="0%" stopColor="#F5FCFF" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#9EDFF0" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#5AA6C8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g opacity={fadeIn * 0.92} transform={`translate(${headX}, ${cy}) scale(1.22)`}>
        <circle r={390 * pulse} fill={`url(#${gradId})`} />
        {/* Silvery full moon halo ring */}
        <circle r={260 * pulse} fill="#EBF8FC" opacity="0.22" stroke="#9EDBF0" strokeWidth="6" />
        <circle
          r={220 + ripple * 135}
          fill="none"
          stroke="#D4F4FF"
          strokeWidth={5.5 - ripple * 3.5}
          opacity={(1 - ripple) * 0.72}
        />
        {/* Rising pearl bubbles / moon motes */}
        {[0, 1, 2, 3, 4].map((i) => {
          const p = ((frame * 0.02 + i * 0.2) % 1);
          const bx = Math.sin(i * 2.6 + frame * 0.06) * 240;
          const by = 240 - p * 580;
          const r = 10 + (i % 3) * 5;
          return (
            <g key={i} transform={`translate(${bx}, ${by})`} opacity={Math.sin(p * Math.PI) * 0.78}>
              <circle r={r} fill="#D8F6FF" fillOpacity="0.35" stroke="#FFFDF8" strokeWidth="3" />
              <circle cx={-r * 0.3} cy={-r * 0.3} r={r * 0.28} fill="#FFFFFF" />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

/**
 * Stage-level Dynamic Halo VFX rendered behind characters (zIndex: 8):
 * - god-rays: Diagonal enlightenment/truth sunlit beams onto a focal character
 * - clash-aura: Opposing two-tone energy surges colliding at center stage
 * - treasure-halo: Rotating celestial filigree halo around iconic artifacts
 */
export const StageHaloProp: React.FC<{
  prop: Extract<StagePropSpec, { type: 'god-rays' | 'clash-aura' | 'treasure-halo' }>;
  frame: number;
}> = ({ prop, frame }) => {
  // 1. GOD RAYS (Chùm tia Ngộ Đạo / Chân Lý)
  if (prop.type === 'god-rays') {
    const x = prop.x ?? 960;
    const isBlue = prop.color === 'blue';
    const isWarm = prop.color === 'warm';
    const topCol = isBlue ? '#C8EEFF' : isWarm ? '#FFE8B0' : '#FFF8C8';
    const midCol = isBlue ? '#7BC8EE' : isWarm ? '#F7C46C' : '#FFD96B';
    const fadeIn = interpolate(frame, [0, 18], [0, 1], clamp);
    const gradId = `godRayBeam-${Math.round(x)}`;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={topCol} stopOpacity="0.52" />
            <stop offset="68%" stopColor={midCol} stopOpacity="0.22" />
            <stop offset="100%" stopColor={midCol} stopOpacity="0" />
          </linearGradient>
        </defs>
        <g opacity={fadeIn}>
          {[
            { dx: -240, wTop: 110, wBot: 270, phase: 0 },
            { dx: -70, wTop: 150, wBot: 340, phase: 1.4 },
            { dx: 110, wTop: 120, wBot: 290, phase: 2.7 },
            { dx: 260, wTop: 90, wBot: 220, phase: 4.0 },
          ].map((beam, i) => {
            const sway = Math.sin(frame * 0.04 + beam.phase) * 28;
            const op = 0.65 + Math.sin(frame * 0.07 + beam.phase) * 0.25;
            const tx = x + beam.dx * 0.65 + sway * 0.4;
            const bx = x + beam.dx + sway;
            return (
              <polygon
                key={i}
                points={`${tx - beam.wTop / 2},-40 ${tx + beam.wTop / 2},-40 ${bx + beam.wBot / 2},1060 ${bx - beam.wBot / 2},1060`}
                fill={`url(#${gradId})`}
                opacity={op}
              />
            );
          })}
          {/* Sunlit dust motes drifting inside the enlightenment beam */}
          {Array.from({ length: 14 }, (_, i) => {
            const p = ((frame * 0.012 + i * 0.13) % 1);
            const mx = x - 280 + ((i * 89) % 560) + Math.sin(frame * 0.05 + i) * 24;
            const my = 960 - p * 880;
            return (
              <circle
                key={i}
                cx={mx}
                cy={my}
                r={3 + (i % 3) * 1.8}
                fill="#FFFCE0"
                opacity={Math.sin(p * Math.PI) * 0.72}
              />
            );
          })}
        </g>
      </svg>
    );
  }

  // 2. CLASH AURA (Hào quang Đối Chọi Hai Phe)
  if (prop.type === 'clash-aura') {
    const f = Math.max(0, frame - (prop.atFrame ?? 0));
    const fadeIn = interpolate(f, [0, 10], [0, 1], clamp);
    const pulse = 0.85 + Math.sin(f * 0.28) * 0.15;
    const leftHex = prop.leftColor === 'crimson' ? '#F05B38' : '#FFC442';
    const rightHex =
      prop.rightColor === 'gold'
        ? '#FFC442'
        : prop.rightColor === 'crimson'
        ? '#E84A38'
        : prop.rightColor === 'violet'
        ? '#A662D6'
        : '#58B4F2';
    const seamShift = Math.sin(f * 0.35) * 18;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8 }}>
        <defs>
          <radialGradient id="clashLeftAura" cx="28%" cy="62%" r="48%">
            <stop offset="0%" stopColor={leftHex} stopOpacity="0.46" />
            <stop offset="100%" stopColor={leftHex} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="clashRightAura" cx="72%" cy="62%" r="48%">
            <stop offset="0%" stopColor={rightHex} stopOpacity="0.46" />
            <stop offset="100%" stopColor={rightHex} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g opacity={fadeIn}>
          <rect width="1920" height="1080" fill="url(#clashLeftAura)" opacity={pulse} />
          <rect width="1920" height="1080" fill="url(#clashRightAura)" opacity={pulse} />

          {/* Jagged vertical energy pressure seam in center stage */}
          <path
            d={`M${960 + seamShift},80 L${944 - seamShift},280 L${976 + seamShift},460 L${942 - seamShift},680 L${972 + seamShift},880 L${960},1040`}
            fill="none"
            stroke="#FFFDF2"
            strokeWidth={7 * pulse}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.58"
          />
          <path
            d={`M${960 + seamShift},80 L${944 - seamShift},280 L${976 + seamShift},460 L${942 - seamShift},680 L${972 + seamShift},880 L${960},1040`}
            fill="none"
            stroke={leftHex}
            strokeWidth={18 * pulse}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.24"
          />
        </g>
      </svg>
    );
  }

  // 3. TREASURE HALO (Vòng hào quang Pháp Bảo)
  const sc = prop.scale ?? 1;
  const rot = frame * 0.55;
  const pulse = 1 + Math.sin(frame * 0.14) * 0.05;
  const mainCol =
    prop.color === 'jade' ? '#7CE0C8' : prop.color === 'crimson' ? '#FF9468' : '#FFE488';
  const rimCol =
    prop.color === 'jade' ? '#E2FFF8' : prop.color === 'crimson' ? '#FFE2C4' : '#FFF9D8';
  const gradId = `treasureHalo-${Math.round(prop.x)}-${Math.round(prop.y)}`;

  return (
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8 }}>
      <defs>
        <radialGradient id={gradId}>
          <stop offset="0%" stopColor={rimCol} stopOpacity="0.72" />
          <stop offset="58%" stopColor={mainCol} stopOpacity="0.28" />
          <stop offset="100%" stopColor={mainCol} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(${prop.x}, ${prop.y}) scale(${sc * pulse})`}>
        <circle r="190" fill={`url(#${gradId})`} />
        <g transform={`rotate(${rot})`}>
          <circle r="126" fill="none" stroke="#9C6B28" strokeWidth="6" opacity="0.45" />
          <circle r="126" fill="none" stroke={mainCol} strokeWidth="3.5" strokeDasharray="22 14" opacity="0.88" />
          <circle r="98" fill="none" stroke={rimCol} strokeWidth="2.5" strokeDasharray="8 12" opacity="0.75" />
          {[0, 90, 180, 270].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg}) translate(0, -126)`}
              d="M0,-14 L4,-4 L14,0 L4,4 L0,14 L-4,4 L-14,0 L-4,-4 Z"
              fill={rimCol}
              stroke={INK}
              strokeWidth="1.8"
            />
          ))}
        </g>
      </g>
    </svg>
  );
};
