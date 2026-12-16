import React from 'react';
import { interpolate } from 'remotion';
import type { BackgroundSlug, MoodTint } from '../types';

const INK = '#4D3B2E';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

function moodSpeed(mood: MoodTint): number {
  if (mood === 'dramatic') return 1.65;
  if (mood === 'dark') return 1.3;
  if (mood === 'golden' || mood === 'warm') return 0.88;
  return 1.0;
}

/** Reusable storybook swirled cloud wisp for sky/heavenly environments */
const SwirlCloud: React.FC<{ x: number; y: number; scale: number; fill: string; opacity: number; stroke?: string }> = ({
  x,
  y,
  scale,
  fill,
  opacity,
  stroke = INK,
}) => (
  <g
    transform={`translate(${x}, ${y}) scale(${scale})`}
    opacity={opacity}
    stroke={stroke}
    strokeWidth="4.2"
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    <path
      d="M-112,14 C-132,-6 -108,-34 -78,-26 C-68,-62 -20,-66 4,-38 C30,-68 84,-52 80,-16 C114,-24 134,4 110,22 C84,38 -82,38 -112,14 Z"
      fill={fill}
    />
    <path d="M-64,-2 C-64,-18 -42,-22 -36,-8 M18,-14 C36,-18 46,-2 34,8" fill="none" strokeWidth="3.2" opacity="0.55" />
  </g>
);

