import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { ActorPlacement, StagePropSpec } from '../types';
import { HeavenlyHost } from './HeavenlyHost';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = { ...clamp, easing: Easing.inOut(Easing.cubic) };
const INK = '#4D3B2E';

/** Reusable swirled auspicious Somersault Cloud matching boi-canh/thien-dinh.png */
export const StorybookCloud: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`} strokeLinejoin="round" strokeLinecap="round">
    {/* Soft warm outer glow */}
    <ellipse cx="0" cy="6" rx="185" ry="62" fill="#FFE8A3" opacity="0.28" />
    {/* Main scalloped cloud silhouette */}
    <path
      d="M-162,18 C-198,-14 -168,-52 -124,-40 C-112,-92 -46,-102 -12,-60 C24,-108 104,-88 104,-34 C154,-46 196,-4 156,30 C134,54 78,56 44,44 C8,66 -62,64 -92,46 C-128,54 -158,38 -162,18 Z"
      fill="#FBF1D2"
      stroke={INK}
      strokeWidth="7.5"
    />
    {/* Warm ochre-cream underside cel shading */}
    <path
      d="M-148,18 C-118,46 -78,44 -54,32 C-16,52 34,50 64,34 C104,44 140,36 154,18 C134,30 100,26 70,18 C32,32 -28,28 -68,14 C-104,26 -132,24 -148,18 Z"
      fill="#E5C890"
      opacity="0.72"
    />
    {/* Iconic swirled auspicious spirals */}
    <path d="M-98,-8 C-98,-32 -66,-38 -56,-16 C-50,-2 -68,6 -76,-6" fill="none" stroke={INK} strokeWidth="5.5" opacity="0.78" />
    <path d="M18,-26 C44,-34 62,-8 44,10 C30,20 14,8 24,-6" fill="none" stroke={INK} strokeWidth="5.5" opacity="0.78" />
    <path d="M108,-6 C128,-12 138,8 122,18" fill="none" stroke={INK} strokeWidth="5" opacity="0.7" />
  </g>
);

export const ChapterVisuals: React.FC<{
  props?: StagePropSpec[];
  actors: ActorPlacement[];
  frame: number;
  length: number;
  hit?: number;
}> = ({ props, actors, frame: f, length, hit }) => {
  const army = props?.find((p) => p.type === 'heavenly-army');
  const fire = props?.find((p) => p.type === 'tam-muoi-fire');
  const flying = props?.some((p) => p.type === 'can-dau-van') && actors.find((a) => a.slug === 'ton-ngo-khong');
  if (!army && !fire && !flying) return null;

  const track = (t: number) => {
    if (!flying) return { x: 0, y: 0 };
    const p = interpolate(t, [0, length], [0, 1], ease);
    return {
      x: flying.x + p * ((flying.toX ?? flying.x) - flying.x),
      y: flying.y + p * ((flying.toY ?? flying.y) - flying.y),
    };
  };
  const cloud = track(f);
  const blaze = interpolate(f, [0, 12, 31], [0, 0.22, 1], ease) * (fire?.rain ? 1.2 : 1);

  return (
    <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 9 }}>
      {army && <HeavenlyHost frame={f} hit={hit ?? -100} side={army.side} />}

      {/* Cân Đẩu Vân with auspicious cloud curls & wispy trailing cloudlets */}
      {flying && (
        <g>
          {Array.from({ length: 7 }, (_, i) => {
            const past = track(f - (i + 1) * 2.2);
            const r = 24 - i * 2.6;
            const op = 0.88 - i * 0.11;
            return (
              <g key={i} transform={`translate(${past.x - 120 - i * 32}, ${past.y + 34 + Math.sin(i * 2) * 8})`} opacity={op}>
                <path
                  d={`M${-r * 1.4},4 C${-r * 1.6},${-r * 0.8} ${-r * 0.4},${-r * 1.2} ${r * 0.2},${-r * 0.5} C${r * 0.9},${-r * 1.0} ${r * 1.6},${-r * 0.2} ${r * 1.1},${r * 0.5} C${r * 0.5},${r * 0.9} ${-r * 0.8},${r * 0.9} ${-r * 1.4},4 Z`}
                  fill="#FBF1D2"
                  stroke={INK}
                  strokeWidth={Math.max(2.5, 4.5 - i * 0.4)}
                />
              </g>
            );
          })}
          <StorybookCloud x={cloud.x} y={cloud.y + 30} scale={1.02} />
        </g>
      )}

      {/* Unified Storybook Tam Muội Chân Hỏa (no clashing duplicate flame!) */}
      {fire && (
        <g opacity={Math.min(1, blaze)} strokeLinejoin="round">
          <defs>
            <radialGradient id="fire-glow">
              <stop stopColor="#FFDE65" stopOpacity="0.88" />
              <stop offset=".55" stopColor="#F85820" stopOpacity="0.52" />
              <stop offset="1" stopColor="#9C1B12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="960" cy="760" rx="940" ry="680" fill="url(#fire-glow)" />

          {/* Slanting rain streaks when Dragon King tries to douse the fire (making it flare!) */}
          {fire.rain && (
            <g stroke="#B8E4F8" strokeWidth="4" strokeLinecap="round" opacity="0.62">
              {Array.from({ length: 24 }, (_, i) => {
                const rx = ((i * 127 + 60) % 1840) + 40;
                const ry = (f * 22 + i * 87) % 860;
                return <line key={i} x1={rx} y1={ry} x2={rx - 22} y2={ry + 54} />;
              })}
            </g>
          )}

          {/* Layered cel-shaded storybook flame wall */}
          <g transform={`translate(960 915) scale(${Math.min(1.22, blaze)})`}>
            <ellipse cy="-6" rx="710" ry="72" fill="#E85A1E" opacity="0.65" />
            <ellipse cy="-12" rx="600" ry="42" fill="#FFE070" opacity="0.92" />
            {Array.from({ length: 15 }, (_, i) => {
              const x = 84 * (i - 7);
              const h = 0.54 + 0.6 * Math.cos(x / 440) + 0.16 * Math.sin(f * 0.31 + i * 7);
              const sway = Math.sin(f * 0.21 + i * 1.4) * 8;
              return (
                <g key={i} transform={`translate(${x} ${14 * Math.sin(i * 6 + f * 0.1)}) scale(1 ${h}) skewX(${sway})`}>
                  <path
                    d="M-74,0 Q-116,-82 -34,-238 Q-50,-154 -22,-160 Q40,-252 16,-344 Q122,-206 58,-120 Q88,-146 92,-172 Q128,-32 68,0 Z"
                    fill="#E2481A"
                    stroke={INK}
                    strokeWidth="5.5"
                  />
                  <path
                    d="M-58,0 Q-80,-86 -20,-146 Q-44,-48 34,-218 Q90,-96 46,0 Z"
                    fill="#FFA928"
                  />
                  <path d="M-38,0 Q-44,-36 12,-110 Q20,-42 50,0 Z" fill="#FFF19E" />
                </g>
              );
            })}

            {/* Billowing steam clouds when rain hits Samadhi fire */}
            {fire.rain &&
              [-440, -140, 180, 460].map((sx, idx) => {
                const rise = ((f * 4 + idx * 45) % 180);
                const op = Math.sin((rise / 180) * Math.PI) * 0.72;
                return (
                  <g key={idx} transform={`translate(${sx + Math.sin(f * 0.08 + idx) * 24}, ${-240 - rise}) scale(${0.8 + (rise / 180) * 0.45})`} opacity={op}>
                    <path
                      d="M-54,14 C-72,10 -74,-18 -50,-22 C-48,-50 -14,-58 4,-38 C26,-56 62,-42 56,-14 C78,-8 70,22 46,24 C28,38 -36,36 -54,14 Z"
                      fill="#F7EFE0"
                      stroke={INK}
                      strokeWidth="4"
                    />
                  </g>
                );
              })}

            {/* Rising bright embers */}
            {Array.from({ length: 16 }, (_, i) => {
              const p = ((f * 0.024 + i * 0.19) % 1);
              const ex = (i - 7.5) * 86 + Math.sin(f * 0.14 + i * 3) * 34;
              const ey = -40 - p * 460;
              return (
                <circle
                  key={i}
                  cx={ex}
                  cy={ey}
                  r={4 + (i % 3) * 2}
                  fill={i % 2 ? '#FFE784' : '#FF8A2B'}
                  opacity={Math.sin(p * Math.PI) * 0.9}
                />
              );
            })}
          </g>
        </g>
      )}
    </svg>
  );
};

// Ornate Imperial Dragon-Carved Palace Desk ("Ngự Án") matching boi-canh/thien-dinh.png
export const PalaceDesk: React.FC = () => (
  <svg width="960" height="1080" style={{ position: 'absolute', inset: 0, zIndex: 22 }}>
    <defs>
      <linearGradient id="deskTopGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D66B42" />
        <stop offset="100%" stopColor="#A6402B" />
      </linearGradient>
      <linearGradient id="deskWoodGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8F3626" />
        <stop offset="100%" stopColor="#5C2017" />
      </linearGradient>
    </defs>
    <g stroke={INK} strokeWidth="7.5" strokeLinejoin="round" strokeLinecap="round">
      {/* Grounded contact shadow under desk */}
      <ellipse cx="480" cy="1006" rx="418" ry="22" fill="#361E14" opacity="0.34" stroke="none" />

      {/* Heavy carved imperial desk legs with turned bases */}
      <path d="M104,548 H186 V994 H104 Z M774,548 H856 V994 H774 Z" fill="url(#deskWoodGrad)" />
      {/* Gold leg trim & inner recessed panels */}
      <rect x="122" y="594" width="46" height="366" rx="6" fill="#6E281C" stroke="#E5B658" strokeWidth="4" />
      <rect x="792" y="594" width="46" height="366" rx="6" fill="#6E281C" stroke="#E5B658" strokeWidth="4" />
      {/* Carved pedestal feet */}
      <rect x="92" y="968" width="106" height="30" rx="8" fill="#B55033" />
      <rect x="762" y="968" width="106" height="30" rx="8" fill="#B55033" />

      {/* Carved imperial scroll apron under tabletop */}
      <path
        d="M114,552 H846 V724 C774,724 756,648 708,632 H252 C204,648 186,724 114,724 Z"
        fill="url(#deskWoodGrad)"
      />
      {/* Gold filigree cloud-scroll brackets on apron */}
      <path
        d="M140,688 C178,682 198,632 246,612 H714 C762,632 782,682 820,688"
        fill="none"
        stroke="#EBBF5E"
        strokeWidth="5.5"
      />
      {/* Central gilded imperial medallion on apron */}
      <ellipse cx="480" cy="594" rx="58" ry="24" fill="#B3432D" stroke="#F0C766" strokeWidth="4.5" />
      <path d="M446,594 Q464,580 480,594 Q496,608 514,594" fill="none" stroke="#FCE39E" strokeWidth="4" />

      {/* Beveled lacquer tabletop */}
      <path d="M78,468 H882 L914,522 H46 Z" fill="url(#deskTopGrad)" />
      <rect x="46" y="518" width="868" height="44" rx="10" fill="#B3462E" />
      <path d="M68,536 H892" stroke="#F0C664" strokeWidth="5" />
      {/* Brass corner clasps */}
      <rect x="52" y="520" width="28" height="40" rx="4" fill="#E8B84E" strokeWidth="4" />
      <rect x="880" y="520" width="28" height="40" rx="4" fill="#E8B84E" strokeWidth="4" />

      {/* Imperial tabletop props: rolled yellow decree scroll + jade seal + brush stand */}
      <g transform="translate(215, 488)" strokeWidth="4.5">
        <rect x="-78" y="-16" width="156" height="24" rx="11" fill="#F2D074" />
        <rect x="-86" y="-18" width="14" height="28" rx="4" fill="#8C3A26" />
        <rect x="72" y="-18" width="14" height="28" rx="4" fill="#8C3A26" />
        <rect x="-12" y="-17" width="24" height="26" fill="#C43B2E" />
      </g>
      {/* Imperial Jade Seal (Ngọc Tỷ) */}
      <g transform="translate(740, 486)" strokeWidth="4.5">
        <rect x="-34" y="-12" width="68" height="28" rx="5" fill="#E9D69B" />
        <path d="M-20,-12 C-20,-34 20,-34 20,-12 Z" fill="#D4B562" />
        <path d="M22,2 Q46,12 42,30" fill="none" stroke="#C43B2E" strokeWidth="5" />
      </g>
      {/* Porcelain inkwell & brush on table */}
      <g transform="translate(625, 492)" strokeWidth="4">
        <ellipse cx="0" cy="4" rx="34" ry="12" fill="#463E4A" />
        <ellipse cx="0" cy="2" rx="22" ry="7" fill="#231E26" />
      </g>
    </g>
  </svg>
);
