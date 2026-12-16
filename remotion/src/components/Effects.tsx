import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import type { BackgroundSlug, MoodTint, StagePropSpec } from '../types';
import { BackgroundAtmosphere } from './EnvironmentEffects';
import { StageHaloProp } from './HaloEffects';
import { MagicProp } from './MagicEffects';

/** Backward-compatible wrapper delegating to the upgraded 9-biome EnvironmentEffects system. */
export const AmbientEffects: React.FC<{
  background: BackgroundSlug;
  mood: MoodTint;
}> = ({ background, mood }) => {
  const frame = useCurrentFrame();
  return <BackgroundAtmosphere background={background} mood={mood} frame={frame} />;
};

/**
 * Standalone animated 2D storybook vector props & narrative VFX.
 * Styled with the exact dark-brown ink outline (#4D3B2E) and warm cel palette
 * so they integrate seamlessly with the ChibiRig cast and backgrounds.
 */
export const StagePropsLayer: React.FC<{
  props?: StagePropSpec[];
  beatFrame: number;
  beatDurationFrames: number;
}> = ({ props, beatFrame, beatDurationFrames }) => {
  if (!props || props.length === 0) return null;

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 24 }}>
      {props.map((prop, idx) => (
        <SingleStageProp
          key={`${prop.type}-${idx}`}
          prop={prop}
          frame={beatFrame}
          dur={beatDurationFrames}
        />
      ))}
    </div>
  );
};

/** Ornate sculpted Kim Cương Trác ring with jade-ivory metallic shading & cloud engravings */
const DiamondSnareRing: React.FC<{ r: number; rot: number; ink: string; haloId: string }> = ({ r, rot, ink, haloId }) => (
  <g>
    <circle r={r + 22} fill={`url(#${haloId})`} />
    {/* Outer ink contour */}
    <circle r={r} fill="none" stroke={ink} strokeWidth={r * 0.44} />
    {/* Warm metallic pearl-ivory body */}
    <circle r={r} fill="none" stroke="#E5DEC9" strokeWidth={r * 0.31} />
    {/* Sunlit top-left specular bevel */}
    <circle r={r} fill="none" stroke="#FFFDF6" strokeWidth={r * 0.16} strokeDasharray={`${r * 1.9} ${r * 4.6}`} transform="rotate(-135)" strokeLinecap="round" />
    {/* Inner golden filigree groove */}
    <circle r={r} fill="none" stroke="#D9B152" strokeWidth={Math.max(2.5, r * 0.055)} strokeDasharray="10 8" transform={`rotate(${rot * 0.6})`} opacity="0.88" />
    {/* Crisp bright gleam stars */}
    <g transform={`rotate(${rot * 0.35})`}>
      <path d={`M${r * 0.72},${-r * 0.72} l3,-10 l3,10 l10,3 l-10,3 l-3,10 l-3,-10 l-10,-3 Z`} fill="#FFFDF4" />
    </g>
  </g>
);