/** Reusable sculpted peach/lotus petal with gentle ink contour */
const PetalShape: React.FC<{ x: number; y: number; rot: number; scale: number; fill: string; opacity: number }> = ({
  x,
  y,
  rot,
  scale,
  fill,
  opacity,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <path d="M0,-12 C8,-8 10,4 0,14 C-10,4 -8,-8 0,-12 Z" fill={fill} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M0,-8 Q2,0 0,8" fill="none" stroke="#FFFDF6" strokeWidth="1.2" opacity="0.6" />
  </g>
);

/** Reusable bamboo / willow / autumn leaf */
const LeafShape: React.FC<{ x: number; y: number; rot: number; scale: number; fill: string; opacity: number }> = ({
  x,
  y,
  rot,
  scale,
  fill,
  opacity,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`} opacity={opacity}>
    <path d="M-22,0 Q0,-12 24,0 Q0,10 -22,0 Z" fill={fill} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M-16,0 Q2,-2 18,0" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.55" />
  </g>
);

/** Distant storybook bird/crane/bat silhouette */
const DistantBird: React.FC<{ x: number; y: number; scale: number; flap: number; color: string; opacity: number }> = ({
  x,
  y,
  scale,
  flap,
  color,
  opacity,
}) => {
  const wy = -12 * flap;
  return (
    <path
      d={`M-24,${wy} Q-10,${wy - 10} 0,0 Q10,${wy - 10} 24,${wy}`}
      transform={`translate(${x}, ${y}) scale(${scale})`}
      fill="none"
      stroke={color}
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
};

/**
 * Layer 1 (Background Atmosphere, zIndex: 6 — behind characters).
 * 9 bespoke storybook biomes covering all 19 backgrounds, reactive to mood & combat impacts.
 */
export const BackgroundAtmosphere: React.FC<{
  background: BackgroundSlug;
  mood: MoodTint;
  frame: number;
  impactBoost?: number;
}> = ({ background, mood, frame, impactBoost = 0 }) => {
  const spd = moodSpeed(mood);
  const f = frame * spd;

  // =========================================================================
  // 1. THIÊN CUNG & CỔNG TRỜI (thien-dinh, cong-nam-thien-mon, ngu-ma-giam)
  // =========================================================================
  if (
    background === 'thien-dinh' ||
    background === 'cong-nam-thien-mon' ||
    background === 'ngu-ma-giam'
  ) {
    const isWar = mood === 'dramatic' || mood === 'dark';
    const cloud1 = ((f * 0.55 + 180) % 2360) - 220;
    const cloud2 = 2140 - ((f * 0.35 + 640) % 2360);
    const cloud3 = ((f * 0.8 + 1100) % 2360) - 220;
    // Periodic distant horizon lightning flash during dramatic heavenly battles
    const boltCycle = frame % 95;
    const skyFlash =
      isWar && (boltCycle === 18 || boltCycle === 19 || impactBoost > 0.55)
        ? 0.22
        : isWar && boltCycle === 21
        ? 0.12
        : 0;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <radialGradient id="heavenSkyGlow" cx="50%" cy="14%" r="72%">
            <stop offset="0%" stopColor={isWar ? '#FFD199' : '#FFF8DC'} stopOpacity={isWar ? '0.18' : '0.22'} />
            <stop offset="100%" stopColor="#FFE69A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="760" fill="url(#heavenSkyGlow)" />
        {skyFlash > 0 && <rect width="1920" height="620" fill="#FFF8E2" opacity={skyFlash} />}

        {/* Layered swirled storybook clouds */}
        <SwirlCloud x={cloud1} y={135} scale={1.15} fill="#FBF2D8" opacity={isWar ? 0.34 : 0.26} />
        <SwirlCloud x={cloud2} y={230} scale={0.95} fill="#F6E5BE" opacity={isWar ? 0.3 : 0.22} />
        <SwirlCloud x={cloud3} y={320} scale={0.72} fill="#FFF7E2" opacity={0.18} />

        {/* Subtle war embers or golden celestial motes */}
        {Array.from({ length: 12 }, (_, i) => {
          const baseX = ((i * 197 + 90) % 1780) + 70;
          const y = 960 - ((f * (isWar ? 1.25 : 0.52) + i * 95) % 860);
          const x = baseX + Math.sin((f + i * 29) / 30) * (isWar ? 34 : 18);
          const op = Math.sin(((frame + i * 23) % 80) / 80 * Math.PI) * (isWar ? 0.58 : 0.38);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.5 + (i % 3) * 1.4}
              fill={isWar && i % 2 === 0 ? '#FF9A42' : '#FFEBA8'}
              opacity={op}
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 2. LINH SƠN & BÀN TAY PHẬT (tay-thien-linh-son, ban-tay-phat)
  // =========================================================================
  if (background === 'tay-thien-linh-son' || background === 'ban-tay-phat') {
    const cloud1 = ((f * 0.42 + 100) % 2360) - 220;
    const cloud2 = 2140 - ((f * 0.3 + 820) % 2360);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <radialGradient id="linhSonSun" cx="50%" cy="10%" r="76%">
            <stop offset="0%" stopColor="#FFF7C4" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#FFE188" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FFCA5A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="860" fill="url(#linhSonSun)" />

        {/* Soft fan of temple golden rays */}
        <g opacity="0.13" fill="#FFF5BA">
          {[-28, -12, 8, 26].map((deg, i) => (
            <polygon
              key={i}
              points="960,-60 885,960 1035,960"
              transform={`rotate(${deg + Math.sin(frame * 0.025 + i) * 2.5} 960 -60)`}
            />
          ))}
        </g>

        <SwirlCloud x={cloud1} y={165} scale={1.1} fill="#FFF5D6" opacity={0.28} />
        <SwirlCloud x={cloud2} y={270} scale={0.85} fill="#F9E5B2" opacity={0.22} />

        {/* Gently falling sacred pink/gold lotus petals */}
        {Array.from({ length: 10 }, (_, i) => {
          const y = ((f * 0.65 + i * 118) % 1140) - 40;
          const x = ((i * 213 + 80 + f * 0.28 + Math.sin((f + i * 31) / 36) * 38) % 1980) - 30;
          return (
            <PetalShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 1.1 + i * 52) % 360}
              scale={0.75 + (i % 3) * 0.22}
              fill={i % 3 === 0 ? '#FFE694' : '#F8B9BE'}
              opacity={0.54}
            />
          );
        })}

        {/* Rising dharma golden motes */}
        {Array.from({ length: 10 }, (_, i) => {
          const p = ((f * 0.008 + i * 0.19) % 1);
          const x = 140 + ((i * 189) % 1640) + Math.sin(f * 0.04 + i) * 22;
          const y = 960 - p * 820;
          return <circle key={i} cx={x} cy={y} r={3 + (i % 3) * 1.4} fill="#FFF3B2" opacity={Math.sin(p * Math.PI) * 0.62} />;
        })}
      </svg>
    );
  }

  // =========================================================================
  // 3. NAM HẢI PHỔ ĐÀ (nam-hai-pho-da — ocean glints + coastal mist + bamboo leaves)
  // =========================================================================
  if (background === 'nam-hai-pho-da') {
    const mistShift = Math.sin(f * 0.025) * 70;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <radialGradient id="namHaiLight" cx="50%" cy="18%" r="68%">
            <stop offset="0%" stopColor="#FFF7DA" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#A6E0E2" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="seaMist" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#DDF2EE" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#DDF2EE" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="720" fill="url(#namHaiLight)" />

        {/* Shimmering distant ocean glints */}
        {Array.from({ length: 12 }, (_, i) => {
          const gx = 160 + ((i * 163) % 1600) + Math.sin(f * 0.04 + i) * 18;
          const gy = 690 + (i % 4) * 32;
          const op = 0.22 + Math.sin(f * 0.11 + i * 1.7) * 0.2;
          return <ellipse key={i} cx={gx} cy={gy} rx={26 + (i % 3) * 12} ry={3.2} fill="#FFFDF2" opacity={Math.max(0, op)} />;
        })}

        {/* Soft sea mist along horizon */}
        <ellipse cx={960 + mistShift} cy={880} rx="1120" ry="110" fill="url(#seaMist)" />

        {/* Graceful purple-bamboo leaves drifting in sea breeze */}
        {Array.from({ length: 9 }, (_, i) => {
          const x = ((f * 1.35 + i * 240) % 2100) - 90;
          const y = 160 + ((i * 137) % 620) + Math.sin((f + i * 27) / 28) * 36;
          return (
            <LeafShape
              key={i}
              x={x}
              y={y}
              rot={-16 + Math.sin(f * 0.08 + i) * 24}
              scale={0.8 + (i % 3) * 0.22}
              fill={i % 2 === 0 ? '#7CA354' : '#96BA68'}
              opacity={0.58}
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 4. CUNG ĐÂU SUẤT & HỎA VÂN ĐỘNG (cung-dau-suat, hoa-van-dong)
  // =========================================================================
  if (background === 'cung-dau-suat' || background === 'hoa-van-dong') {
    const isFireCave = background === 'hoa-van-dong';
    const flicker = 0.1 + Math.sin(frame * 0.25) * 0.04 + Math.cos(frame * 0.41) * 0.025 + impactBoost * 0.08;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <radialGradient id="furnaceUnderGlow" cx="50%" cy="82%" r="64%">
            <stop offset="0%" stopColor={isFireCave ? '#FF6A1A' : '#FFAE42'} stopOpacity={isFireCave ? flicker + 0.18 : flicker} />
            <stop offset="100%" stopColor="#FF7A21" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#furnaceUnderGlow)" />

        {/* Curling alchemy incense smoke for Cung Đâu Suất */}
        {!isFireCave &&
          [320, 1580].map((sx, idx) => {
            const w = Math.sin(f * 0.05 + idx * 2) * 24;
            return (
              <path
                key={idx}
                d={`M${sx},740 C${sx - 45 + w},620 ${sx + 48 - w},490 ${sx - 20 + w},340 C${sx + 36 - w},220 ${sx - 18},130 ${sx + 10},60`}
                fill="none"
                stroke="#F9E9C6"
                strokeWidth="18"
                strokeLinecap="round"
                opacity="0.16"
              />
            );
          })}

        {/* Rising glowing embers (intense diagonal sparks in Hỏa Vân Động) */}
        {Array.from({ length: isFireCave ? 20 : 12 }, (_, i) => {
          const baseX = ((i * 157 + 140) % 1680) + 120;
          const speed = (isFireCave ? 2.1 : 0.95) + (i % 4) * 0.45;
          const y = 1020 - ((f * speed + i * 74) % 940);
          const x =
            ((baseX + (isFireCave ? f * 0.6 : 0) + Math.sin((f + i * 23) / 20) * 32) % 1960) - 20;
          const op = interpolate(y, [120, 440, 980], [0, isFireCave ? 0.85 : 0.65, 0.12], clamp);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={(isFireCave ? 3.2 : 2.4) + (i % 3) * 1.5}
              fill={i % 3 === 0 ? '#FFF29C' : i % 2 === 0 ? '#FFB23C' : '#FF5E24'}
              opacity={op}
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 5. ĐÔNG HẢI LONG CUNG (dong-hai-long-cung — caustic shafts + bubbles + distant fish)
  // =========================================================================
  if (background === 'dong-hai-long-cung') {
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <linearGradient id="causticShaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B8F2FF" stopOpacity="0.24" />
            <stop offset="65%" stopColor="#72D4EC" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#72D4EC" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Undulating underwater sunlight caustic ribbons */}
        {[260, 660, 1080, 1520].map((cx, i) => {
          const sway = Math.sin(f * 0.04 + i * 1.6) * 44;
          const w = 95 + (i % 2) * 45;
          return (
            <polygon
              key={i}
              points={`${cx - w * 0.55},0 ${cx + w * 0.55},0 ${cx + w + sway},860 ${cx - w + sway},860`}
              fill="url(#causticShaft)"
              opacity={0.7 + Math.sin(f * 0.06 + i) * 0.25}
            />
          );
        })}

        {/* Distant storybook fish silhouettes swimming gently */}
        {[0, 1, 2, 3].map((i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          const rawX = ((f * (0.9 + i * 0.25) + i * 480) % 2120) - 100;
          const fx = dir === 1 ? rawX : 1920 - rawX;
          const fy = 220 + i * 95 + Math.sin(f * 0.07 + i * 2) * 14;
          return (
            <g key={i} transform={`translate(${fx}, ${fy}) scale(${dir * (0.55 + (i % 2) * 0.2)}, ${0.55 + (i % 2) * 0.2})`} opacity="0.24">
              <path d="M-24,0 C-14,-14 14,-14 26,0 C14,14 -14,14 -24,0 Z M-22,0 L-38,-12 L-34,0 L-38,12 Z" fill="#2A6A7E" />
            </g>
          );
        })}

        {/* Clustered rising ocean bubbles */}
        {Array.from({ length: 16 }, (_, i) => {
          const bx = ((i * 139 + 90) % 1760) + 80;
          const y = 1050 - ((f * (1.1 + (i % 4) * 0.35) + i * 92) % 1020);
          const x = bx + Math.sin((f + i * 19) / 22) * 16;
          const r = 4.5 + (i % 4) * 3.2;
          return (
            <g key={i} opacity="0.46">
              <circle cx={x} cy={y} r={r} fill="#C6F2FC" fillOpacity="0.16" stroke="#E0FAFF" strokeWidth="2" />
              <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.26} fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 6. ÂM PHỦ (am-phu — ghostly jade wisps + floor fog + falling paper ash)
  // =========================================================================
  if (background === 'am-phu') {
    const mistX = Math.sin(f / 75) * 80;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <linearGradient id="underworldFog" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#65D6C6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0D1F22" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx={960 + mistX} cy={1030} rx="1180" ry="190" fill="url(#underworldFog)" />

        {/* Sinuous ghostly jade will-o-wisps (ma trơi đuôi dài) */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const wx = 180 + ((i * 317) % 1560) + Math.sin(f * 0.04 + i * 2.1) * 46;
          const wy = 260 + (i % 3) * 185 + Math.cos(f * 0.05 + i * 1.7) * 28;
          const op = 0.34 + Math.sin(f * 0.1 + i * 1.9) * 0.22;
          return (
            <g key={i} transform={`translate(${wx}, ${wy})`} opacity={op}>
              <path
                d={`M0,-22 C12,-6 12,10 0,18 C-12,10 -12,-6 0,-22 Z`}
                fill="#6CEBD4"
                stroke={INK}
                strokeWidth="2.4"
              />
              <path
                d={`M0,-22 Q${Math.sin(f * 0.14 + i) * 14},-42 0,-56`}
                fill="none"
                stroke="#A2FFF0"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.7"
              />
              <circle cy="2" r="4.5" fill="#E6FFF9" />
            </g>
          );
        })}

        {/* Slowly falling underworld paper-ash flakes */}
        {Array.from({ length: 10 }, (_, i) => {
          const y = ((f * 0.55 + i * 116) % 1120) - 30;
          const x = ((i * 223 + Math.sin(f * 0.05 + i) * 40) % 1920 + 1920) % 1920;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="7"
              height="4"
              rx="1"
              transform={`rotate(${(frame * 1.5 + i * 40) % 360} ${x} ${y})`}
              fill="#C8D4CE"
              opacity="0.34"
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 7. HANG YÊU QUÁI, ĐỘNG KIM ĐÂU & SƯ ĐÀ LĨNH (dong-yeu-quai, dong-kim-dau, su-da-linh)
  // =========================================================================
  if (background === 'dong-yeu-quai' || background === 'dong-kim-dau' || background === 'su-da-linh') {
    const isSuDa = background === 'su-da-linh';
    const mistX = Math.sin(f / 80) * 75;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        <defs>
          <linearGradient id="demonCavernMist" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={isSuDa ? '#826498' : '#A6907C'} stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1A1216" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx={960 + mistX} cy={1040} rx="1220" ry="185" fill="url(#demonCavernMist)" />

        {/* Ominous circling mountain birds / demon silhouettes at Sư Đà Lĩnh */}
        {isSuDa &&
          [0, 1, 2, 3].map((i) => {
            const cx = 360 + i * 380 + Math.cos(f * 0.025 + i * 1.7) * 140;
            const cy = 190 + (i % 2) * 85 + Math.sin(f * 0.04 + i) * 24;
            return (
              <DistantBird
                key={i}
                x={cx}
                y={cy}
                scale={0.75 + (i % 2) * 0.25}
                flap={Math.sin(f * 0.22 + i * 2)}
                color="#3A2838"
                opacity={0.48}
              />
            );
          })}

        {/* Windblown mountain grit & eerie dust motes */}
        {Array.from({ length: 12 }, (_, i) => {
          const x = ((f * 1.4 + i * 187) % 2040) - 60;
          const y = 260 + ((i * 113) % 680) + Math.sin(f * 0.06 + i) * 26;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.5 + (i % 3) * 1.3}
              fill={isSuDa ? '#D5B8E8' : '#EBC896'}
              opacity={0.28 + Math.sin(f * 0.09 + i) * 0.14}
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 8. HOA QUẢ SƠN & VƯỜN BÀN ĐÀO (nui-hoa-qua, vuon-ban-dao)
  // =========================================================================
  if (background === 'nui-hoa-qua' || background === 'vuon-ban-dao') {
    const isPeachGarden = background === 'vuon-ban-dao';
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        {/* Distant waterfall mist glow & gliding mountain swallows on Hoa Quả Sơn */}
        {!isPeachGarden && (
          <>
            <ellipse
              cx={960 + Math.sin(f * 0.03) * 35}
              cy={760}
              rx="420"
              ry="75"
              fill="#FFF8E6"
              opacity={0.14 + Math.sin(f * 0.05) * 0.04}
            />
            {[0, 1, 2].map((i) => {
              const bx = ((f * (1.25 + i * 0.22) + i * 620) % 2120) - 100;
              const by = 165 + i * 54 + Math.sin(f * 0.06 + i * 2) * 18;
              return (
                <DistantBird
                  key={i}
                  x={bx}
                  y={by}
                  scale={0.62 + i * 0.12}
                  flap={Math.sin(f * 0.26 + i * 2.1)}
                  color="#6B4D38"
                  opacity={0.44}
                />
              );
            })}
          </>
        )}

        {/* Sculpted pink peach petals tumbling gracefully in the breeze */}
        {Array.from({ length: isPeachGarden ? 14 : 10 }, (_, i) => {
          const y = ((f * (isPeachGarden ? 1.1 : 0.8) + i * 96) % 1160) - 40;
          const x =
            ((i * 193 + 90 + f * (isPeachGarden ? 0.65 : 0.45) + Math.sin((f + i * 29) / 28) * 38) % 1980) - 30;
          return (
            <PetalShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 1.7 + i * 47) % 360}
              scale={0.7 + (i % 3) * 0.24}
              fill={i % 3 === 0 ? '#FBD4D8' : '#F69EB0'}
              opacity={isPeachGarden ? 0.68 : 0.56}
            />
          );
        })}
      </svg>
    );
  }

  // =========================================================================
  // 9. ĐƯỜNG THỈNH KINH, NGŨ HÀNH, TÀ NGUYỆT & XA TRÌ
  // =========================================================================
  if (background === 'nui-ngu-hanh') {
    const cloudFast = ((f * 1.85 + 220) % 2360) - 220;
    const cloudFast2 = 2140 - ((f * 1.25 + 880) % 2360);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        {/* Fast time-lapse passing clouds evoking 500 years sealed under the mountain */}
        <SwirlCloud x={cloudFast} y={140} scale={1.1} fill="#F5E6C8" opacity={0.28} />
        <SwirlCloud x={cloudFast2} y={245} scale={0.85} fill="#E9D4AE" opacity={0.22} />

        {/* Shimmering golden Buddha seal sparks near the mountain peak */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const p = ((frame * 0.02 + i * 0.17) % 1);
          const sx = 960 + Math.sin(i * 2.4 + frame * 0.05) * 190;
          const sy = 360 - p * 220;
          return (
            <path
              key={i}
              d="M0,-9 L2.5,-2.5 L9,0 L2.5,2.5 L0,9 L-2.5,2.5 L-9,0 L-2.5,-2.5 Z"
              transform={`translate(${sx}, ${sy})`}
              fill="#FFE996"
              opacity={Math.sin(p * Math.PI) * 0.72}
            />
          );
        })}

        {/* Swirling seasonal leaves */}
        {Array.from({ length: 8 }, (_, i) => {
          const x = ((f * 1.45 + i * 260) % 2080) - 80;
          const y = 260 + ((i * 127) % 640) + Math.sin(f * 0.07 + i) * 34;
          return (
            <LeafShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 2.2 + i * 55) % 360}
              scale={0.72 + (i % 3) * 0.2}
              fill={i % 2 === 0 ? '#D8A24A' : '#8FA452'}
              opacity={0.52}
            />
          );
        })}
      </svg>
    );
  }

  if (background === 'dong-ta-nguyet-tam-tinh') {
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        {/* Serene white Daoist cranes gliding in distant sky */}
        {[0, 1].map((i) => {
          const bx = ((f * (0.85 + i * 0.18) + i * 940) % 2120) - 100;
          const by = 175 + i * 68 + Math.sin(f * 0.05 + i * 2) * 16;
          return (
            <DistantBird
              key={i}
              x={bx}
              y={by}
              scale={0.95}
              flap={Math.sin(f * 0.18 + i * 1.8)}
              color="#FFF9EB"
              opacity={0.68}
            />
          );
        })}
        {/* Gentle temple incense ribbon */}
        <path
          d={`M960,640 C${920 + Math.sin(f * 0.04) * 28},510 ${1000 - Math.sin(f * 0.04) * 28},380 960,220`}
          fill="none"
          stroke="#FFF7E2"
          strokeWidth="16"
          strokeLinecap="round"
          opacity="0.16"
        />
        {/* Drifting pine needles & warm mountain dust */}
        {Array.from({ length: 9 }, (_, i) => {
          const y = ((f * 0.55 + i * 124) % 1120) - 30;
          const x = ((i * 217 + f * 0.38 + Math.sin(f * 0.04 + i) * 32) % 1960) - 20;
          return (
            <LeafShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 1.1 + i * 48) % 360}
              scale={0.65 + (i % 2) * 0.22}
              fill="#7A9C4E"
              opacity={0.48}
            />
          );
        })}
      </svg>
    );
  }

  if (background === 'nuoc-xa-tri') {
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
        {/* Curling altar incense smoke into twilight sky */}
        {[420, 1480].map((sx, idx) => {
          const w = Math.sin(f * 0.05 + idx * 1.8) * 22;
          return (
            <path
              key={idx}
              d={`M${sx},680 C${sx - 34 + w},550 ${sx + 38 - w},420 ${sx - 16 + w},260`}
              fill="none"
              stroke="#EEDDC2"
              strokeWidth="14"
              strokeLinecap="round"
              opacity="0.2"
            />
          );
        })}
        {/* Warm dusk fireflies / lantern motes */}
        {Array.from({ length: 12 }, (_, i) => {
          const x = 140 + ((i * 179) % 1640) + Math.sin(f * 0.05 + i * 1.9) * 36;
          const y = 320 + ((i * 97) % 560) + Math.cos(f * 0.06 + i * 2.3) * 24;
          const op = 0.28 + Math.sin(frame * 0.14 + i * 2.1) * 0.24;
          return <circle key={i} cx={x} cy={y} r={3.2 + (i % 3) * 1.4} fill="#FFE588" opacity={Math.max(0.05, op)} />;
        })}
      </svg>
    );
  }

  // Default: ĐƯỜNG THỈNH KINH (duong-thinh-kinh — sunlit road dust + autumn leaves)
  return (
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}>
      <defs>
        <radialGradient id="roadSunGlow" cx="76%" cy="14%" r="65%">
          <stop offset="0%" stopColor="#FFF6D2" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFE196" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1920" height="820" fill="url(#roadSunGlow)" />

      {/* Rolling golden dust wisps & autumn leaves along the pilgrimage trail */}
      {Array.from({ length: 10 }, (_, i) => {
        const y = ((f * 0.65 + i * 112) % 1120) - 30;
        const x = ((i * 211 + f * 0.8 + Math.sin((f + i * 27) / 30) * 34) % 1980) - 30;
        return i % 2 === 0 ? (
          <LeafShape
            key={i}
            x={x}
            y={y}
            rot={(frame * 1.6 + i * 44) % 360}
            scale={0.7 + (i % 3) * 0.18}
            fill={i % 4 === 0 ? '#D99E46' : '#8FA452'}
            opacity={0.5}
          />
        ) : (
          <circle key={i} cx={x} cy={y} r={3 + (i % 2) * 1.6} fill="#FFEBB4" opacity={0.38} />
        );
      })}
    </svg>
  );
};

/**
 * Layer 2 (2.5D Foreground Depth Atmosphere, zIndex: 18 — in front of characters).
 * Moves with faster parallax (`stageTx * 0.28`) and hugs frame edges so faces stay 100% clear.
 */
export const ForegroundAtmosphere: React.FC<{
  background: BackgroundSlug;
  mood: MoodTint;
  frame: number;
  stageTx: number;
  impactBoost?: number;
}> = ({ background, mood, frame, stageTx, impactBoost = 0 }) => {
  const spd = moodSpeed(mood);
  const f = frame * spd;
  const parallaxX = stageTx * 0.28;
  const scatter = impactBoost * 22;

  const isHeaven =
    background === 'thien-dinh' ||
    background === 'cong-nam-thien-mon' ||
    background === 'ngu-ma-giam' ||
    background === 'tay-thien-linh-son' ||
    background === 'ban-tay-phat';
  const isFire = background === 'cung-dau-suat' || background === 'hoa-van-dong';
  const isSea = background === 'dong-hai-long-cung';
  const isDarkCave =
    background === 'am-phu' ||
    background === 'dong-yeu-quai' ||
    background === 'dong-kim-dau' ||
    background === 'su-da-linh';
  const isPeach = background === 'nui-hoa-qua' || background === 'vuon-ban-dao';
  const isBamboo = background === 'nam-hai-pho-da';

  return (
    <svg
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 18,
        transform: `translate(${parallaxX.toFixed(1)}px, 0px)`,
      }}
    >
      {/* Heavenly / Linh Sơn foreground corner cloud wisps + close-up golden/lotus petals */}
      {isHeaven && (
        <>
          <SwirlCloud
            x={110 + Math.sin(f * 0.025) * 42 - scatter}
            y={1040}
            scale={1.55}
            fill="#FBF2D8"
            opacity={0.34}
          />
          <SwirlCloud
            x={1820 - Math.sin(f * 0.022) * 42 + scatter}
            y={1048}
            scale={1.45}
            fill="#F6E6C2"
            opacity={0.3}
          />
          {background === 'tay-thien-linh-son' &&
            [0, 1, 2].map((i) => {
              const x = ((f * 1.45 + i * 710) % 2100) - 90;
              const y = i === 1 ? 110 + Math.sin(f * 0.06 + i) * 30 : 940 + Math.sin(f * 0.05 + i) * 30;
              return (
                <PetalShape
                  key={i}
                  x={x}
                  y={y}
                  rot={(frame * 2.1 + i * 80) % 360}
                  scale={1.35}
                  fill={i === 1 ? '#FFE592' : '#F8B9BE'}
                  opacity={0.42}
                />
              );
            })}
        </>
      )}

      {/* Fire cave / furnace foreground sweeping sparks */}
      {isFire &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const x = ((f * (2.6 + (i % 2) * 0.8) + i * 360) % 2100) - 90;
          const y = 1040 - ((f * (2.2 + (i % 3) * 0.5) + i * 190) % 1080);
          return (
            <circle
              key={i}
              cx={x + (i % 2 === 0 ? -scatter : scatter)}
              cy={y}
              r={5 + (i % 3) * 2.2}
              fill={i % 2 === 0 ? '#FFE88A' : '#FF7624'}
              opacity={background === 'hoa-van-dong' ? 0.56 : 0.36}
            />
          );
        })}

      {/* Underwater foreground large bubbles along left/right lens margins */}
      {isSea &&
        [110, 210, 1730, 1825].map((bx, i) => {
          const y = 1120 - ((f * (1.7 + (i % 2) * 0.5) + i * 280) % 1200);
          const x = bx + Math.sin(f * 0.07 + i * 2) * 22;
          const r = 13 + (i % 2) * 6;
          return (
            <g key={i} opacity="0.34">
              <circle cx={x} cy={y} r={r} fill="#D8F8FF" fillOpacity="0.18" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.25} fill="#FFFFFF" />
            </g>
          );
        })}

      {/* Underworld / Demon Caves creeping foreground ground fog ribbons */}
      {isDarkCave && (
        <>
          <ellipse
            cx={420 + Math.sin(f * 0.03) * 90 - scatter}
            cy={1060}
            rx="620"
            ry="76"
            fill={background === 'am-phu' ? '#6EE2D0' : '#967CA8'}
            opacity="0.16"
          />
          <ellipse
            cx={1520 - Math.sin(f * 0.026) * 90 + scatter}
            cy={1068}
            rx="640"
            ry="82"
            fill={background === 'am-phu' ? '#6EE2D0' : '#8A7464'}
            opacity="0.15"
          />
        </>
      )}

      {/* Peach Garden / Hoa Quả Sơn close-up drifting petals (top/bottom edges) */}
      {isPeach &&
        [0, 1, 2, 3].map((i) => {
          const x = ((f * 1.9 + i * 520) % 2120) - 100;
          const y = (i % 2 === 0 ? 115 : 950) + Math.sin(f * 0.06 + i * 2) * 42;
          return (
            <PetalShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 2.4 + i * 75) % 360}
              scale={1.4 + (i % 2) * 0.3}
              fill="#F7A0B2"
              opacity={0.44}
            />
          );
        })}

      {/* Nam Hải Phổ Đà foreground bamboo leaves */}
      {isBamboo &&
        [0, 1, 2].map((i) => {
          const x = ((f * 2.1 + i * 680) % 2120) - 100;
          const y = (i === 1 ? 110 : 945) + Math.sin(f * 0.07 + i) * 35;
          return (
            <LeafShape
              key={i}
              x={x}
              y={y}
              rot={-12 + Math.sin(f * 0.09 + i) * 28}
              scale={1.38}
              fill="#86AD5B"
              opacity={0.44}
            />
          );
        })}

      {/* Outdoor road / mountain foreground windblown leaves */}
      {!isHeaven && !isFire && !isSea && !isDarkCave && !isPeach && !isBamboo &&
        [0, 1, 2].map((i) => {
          const x = ((f * 1.85 + i * 690) % 2120) - 100;
          const y = (i === 1 ? 120 : 955) + Math.sin(f * 0.06 + i * 2) * 36;
          return (
            <LeafShape
              key={i}
              x={x}
              y={y}
              rot={(frame * 2.1 + i * 65) % 360}
              scale={1.32}
              fill={background === 'dong-ta-nguyet-tam-tinh' ? '#7E9E50' : '#D49A48'}
              opacity={0.42}
            />
          );
        })}
    </svg>
  );
};
