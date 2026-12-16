import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { ChibiRig } from './ChibiRig';

const INK = '#4D3B2E';
const travelers = ['ton-ngo-khong', 'duong-tang', 'tru-bat-gioi', 'sa-tang'] as const;
const goldCap = 'linear-gradient(90deg,#8C551E,#E4AB4B 26%,#FFF2B2 48%,#D49332 76%,#7D4917)';

// Winding silk-road curve across the 1560px map scroll (east -> west: right to left)
const road = (x: number) =>
  366 + 24 * Math.sin(x / 92) + 8 * Math.sin(x / 46) - 82 * Math.max(0, (x - 1445) / 120);

const trailPath = (endX: number) =>
  Array.from({ length: 140 }, (_, i) => {
    const x = 1575 + ((endX - 1575) * i) / 139;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${road(x).toFixed(1)}`;
  }).join(' ');

/** Turned lacquered wooden scroll roller with antique brass end-caps */
export const ScrollRoller: React.FC<{ x: number; top?: number; height?: number }> = ({
  x,
  top = 64,
  height = 478,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - 15,
      top,
      width: 30,
      height,
      background: 'linear-gradient(90deg,#4A2218,#A3452A 28%,#7A2B1D 62%,#3E1B13)',
      border: `3px solid ${INK}`,
      boxShadow: '0 8px 18px rgba(58, 34, 20, 0.36)',
      borderRadius: 9,
      boxSizing: 'border-box',
    }}
  >
    {[0, height - 56].map((y) => (
      <div
        key={y}
        style={{
          position: 'absolute',
          left: -8,
          top: y - 3,
          width: 40,
          height: 54,
          borderRadius: 8,
          background: goldCap,
          border: `3px solid ${INK}`,
          boxShadow: 'inset 0 5px rgba(255,255,255,0.45), inset 0 -5px rgba(105,54,18,0.45)',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ marginTop: 12, height: 22, borderBlock: '3px double #7C4418' }} />
      </div>
    ))}
  </div>
);

/** 2D storybook ink-cel medallion badge matching boi-canh/*.png (no clashing 3D raster) */
const StorybookBadge: React.FC<{ kind: 'turtle' | 'pilgrimage' }> = ({ kind }) => (
  <svg width="144" height="144" viewBox="0 0 144 144">
    <g strokeLinejoin="round" strokeLinecap="round">
      {/* Outer gilded medallion rim */}
      <circle cx="72" cy="72" r="66" fill="#E8B84E" stroke={INK} strokeWidth="5.5" />
      <circle cx="72" cy="72" r="56" fill={kind === 'turtle' ? '#366E6A' : '#B83B2A'} stroke={INK} strokeWidth="4" />
      <circle cx="72" cy="72" r="50" fill="none" stroke="#F8DF9C" strokeWidth="2.5" strokeDasharray="7 5" opacity="0.7" />

      {kind === 'turtle' ? (
        <g transform="translate(72, 74)">
          {/* Stylized turquoise river waves */}
          <path d="M-46,20 Q-30,6 -16,18 Q0,4 16,18 Q30,6 46,20 L40,36 Q0,48 -40,36 Z" fill="#6BB1B0" stroke={INK} strokeWidth="3.5" />
          <path d="M-36,28 Q-18,18 0,26 Q18,18 36,28" fill="none" stroke="#E8F6EE" strokeWidth="3" />
          {/* Cute 2D storybook White Turtle (Rùa trắng) */}
          {/* Flippers */}
          <path d="M-16,6 C-34,14 -38,24 -24,26 C-12,26 -6,16 -8,8 Z" fill="#F8F0DC" stroke={INK} strokeWidth="3.5" />
          <path d="M22,8 C36,14 40,22 28,24 C18,24 14,16 14,10 Z" fill="#F8F0DC" stroke={INK} strokeWidth="3.5" />
          {/* Head */}
          <path d="M-18,-2 C-24,-18 -40,-20 -44,-8 C-46,2 -34,8 -20,6 Z" fill="#FBF5E6" stroke={INK} strokeWidth="3.8" />
          <circle cx="-35" cy="-9" r="3" fill={INK} />
          <path d="M-42,-4 Q-36,-1 -30,-3" fill="none" stroke={INK} strokeWidth="2.2" />
          {/* Domed white jade shell */}
          <path d="M-22,6 C-22,-22 26,-26 36,4 C20,12 -10,12 -22,6 Z" fill="#FCF7EB" stroke={INK} strokeWidth="4" />
          <path d="M-16,4 Q8,-4 32,4" fill="none" stroke="#DFC07A" strokeWidth="3" />
          <path d="M-6,-14 L4,-4 L18,-12 M4,-4 L4,6" fill="none" stroke="#D1AA58" strokeWidth="2.8" />
        </g>
      ) : (
        /* Pilgrimage "81 Kiếp Nạn" mountain & swirling auspicious cloud emblem */
        <g transform="translate(72, 74)">
          <path d="M-40,22 L-16,-20 L4,8 L20,-14 L42,22 Z" fill="#8C9E4C" stroke={INK} strokeWidth="3.8" />
          <path d="M-16,-20 L-4,22 L-40,22 Z" fill="#A6B95E" opacity="0.7" />
          {/* Swirling golden cloud across peak */}
          <path
            d="M-38,16 C-46,4 -32,-6 -20,0 C-14,-14 10,-14 14,0 C28,-6 44,6 36,18 C24,26 -24,26 -38,16 Z"
            fill="#FBF2DA"
            stroke={INK}
            strokeWidth="3.5"
          />
          <path d="M-12,8 C-12,0 0,-2 2,6 M14,8 C22,4 28,12 20,16" fill="none" stroke={INK} strokeWidth="2.6" opacity="0.7" />
          {/* Sun / Dharma disc behind peaks */}
          <circle cx="0" cy="-24" r="11" fill="#F6D16C" stroke={INK} strokeWidth="3" />
        </g>
      )}
    </g>
  </svg>
);

/** Custom 2D storybook illustrated map inside the scroll (100% synced with boi-canh/*.png) */
const StorybookMapArt: React.FC = () => (
  <svg
    width="1560"
    height="424"
    viewBox="0 0 1560 424"
    style={{ position: 'absolute', left: 170, top: 90 }}
  >
    <defs>
      <linearGradient id="mapParchment" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F5E3BD" />
        <stop offset="55%" stopColor="#EED4A2" />
        <stop offset="100%" stopColor="#E1BE82" />
      </linearGradient>
      <linearGradient id="mapRiver" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#6592A6" />
        <stop offset="50%" stopColor="#85B5C7" />
        <stop offset="100%" stopColor="#5D889C" />
      </linearGradient>
    </defs>

    {/* Warm antique parchment terrain */}
    <rect width="1560" height="424" fill="url(#mapParchment)" />

    {/* Subtle cartography terrain contours & warm hill washes */}
    <g fill="none" stroke="#C59D63" strokeWidth="2" opacity="0.45">
      <path d="M0,175 Q390,145 780,175 T1560,165" />
      <path d="M0,335 Q420,360 840,330 T1560,345" />
    </g>

    {/* Distant misty mountain range (soft cel wash) */}
    <path
      d="M0,148 L95,78 L180,122 L270,54 L365,118 L480,46 L595,120 L710,62 L830,124 L955,58 L1075,116 L1200,72 L1330,124 L1445,68 L1560,115 L1560,170 L0,170 Z"
      fill="#C9A874"
      opacity="0.48"
    />

    {/* Midground olive-sage hills with clean #4D3B2E ink outlines (matching nui-hoa-qua.png) */}
    <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
      {[
        { x: 350, y: 150, w: 190, h: 98, c: '#96A654', s: '#74853B' },
        { x: 560, y: 158, w: 220, h: 112, c: '#8B9D4B', s: '#6B7C35' },
        { x: 865, y: 152, w: 210, h: 102, c: '#96A654', s: '#74853B' },
        { x: 1085, y: 156, w: 185, h: 92, c: '#8B9D4B', s: '#6B7C35' },
      ].map((m, i) => (
        <g key={i} transform={`translate(${m.x}, ${m.y})`}>
          <path d={`M${-m.w / 2},0 Q${-m.w * 0.16},${-m.h} 0,${-m.h} Q${m.w * 0.18},${-m.h} ${m.w / 2},0 Z`} fill={m.c} />
          <path d={`M0,${-m.h} Q${m.w * 0.18},${-m.h} ${m.w / 2},0 L${m.w * 0.08},0 Z`} fill={m.s} stroke="none" opacity="0.65" />
        </g>
      ))}
    </g>

    {/* Winding Thông Thiên Hà / Western River on the left */}
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M205,-10 C155,70 250,130 185,205 C120,280 230,340 165,434 L82,434 C142,340 36,280 105,205 C165,130 78,70 130,-10 Z"
        fill="url(#mapRiver)"
        stroke={INK}
        strokeWidth="4"
      />
      {/* Stylized white water ripples */}
      <g fill="none" stroke="#E8F4F5" strokeWidth="3.5" opacity="0.8">
        <path d="M150,48 Q166,40 182,48" />
        <path d="M138,142 Q158,134 178,142" />
        <path d="M124,242 Q146,232 168,242" />
        <path d="M136,348 Q156,338 176,348" />
      </g>
      {/* Small wooden bridge across the river */}
      <g transform="translate(132, 315) rotate(-8)" stroke={INK} strokeWidth="3">
        <path d="M-56,0 Q0,-16 56,0 L56,14 Q0,-2 -56,14 Z" fill="#B57B45" />
        <line x1="-36" y1="-6" x2="-36" y2="12" />
        <line x1="0" y1="-10" x2="0" y2="8" />
        <line x1="36" y1="-6" x2="36" y2="12" />
      </g>
    </g>

    {/* Landmarks along the route (drawn in boi-canh storybook architectural style) */}
    {/* 1. Western Linh Sơn Golden Pagoda (far left top) */}
    <g transform="translate(76, 128)" stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <rect x="-24" y="-12" width="48" height="32" fill="#C44E36" />
      <path d="M-38,-12 Q0,-26 38,-12 L28,-22 H-28 Z" fill="#E8AE44" />
      <rect x="-16" y="-36" width="32" height="16" fill="#C44E36" />
      <path d="M-28,-36 Q0,-52 28,-36 L16,-48 H-16 Z" fill="#E8AE44" />
      <line x1="0" y1="-58" x2="0" y2="-48" strokeWidth="3.5" />
    </g>

    {/* 2. Mid-route Mountain Pagoda */}
    <g transform="translate(550, 142)" stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <rect x="-22" y="-10" width="44" height="28" fill="#B84B34" />
      <path d="M-34,-10 Q0,-22 34,-10 L24,-19 H-24 Z" fill="#E2A842" />
      <rect x="-15" y="-32" width="30" height="14" fill="#B84B34" />
      <path d="M-24,-32 Q0,-46 24,-32 L14,-42 H-14 Z" fill="#E2A842" />
      <rect x="-9" y="-48" width="18" height="10" fill="#B84B34" />
      <path d="M-16,-48 Q0,-60 16,-48 Z" fill="#E2A842" />
    </g>

    {/* 3. Mountain Shrine / Cave Gate */}
    <g transform="translate(920, 152)" stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <path d="M-34,12 L-22,-22 H22 L34,12 Z" fill="#B89B74" />
      <path d="M-12,12 V-6 A12,12 0 0,1 12,-6 V12 Z" fill="#3D2B22" />
      <path d="M-36,-22 Q0,-36 36,-22 Z" fill="#C85338" />
    </g>

    {/* 4. Eastern Trường An City Gate (right side, matching duong-thinh-kinh.png) */}
    <g transform="translate(1395, 162)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
      {/* Rampart wall */}
      <path d="M-120,24 V-16 H-98 V-8 H-82 V-16 H-60 V-8 H-44 V-16 H96 V-8 H114 V-16 H136 V24 Z" fill="#D5B98E" />
      {/* Gatehouse arch */}
      <path d="M-28,24 V-4 A28,28 0 0,1 28,-4 V24 Z" fill="#5C3A28" />
      {/* Wooden tower & curved tile roof */}
      <rect x="-46" y="-48" width="92" height="32" fill="#B84732" />
      <path d="M-64,-48 Q0,-64 64,-48 L48,-62 H-48 Z" fill="#5E524A" />
      <rect x="-32" y="-76" width="64" height="18" fill="#B84732" />
      <path d="M-48,-76 Q0,-92 48,-76 L32,-88 H-32 Z" fill="#E5AE47" />
    </g>

    {/* Storybook pine & peach tree clusters */}
    {[
      [268, 175, 0.85, '#7FA048'],
      [440, 165, 0.72, '#F4A2A8'],
      [730, 170, 0.82, '#7FA048'],
      [1155, 168, 0.78, '#7FA048'],
      [405, 368, 0.9, '#7FA048'],
      [1045, 372, 0.88, '#8BA84E'],
      [1455, 360, 0.95, '#7FA048'],
    ].map(([tx, ty, sc, col], idx) => (
      <g key={idx} transform={`translate(${tx}, ${ty}) scale(${sc})`} stroke={INK} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M-5,22 L-3,0 H3 L5,22 Z" fill="#8C5934" />
        <path
          d="M-26,0 C-34,-14 -20,-28 -6,-24 C0,-38 22,-36 24,-20 C36,-16 34,2 18,4 C6,10 -16,10 -26,0 Z"
          fill={col as string}
        />
      </g>
    ))}

    {/* Swirled auspicious storybook clouds along top & bottom edges */}
    {[
      [340, 44, 0.65],
      [760, 38, 0.72],
      [1180, 46, 0.68],
      [660, 386, 0.62],
      [1240, 388, 0.65],
    ].map(([cx, cy, sc], idx) => (
      <g key={idx} transform={`translate(${cx}, ${cy}) scale(${sc})`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M-84,12 C-102,-4 -84,-26 -60,-20 C-52,-46 -18,-50 0,-30 C18,-54 58,-42 56,-16 C82,-22 100,-2 82,16 C64,28 -62,28 -84,12 Z"
          fill="#FBF1D6"
        />
        <path d="M-48,0 C-48,-14 -30,-16 -26,-4 M12,-10 C26,-14 34,-2 24,6" fill="none" strokeWidth="3" opacity="0.65" />
      </g>
    ))}

    {/* Subtle warm parchment edge vignette inside map */}
    <rect width="1560" height="424" fill="none" stroke="#8C592C" strokeWidth="14" opacity="0.24" />
  </svg>
);

export const PilgrimScroll: React.FC<{ stopX: number; badge?: 'turtle' | 'pilgrimage' }> = ({
  stopX,
  badge = 'pilgrimage',
}) => {
  const f = useCurrentFrame();
  const ease = (a: number, b: number) =>
    interpolate(f, [a, b], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    });
  const left = 1720 - 1550 * ease(0, 16);
  const target = Math.max(460, Math.min(1140, stopX));
  const head = target + Math.min(480, 1180 - target) * (1 - ease(13, 62));
  const badgeP = ease(50, 60);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(90px 190px 566px ${left}px)`, background: '#C69754' }}>
        <StorybookMapArt />
        <div
          style={{
            position: 'absolute',
            left: 170,
            top: 90,
            width: 1560,
            height: 424,
            boxShadow: 'inset 0 0 34px 8px rgba(77, 50, 24, 0.32)',
            borderBlock: `6px double ${INK}`,
            boxSizing: 'border-box',
          }}
        />
        <svg width="1920" height="1080" style={{ position: 'absolute' }}>
          {/* Dotted future road ahead */}
          <path d={trailPath(248)} stroke="#6B4628" strokeWidth="6" strokeDasharray="2 14" strokeLinecap="round" fill="none" opacity="0.72" />
          {/* Completed pilgrimage trail in cinnabar red with warm gold backing */}
          <path d={trailPath(head)} stroke="#FFF0BE" strokeWidth="12" strokeLinecap="round" fill="none" />
          <path d={trailPath(head)} stroke="#B83426" strokeWidth="6.5" strokeLinecap="round" fill="none" />
          {/* Milestone dots passed */}
          {[1570, 1300, 1040, 790, 560]
            .filter((x) => x > head)
            .map((x) => (
              <circle key={x} cx={x} cy={road(x)} r="8.5" fill="#C43B2A" stroke="#FFF4CE" strokeWidth="3" />
            ))}
          {/* Glowing active marker at head of column */}
          <circle cx={head} cy={road(head)} r={12 + 3 * Math.cos(f * 0.38)} fill="#FFF4B8" stroke="#B83426" strokeWidth="3.5" />
        </svg>

        {/* Four Chibi Pilgrims walking west — smooth stop aligned to stride bottom */}
        {travelers.map((slug, i) => {
          const x = head + i * 130 + 24;
          const arrived = f >= 60;
          return (
            <ChibiRig
              key={slug}
              slug={slug}
              flipX
              x={x}
              y={road(x) - 4}
              scale={0.36}
              beatFrame={arrived ? f : f + i * 4}
              expression={i === 0 ? 'vui' : 'binh-thuong'}
              mouth={i === 0 ? 'cuoi' : 'none'}
              vfx={i === 0 && f >= 54 ? 'sparkle' : 'none'}
              action={arrived ? 'idle' : 'walk'}
            />
          );
        })}

        {/* 2D Storybook Medallion Badge at the stop */}
        <div
          style={{
            position: 'absolute',
            left: head - 184,
            top: 218,
            width: 144,
            height: 144,
            opacity: badgeP,
            transform: `scale(${badgeP + 0.14 * Math.sin(badgeP * Math.PI)}) translateY(${3.5 * Math.sin(f * 0.22)}px)`,
            filter: 'drop-shadow(0 6px 10px rgba(77, 45, 22, 0.35))',
          }}
        >
          <StorybookBadge kind={badge} />
        </div>

        {/* Soft rolling shadow near unrolling left edge */}
        <div
          style={{
            position: 'absolute',
            top: 90,
            left: left - 5,
            width: 66,
            height: 424,
            background: 'linear-gradient(90deg, rgba(61, 34, 16, 0.42), transparent)',
          }}
        />
      </AbsoluteFill>
      <ScrollRoller x={left} />
      <ScrollRoller x={1730} />
    </AbsoluteFill>
  );
};