const SingleStageProp: React.FC<{
  prop: StagePropSpec;
  frame: number;
  dur: number;
}> = ({ prop, frame, dur }) => {
  const INK = '#4D3B2E';

  // 1. KIM CƯƠNG TRÁC (Diamond Snare Ring — recurring plot device!)
  if (prop.type === 'kim-cuong-trac') {
    const startF = prop.atFrame ?? 0;
    const f = Math.max(0, frame - startF);
    const rot = f * 7;

    if (prop.mode === 'throw') {
      const fromX = prop.fromX ?? 1440;
      const fromY = prop.fromY ?? 360;
      const toX = prop.toX ?? 540;
      const toY = prop.toY ?? 620;
      const p = interpolate(f, [0, 26], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.in(Easing.cubic),
      });
      const cx = interpolate(p, [0, 1], [fromX, toX]);
      const cy = interpolate(p, [0, 1], [fromY, toY]) - Math.sin(p * Math.PI) * 90;
      const impactFlash = f >= 24 && f <= 36 ? interpolate(f, [24, 28, 36], [0, 1, 0]) : 0;
      const ringOp = f < 34 ? 1 : interpolate(f, [34, 48], [1, 0], { extrapolateRight: 'clamp' });

      return (
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <radialGradient id="kct-halo-throw">
              <stop offset="0%" stopColor="#FFF7D0" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFD26A" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Motion trail */}
          {p > 0.05 && p < 0.98 && (
            <path
              d={`M ${fromX} ${fromY} Q ${(fromX + toX) / 2} ${(fromY + toY) / 2 - 110} ${cx} ${cy}`}
              fill="none"
              stroke="#FFF6D6"
              strokeWidth="7"
              strokeDasharray="18 12"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}
          {/* Spinning Diamond Ring */}
          <g transform={`translate(${cx}, ${cy}) rotate(${rot})`} opacity={ringOp}>
            <DiamondSnareRing r={42} rot={rot} ink={INK} haloId="kct-halo-throw" />
          </g>
          {/* Impact starburst on Wukong's head */}
          {impactFlash > 0 && (
            <g transform={`translate(${toX}, ${toY}) scale(${0.6 + impactFlash * 0.72})`} opacity={impactFlash}>
              <polygon
                points="0,-78 16,-24 72,-40 28,-4 68,42 12,24 -4,80 -18,22 -74,36 -26,-4 -64,-48 -12,-24"
                fill="#FFF199"
                stroke={INK}
                strokeWidth="5"
                strokeLinejoin="round"
              />
            </g>
          )}
        </svg>
      );
    }

    if (prop.mode === 'suck-staff') {
      const ringX = prop.toX ?? 1020;
      const ringY = prop.toY ?? 460;
      const fromX = prop.fromX ?? 580;
      const fromY = prop.fromY ?? 740;
      const itemKind = prop.stolenItem ?? 'staff';
      const isWater = itemKind === 'water';
      const pullP = interpolate(f, [6, 46], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
      // Water surges forward toward the ring, hits the barrier at f=26, then rebounds backward!
      const waterP = isWater
        ? interpolate(f, [4, 24, 48], [0, 0.82, -0.15], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.inOut(Easing.quad),
          })
        : pullP;
      const itemX = interpolate(waterP, [0, 1], [fromX, ringX]);
      const itemY = interpolate(waterP, [0, 1], [fromY, ringY]);
      const itemRot = interpolate(pullP, [0, 1], [12, 395]);
      const itemScale = isWater
        ? interpolate(f, [4, 24, 48], [0.7, 1.18, 0.45], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
        : interpolate(pullP, [0.7, 1], [1, 0.2], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
      const pulse = 1 + Math.sin(f * 0.25) * 0.07;
      const haloId = `kct-halo-suck-${Math.round(ringX)}-${Math.round(ringY)}`;

      return (
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <radialGradient id={haloId}>
              <stop offset="0%" stopColor="#FFF7D0" stopOpacity="0.62" />
              <stop offset="65%" stopColor="#FFE196" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFD26A" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Swirling suction vortex */}
          <g transform={`translate(${ringX}, ${ringY})`}>
            {/* Pull stream rays from weapon/element to ring */}
            <path
              d={`M${fromX - ringX},${fromY - ringY} Q${(fromX - ringX) * 0.45},${(fromY - ringY) * 0.3 - 60} 0,0`}
              fill="none"
              stroke={isWater ? '#9ADAF0' : itemKind === 'fire' ? '#FFB84D' : '#FFF4C2'}
              strokeWidth="12"
              strokeDasharray="24 18"
              strokeDashoffset={isWater && f > 24 ? -f * 14 : f * 14}
              strokeLinecap="round"
              opacity={pullP < 0.96 ? 0.56 : 0}
            />
            {[0, 1, 2].map((rIdx) => {
              const rp = ((f * 0.032 + rIdx * 0.33) % 1);
              const radius = interpolate(rp, [0, 1], isWater ? [55, 225] : [225, 52]);
              return (
                <circle
                  key={rIdx}
                  r={radius}
                  fill="none"
                  stroke={isWater ? '#9EDCF2' : rIdx === 1 ? '#FFE48C' : '#FFF8DC'}
                  strokeWidth="5"
                  strokeDasharray="28 20"
                  strokeLinecap="round"
                  transform={`rotate(${rot * (rIdx % 2 === 0 ? 1 : -1)})`}
                  opacity={interpolate(rp, [0, 0.3, 1], [0, 0.72, 0.12])}
                />
              );
            })}
            <g transform={`scale(${pulse})`}>
              <DiamondSnareRing r={58} rot={rot} ink={INK} haloId={haloId} />
            </g>
          </g>

          {/* Stolen item specific to the deity/hero */}
          {itemKind === 'staff' && pullP < 0.98 && (
            <g transform={`translate(${itemX}, ${itemY}) rotate(${itemRot}) scale(${itemScale})`} strokeLinejoin="round">
              <rect x="-13" y="-128" width="26" height="256" rx="12" fill="#C83E31" stroke={INK} strokeWidth="6" />
              <rect x="-5" y="-82" width="6" height="164" fill="#EB7B62" opacity="0.55" />
              <rect x="-15" y="-128" width="30" height="46" rx="9" fill="#F2CC59" stroke={INK} strokeWidth="5.5" />
              <line x1="-14" y1="-102" x2="14" y2="-102" stroke={INK} strokeWidth="3.5" />
              <rect x="-15" y="82" width="30" height="46" rx="9" fill="#F2CC59" stroke={INK} strokeWidth="5.5" />
              <line x1="-14" y1="102" x2="14" y2="102" stroke={INK} strokeWidth="3.5" />
            </g>
          )}

          {itemKind === 'weapons' && pullP < 0.98 && (
            <g strokeLinejoin="round" strokeLinecap="round">
              {/* Na Tra's Fire-Tipped Spear (Hỏa Tiêm Thương) */}
              <g transform={`translate(${itemX}, ${itemY}) rotate(${itemRot}) scale(${itemScale})`}>
                <rect x="-8" y="-120" width="16" height="236" rx="7" fill="#B5753C" stroke={INK} strokeWidth="5.5" />
                <path d="M0,-168 L22,-116 L0,-102 L-22,-116 Z" fill="#E8ECEF" stroke={INK} strokeWidth="5.5" />
                <path d="M-24,-108 Q0,-90 24,-108 L14,-82 Q0,-92 -14,-82 Z" fill="#D94532" stroke={INK} strokeWidth="4" />
              </g>
              {/* Na Tra's Universe Ring (Càn Khôn Quyển) */}
              <g transform={`translate(${itemX - 42 * (1 - pullP)}, ${itemY + 34 * (1 - pullP)}) rotate(${-itemRot * 1.2}) scale(${itemScale * 0.85})`}>
                <circle r="38" fill="none" stroke={INK} strokeWidth="18" />
                <circle r="38" fill="none" stroke="#F4C753" strokeWidth="11" />
                <circle r="38" fill="none" stroke="#FFF4B8" strokeWidth="4" strokeDasharray="16 14" />
              </g>
            </g>
          )}

          {itemKind === 'fire' && pullP < 0.98 && (
            <g transform={`translate(${itemX}, ${itemY}) rotate(${itemRot * 0.6}) scale(${itemScale})`} strokeLinejoin="round" strokeLinecap="round">
              {/* Hỏa Đức Tinh Quân's Fire-Spewing Gourd & Flames */}
              <path d="M-64,20 C-80,-34 -26,-80 0,-112 C28,-74 82,-30 62,24 C36,64 -40,64 -64,20 Z" fill="#EC5824" stroke={INK} strokeWidth="5.5" />
              <path d="M-38,18 C-46,-16 -10,-46 4,-74 C24,-44 46,-12 34,20 Z" fill="#FFB838" />
              <path d="M-12,-48 H12 L16,-24 C34,-18 36,12 20,24 C36,42 26,74 0,74 C-26,74 -36,42 -20,24 C-36,12 -34,-18 -16,-24 Z" fill="#C93F2C" stroke={INK} strokeWidth="5.5" />
              <path d="M-20,24 H20" stroke="#F4CB64" strokeWidth="6" />
            </g>
          )}

          {itemKind === 'water' && f < 56 && (
            <g transform={`translate(${itemX}, ${itemY}) scale(${itemScale})`} strokeLinejoin="round" strokeLinecap="round">
              {/* Thủy Đức Tinh Quân's Surging Wave pushed back by the Diamond Ring */}
              <path
                d="M-128,44 C-112,-34 -38,-78 36,-64 C78,-56 106,-20 88,12 C72,38 38,34 46,8 C52,-12 22,-22 0,-10 C-36,8 -54,40 -42,58 L-128,44 Z"
                fill="#5AA6C8"
                stroke={INK}
                strokeWidth="6"
              />
              <path d="M-98,26 C-76,-28 -16,-56 42,-44" fill="none" stroke="#E8F8FC" strokeWidth="7" />
              <circle cx="92" cy="-34" r="11" fill="#BCE8F6" stroke={INK} strokeWidth="4" />
              <circle cx="116" cy="-8" r="8" fill="#BCE8F6" stroke={INK} strokeWidth="3.5" />
              <circle cx="72" cy="-58" r="7" fill="#E8F8FC" stroke={INK} strokeWidth="3" />
            </g>
          )}

          {itemKind === 'sand' && pullP < 0.99 && (
            <g strokeLinejoin="round">
              {/* 18 Golden Kim Đan Sa beads streaming into the vortex */}
              {Array.from({ length: 12 }, (_, idx) => {
                const lag = Math.max(0, Math.min(1, pullP * 1.35 - idx * 0.04));
                const bx = interpolate(lag, [0, 1], [fromX - 40 + (idx % 4) * 26, ringX]);
                const by =
                  interpolate(lag, [0, 1], [fromY - 40 + Math.floor(idx / 4) * 26, ringY]) -
                  Math.sin(lag * Math.PI) * (35 + (idx % 3) * 18);
                const r = interpolate(lag, [0.7, 1], [13, 3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                return (
                  <g key={idx} transform={`translate(${bx}, ${by})`} opacity={lag < 0.98 ? 1 : 0}>
                    <circle r={r} fill="#F5CB58" stroke={INK} strokeWidth="3.5" />
                    <circle cx={-r * 0.3} cy={-r * 0.3} r={r * 0.3} fill="#FFF7CC" />
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      );
    }

    // Showcase or gentle orbit floating ring
    const cx = prop.toX ?? 960;
    const cy = (prop.toY ?? 360) + Math.sin(f / 20) * 10;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="kct-halo-orbit">
            <stop offset="0%" stopColor="#FFF7D0" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFD26A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${cx}, ${cy})`}>
          <DiamondSnareRing r={62} rot={rot} ink={INK} haloId="kct-halo-orbit" />
        </g>
      </svg>
    );
  }

  // 3. POOF SMOKE (Storybook swirled auspicious cloud puff)
  if (prop.type === 'poof-smoke') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0 || f > 42) return null;
    const p = f / 42;
    const sc = interpolate(p, [0, 0.25, 1], [0.25, 1.15, 1.45]);
    const op = interpolate(p, [0, 0.15, 0.7, 1], [0, 0.95, 0.85, 0]);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${sc})`} opacity={op} strokeLinejoin="round" strokeLinecap="round">
          <path
            d="M-74,20 C-98,16 -104,-20 -72,-28 C-74,-66 -28,-82 -2,-58 C24,-86 78,-68 72,-26 C106,-18 98,26 66,32 C50,56 8,54 -10,40 C-30,54 -64,46 -74,20 Z"
            fill="#FBF3DF"
            stroke={INK}
            strokeWidth="5.5"
          />
          <path
            d="M-64,18 C-46,40 -22,38 -8,28 C12,42 44,42 58,24 C74,20 84,8 78,-4 C64,12 42,16 14,14 C-10,20 -42,16 -64,18 Z"
            fill="#E7D3AE"
            opacity="0.7"
          />
          <path d="M-40,-8 C-40,-26 -20,-30 -16,-14 C-14,-4 -24,-2 -26,-10" fill="none" stroke={INK} strokeWidth="4" opacity="0.6" />
          <path d="M24,-16 C40,-18 48,-2 36,6 C28,12 20,2 26,-4" fill="none" stroke={INK} strokeWidth="4" opacity="0.6" />
        </g>
      </svg>
    );
  }

  // 5. TAM MUỘI CHÂN HỎA (fallback for panels — full-stage scenes render unified fire in ChapterVisuals)
  if (prop.type === 'tam-muoi-fire') {
    const flare = (prop.rain ? 1.35 : 1.1) * interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
    const sway = Math.sin(frame * 0.22) * 8;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${flare})`} strokeLinejoin="round">
          <path
            d={`M-92,40 C-112,-24 -56,-84 ${-20 + sway},-142 C0,-94 26,-130 ${40 - sway},-156 C80,-92 112,-24 90,40 Z`}
            fill="#EA5422"
            stroke={INK}
            strokeWidth="6"
          />
          <path d={`M-58,36 C-68,-10 -26,-52 ${sway * 0.7},-94 C24,-58 60,-12 52,36 Z`} fill="#FFB432" />
          <path d={`M-30,34 C-34,4 -12,-24 ${sway * 0.4},-52 C14,-28 32,2 28,34 Z`} fill="#FFF2A0" />
        </g>
      </svg>
    );
  }

  // 6. KIM CÔ HAT / CIRCLET (Hoa mạo gấm đỏ + vòng Kim Cô chạm mây vàng)
  if (prop.type === 'kim-co-hat') {
    const bob = Math.sin(frame / 22) * 8;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="hatGlow">
            <stop offset="0%" stopColor="#FFE89E" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F5BD4E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${prop.x}, ${prop.y + bob}) scale(1.18)`} strokeLinejoin="round" strokeLinecap="round">
          <circle r="92" fill="url(#hatGlow)" />
          {/* Flowing red brocade ribbons behind cap */}
          <path d="M-42,20 Q-76,46 -94,68 L-74,76 Q-56,52 -28,30 Z" fill="#B83B2A" stroke={INK} strokeWidth="5" />
          <path d="M42,20 Q76,46 94,68 L74,76 Q56,52 28,30 Z" fill="#B83B2A" stroke={INK} strokeWidth="5" />
          {/* Embroidered crimson floral cap dome */}
          <path d="M-56,20 C-62,-44 62,-44 56,20 Z" fill="#C94534" stroke={INK} strokeWidth="6" />
          <path d="M-24,-24 Q0,-36 24,-24 M-44,0 Q0,-12 44,0" fill="none" stroke="#F4CB64" strokeWidth="4" opacity="0.85" />
          {/* Jade/gold crown finial */}
          <circle cx="0" cy="-36" r="11" fill="#F2CC59" stroke={INK} strokeWidth="5" />
          <circle cx="0" cy="-36" r="4" fill="#FFF7D6" />
          {/* Ornate Golden Kim Cô Circlet around the brim */}
          <ellipse cx="0" cy="22" rx="64" ry="18" fill="#E8B442" stroke={INK} strokeWidth="6" />
          <ellipse cx="0" cy="20" rx="52" ry="11" fill="#9E3124" stroke={INK} strokeWidth="3.5" />
          {/* Twin curled cloud-ends of the Kim Cô headband in front */}
          <path d="M-24,26 C-16,12 -4,12 -4,24 C-4,32 -14,34 -14,28 M24,26 C16,12 4,12 4,24 C4,32 14,34 14,28" fill="none" stroke="#FFF4C2" strokeWidth="4.5" />
        </g>
      </svg>
    );
  }

  // 7. SỔ SINH TỬ + BÚT LÔNG GẠCH TÊN (Thread-bound classical Chinese ledger)
  if (prop.type === 'so-sinh-tu') {
    const crossP = prop.crossedOut
      ? interpolate(frame, [48, 78], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 0;
    const bob = Math.sin(frame / 26) * 5;
    const brushX = interpolate(crossP, [0, 1], [-44, 60]);
    const brushY = interpolate(crossP, [0, 1], [-48, 52]);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob}) scale(1.65)`} strokeLinejoin="round" strokeLinecap="round">
          {/* Subtle mystical underworld parchment glow */}
          <ellipse cx="0" cy="6" rx="126" ry="120" fill="#78D2C0" opacity="0.16" />
          {/* Stacked page thickness underneath */}
          <rect x="-86" y="-92" width="176" height="192" rx="8" fill="#C9B288" stroke={INK} strokeWidth="5" />
          {/* Aged parchment main ledger cover/open page */}
          <rect x="-92" y="-100" width="178" height="194" rx="7" fill="#F4E7C8" stroke={INK} strokeWidth="5.5" />
          {/* Dark lacquer stitched binding spine */}
          <rect x="-92" y="-100" width="28" height="194" rx="5" fill="#46322A" stroke={INK} strokeWidth="5" />
          {/* Silk thread stitching knots along spine */}
          {[-70, -24, 22, 68].map((sy) => (
            <g key={sy}>
              <line x1="-92" y1={sy} x2="-60" y2={sy} stroke="#F3D89A" strokeWidth="3.5" />
              <circle cx="-68" cy={sy} r="2.5" fill="#F3D89A" />
            </g>
          ))}
          {/* Classical double red-brown ledger frame */}
          <rect x="-54" y="-86" width="128" height="166" fill="none" stroke="#9C4332" strokeWidth="2.8" />
          <rect x="-48" y="-80" width="116" height="154" fill="none" stroke="#9C4332" strokeWidth="1.5" opacity="0.7" />
          {/* Vertical ruled columns (ancient Chinese book layout) */}
          {[-20, 8, 36].map((cx) => (
            <line key={cx} x1={cx} y1="-80" x2={cx} y2="74" stroke="#B87A56" strokeWidth="1.6" opacity="0.65" />
          ))}
          {/* Simulated brush ink characters in vertical columns */}
          <g stroke="#3A281E" strokeWidth="3.6" opacity="0.82">
            <path d="M52,-64 h10 M57,-64 v16 M51,-40 h12 M57,-40 v14 M53,-16 h8 M52,-4 h10 M54,14 h9 M57,14 v18 M52,44 h10" />
            <path d="M22,-64 h10 M24,-52 h8 M27,-52 v16 M22,-26 h10 M24,-12 h8 M27,-12 v18 M22,18 h10 M24,32 h8 M24,48 h9" />
            <path d="M-8,-64 h10 M-5,-50 h8 M-3,-50 v14 M-8,-26 h10 M-6,-14 h8 M-3,-14 v16 M-8,14 h10 M-6,28 h9 M-8,46 h10" />
            <path d="M-36,-62 h10 M-34,-48 h8 M-31,-48 v16 M-36,-22 h10 M-34,-8 h8 M-31,-8 v14 M-36,16 h10 M-34,34 h9" />
          </g>
          {/* Red title cartouche on top-right */}
          <rect x="48" y="-76" width="16" height="22" fill="#B83B2A" opacity="0.85" />
          {/* Dramatic vermilion calligraphy slash crossing out Wukong's name */}
          {crossP > 0 && (
            <g>
              <path
                d={`M-44,-48 Q0,-6 ${brushX},${brushY}`}
                fill="none"
                stroke="#C93324"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {crossP > 0.35 && (
                <path
                  d={`M58,-46 Q4,6 ${interpolate(crossP, [0.35, 1], [58, -44], { extrapolateLeft: 'clamp' })},${interpolate(crossP, [0.35, 1], [-46, 54], { extrapolateLeft: 'clamp' })}`}
                  fill="none"
                  stroke="#C93324"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              )}
              {/* Small vermilion ink splatters */}
              {crossP > 0.6 && (
                <g fill="#C93324" opacity="0.85">
                  <circle cx="-38" cy="36" r="4" />
                  <circle cx="46" cy="40" r="3.2" />
                  <circle cx="14" cy="-38" r="2.8" />
                </g>
              )}
              {/* Animated red-dipped brush tip during slash */}
              {crossP < 0.98 && (
                <g transform={`translate(${brushX + 8}, ${brushY - 6}) rotate(26)`}>
                  <rect x="-5" y="-68" width="10" height="54" rx="4" fill="#9E6838" stroke={INK} strokeWidth="2.8" />
                  <path d="M-6,-14 L6,-14 L0,10 Z" fill="#C93324" stroke={INK} strokeWidth="2" />
                </g>
              )}
            </g>
          )}
        </g>
      </svg>
    );
  }

  // 8. PEACH OR KIM ĐAN GOURD (Bàn Đào Tiên / Hồ Lô Kim Đan)
  if (prop.type === 'peach-gourd') {
    const bob = Math.sin(frame / 22) * 8;
    const isPeach = (prop.mode ?? 'peach') === 'peach';
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob}) scale(1.12)`} strokeLinejoin="round" strokeLinecap="round">
          <circle r="76" fill={isPeach ? 'rgba(255, 198, 200, 0.28)' : 'rgba(255, 220, 128, 0.28)'} />
          {isPeach ? (
            <>
              {/* Woody stem */}
              <path d="M-2,-52 Q4,-72 16,-78" fill="none" stroke="#7A4C2A" strokeWidth="6" />
              {/* Twin veined jade leaves */}
              <path d="M2,-56 Q34,-84 58,-56 Q28,-38 2,-56 Z" fill="#7BA34B" stroke={INK} strokeWidth="4.8" />
              <path d="M6,-56 Q28,-62 46,-56" fill="none" stroke="#537230" strokeWidth="2.6" />
              <path d="M-4,-54 Q-32,-76 -52,-50 Q-24,-36 -4,-54 Z" fill="#8FB558" stroke={INK} strokeWidth="4.5" />
              {/* Lush cel-shaded Immortal Peach */}
              <path
                d="M0,-58 C48,-40 66,12 32,48 C14,64 -14,64 -32,48 C-66,12 -48,-40 0,-58 Z"
                fill="#F5A69E"
                stroke={INK}
                strokeWidth="6"
              />
              {/* Warm cream-gold blush + cel shadow */}
              <path
                d="M0,-54 C-42,-36 -56,10 -28,44 C-14,56 6,58 18,52 C-16,44 -34,8 -22,-26 C-14,-42 -6,-50 0,-54 Z"
                fill="#FCE2B4"
                opacity="0.72"
              />
              <path d="M12,-46 C44,-26 52,16 26,44 C46,24 48,-16 12,-46 Z" fill="#D96A6C" opacity="0.45" />
              <path d="M0,-54 Q-12,-4 0,48" fill="none" stroke="#C76963" strokeWidth="3.5" opacity="0.55" />
              <ellipse cx="-18" cy="-16" rx="9" ry="17" transform="rotate(14 -18 -16)" fill="#FFF8EE" opacity="0.72" />
            </>
          ) : (
            <>
              {/* Sculpted Golden Calabash Elixir Gourd (Hồ Lô Kim Đan) */}
              <path
                d="M-12,-62 H12 L14,-46 C34,-42 38,-14 22,-4 C46,6 54,48 26,64 C10,72 -10,72 -26,64 C-54,48 -46,6 -22,-4 C-38,-14 -34,-42 -14,-46 Z"
                fill="#E3A442"
                stroke={INK}
                strokeWidth="6"
              />
              {/* Cel shadow on right curve */}
              <path d="M14,-40 C28,-32 28,-12 16,-4 C38,8 42,44 18,62 C36,52 44,14 20,-4 C34,-14 30,-38 14,-40 Z" fill="#B87622" opacity="0.52" />
              {/* Sunlit highlight */}
              <ellipse cx="-16" cy="28" rx="9" ry="20" transform="rotate(-10 -16 28)" fill="#FCE5A8" opacity="0.7" />
              <ellipse cx="-12" cy="-24" rx="5" ry="10" fill="#FCE5A8" opacity="0.7" />
              {/* Carved cinnabar stopper */}
              <path d="M-14,-62 H14 L18,-76 H-18 Z" fill="#A63528" stroke={INK} strokeWidth="5" />
              {/* Crimson silk waist cord + bow + hanging tassel */}
              <path d="M-24,-4 Q0,4 24,-4" fill="none" stroke="#B83227" strokeWidth="9" />
              <path d="M-24,-4 Q0,4 24,-4" fill="none" stroke="#F4CB64" strokeWidth="2.5" strokeDasharray="6 6" />
              <path d="M14,-2 Q36,8 30,28 M12,0 Q26,18 20,36" fill="none" stroke="#B83227" strokeWidth="5" />
              <circle cx="14" cy="-2" r="6" fill="#F2CC59" stroke={INK} strokeWidth="3" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // 9. ÁO CÀ SA (Embroidered Ceremonial Kasaya Robe)
  if (prop.type === 'ao-ca-sa') {
    const bob = Math.sin(frame / 24) * 7;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <radialGradient id="kasayaGlow">
            <stop offset="0%" stopColor="#FFE89C" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F0B542" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${prop.x}, ${prop.y + bob}) scale(1.14)`} strokeLinejoin="round" strokeLinecap="round">
          <circle r="102" fill="url(#kasayaGlow)" />
          {/* Draped ceremonial robe silhouette */}
          <path
            d="M-64,-54 C-24,-64 24,-64 64,-54 L84,48 C48,66 -48,66 -84,48 Z"
            fill="#C43B2E"
            stroke={INK}
            strokeWidth="6"
          />
          {/* Cel fold shadows */}
          <path d="M-68,48 L-44,-46 L-26,-44 L-40,56 Z M36,-46 L58,54 L76,46 L56,-48 Z" fill="#96281E" opacity="0.55" />
          {/* Golden patchwork brocade grid ("Phúc điền y") */}
          <g stroke="#EFC457" strokeWidth="5.5" fill="none">
            <path d="M-62,-32 H62 M-70,6 H70 M-76,40 H76" />
            <path d="M-32,-50 L-44,54 M0,-54 V58 M32,-50 L44,54" />
          </g>
          {/* Wide gold brocade collar border */}
          <path d="M-64,-54 C-24,-64 24,-64 64,-54 L58,-34 C22,-42 -22,-42 -58,-34 Z" fill="#EBBF52" stroke={INK} strokeWidth="5" />
          {/* Diagonal sash + jeweled lotus clasp */}
          <path d="M-56,-44 L66,46" stroke="#F4CF67" strokeWidth="14" />
          <path d="M-56,-44 L66,46" stroke={INK} strokeWidth="3.5" strokeDasharray="8 6" opacity="0.45" />
          <circle cx="-18" cy="-16" r="14" fill="#F7DC84" stroke={INK} strokeWidth="4.5" />
          <circle cx="-18" cy="-16" r="6" fill="#3D9B8B" stroke={INK} strokeWidth="2.5" />
        </g>
      </svg>
    );
  }

  // 10. SỔ KIẾP NẠN (Ornate Illustrated Scroll + 81st Red Vermilion Seal)
  if (prop.type === 'so-kiep-nan') {
    const switched = frame > Math.floor(dur * 0.52);
    const pop = switched
      ? interpolate(frame, [Math.floor(dur * 0.52), Math.floor(dur * 0.52) + 12], [1.16, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${pop * 1.15})`} strokeLinejoin="round" strokeLinecap="round">
          {/* Silk brocade backing */}
          <rect x="-120" y="-76" width="240" height="152" rx="6" fill="#C48F47" stroke={INK} strokeWidth="5" />
          {/* Warm parchment sheet */}
          <rect x="-106" y="-64" width="212" height="128" fill="#FAF0D8" stroke={INK} strokeWidth="4" />
          <rect x="-98" y="-56" width="196" height="112" fill="none" stroke="#C89E56" strokeWidth="2" />
          {/* Turned wooden scroll rollers with gold end knobs */}
          {[-126, 108].map((rx, i) => (
            <g key={i}>
              <rect x={rx} y="-88" width="18" height="176" rx="6" fill="#7D4829" stroke={INK} strokeWidth="4.5" />
              <rect x={rx - 3} y="-94" width="24" height="16" rx="4" fill="#E8B84E" stroke={INK} strokeWidth="3.5" />
              <rect x={rx - 3} y="78" width="24" height="16" rx="4" fill="#E8B84E" stroke={INK} strokeWidth="3.5" />
            </g>
          ))}
          {/* Recorded trials brush columns & tiny red check dots */}
          {[-72, -46, -20, 6].map((cx) => (
            <g key={cx}>
              <line x1={cx} y1="-42" x2={cx} y2="36" stroke="#6E523A" strokeWidth="4.5" opacity="0.7" />
              <circle cx={cx} cy="-46" r="3.5" fill="#B83B2A" />
            </g>
          ))}
          {/* 81st trial square vermilion seal stamp */}
          <g transform="translate(56, 8) rotate(-4)">
            <rect
              x="-24"
              y="-24"
              width="48"
              height="48"
              rx="6"
              fill={switched ? '#B83426' : 'none'}
              stroke={switched ? '#7D1E14' : '#B89F82'}
              strokeWidth="4"
              strokeDasharray={switched ? undefined : '6 5'}
            />
            {switched && (
              <>
                <rect x="-18" y="-18" width="36" height="36" rx="3" fill="none" stroke="#F8D8B2" strokeWidth="2" />
                <text x="0" y="7" textAnchor="middle" fontSize="22" fontWeight="900" fill="#FFF2DC" fontFamily="serif">
                  八一
                </text>
              </>
            )}
          </g>
        </g>
      </svg>
    );
  }

  // 12. GOLDEN HALO BURST (Ornate Sacred Lotus Halo for Đấu Chiến Thắng Phật)
  if (prop.type === 'halo-burst') {
    const rot = frame * 0.35;
    const grow = interpolate(frame, [0, 24], [0.2, 1.25], { extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
    const pulse = grow * (0.95 + Math.sin(frame / 24) * 0.05);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 8 }}>
        <defs>
          <radialGradient id="sacredHaloGrad">
            <stop offset="0%" stopColor="#FFF8CC" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#FFE082" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#F5B43B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${pulse})`} opacity="0.9">
          <circle r="270" fill="url(#sacredHaloGrad)" />
          <g transform={`rotate(${rot})`}>
            {/* Concentric engraved gold rings */}
            <circle r="158" fill="none" stroke="#B67B24" strokeWidth="9" opacity="0.6" />
            <circle r="158" fill="none" stroke="#FFF1A8" strokeWidth="5" />
            <circle r="134" fill="none" stroke="#FFE288" strokeWidth="3" strokeDasharray="14 10" />
            {/* Alternating long & short sacred rays */}
            {Array.from({ length: 24 }, (_, idx) => {
              const deg = idx * 15;
              const isLong = idx % 2 === 0;
              return (
                <path
                  key={deg}
                  d={isLong ? 'M-5,-168 L0,-252 L5,-168 Z' : 'M-3,-168 L0,-212 L3,-168 Z'}
                  fill="#FFF2B0"
                  opacity={isLong ? 0.9 : 0.65}
                  transform={`rotate(${deg})`}
                />
              );
            })}
          </g>
        </g>
      </svg>
    );
  }

  if (prop.type === 'god-rays' || prop.type === 'clash-aura' || prop.type === 'treasure-halo') {
    return <StageHaloProp prop={prop} frame={frame} />;
  }

  return <MagicProp prop={prop} frame={frame} dur={dur} />;
};
