import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import type { BackgroundSlug, MoodTint, StagePropSpec } from '../types';
import { MagicProp } from './MagicEffects';

/**
 * Subtle, atmospheric ambient VFX tailored to each background so every scene "breathes"
 * without ever distracting from the narration or characters.
 */
export const AmbientEffects: React.FC<{
  background: BackgroundSlug;
  mood: MoodTint;
}> = ({ background, mood }) => {
  const frame = useCurrentFrame();

  // 1. Heavenly clouds & golden dust motes
  if (
    background === 'thien-dinh' ||
    background === 'cong-nam-thien-mon' ||
    background === 'ngu-ma-giam' ||
    background === 'tay-thien-linh-son' ||
    background === 'ban-tay-phat' ||
    background === 'nam-hai-pho-da'
  ) {
    const isGolden =
      background === 'tay-thien-linh-son' ||
      background === 'ban-tay-phat' ||
      mood === 'golden';
    const cloudDrift1 = ((frame * 0.45) % 2200) - 200;
    const cloudDrift2 = ((frame * 0.25 + 900) % 2200) - 200;

    return (
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        <defs>
          <radialGradient id="godRay" cx="50%" cy="15%" r="70%">
            <stop offset="0%" stopColor={isGolden ? '#FFE69A' : '#FFF8E0'} stopOpacity={isGolden ? '0.24' : '0.12'} />
            <stop offset="100%" stopColor="#FFE69A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="720" fill="url(#godRay)" />

        {/* Soft drifting cloud wisps */}
        <g opacity="0.22" fill="#FFFDF5">
          <ellipse cx={cloudDrift1} cy={145} rx={190} ry={34} />
          <ellipse cx={cloudDrift1 + 90} cy={135} rx={120} ry={28} />
          <ellipse cx={1920 - cloudDrift2} cy={225} rx={210} ry={32} />
        </g>

        {/* Subtle floating golden motes */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const baseX = ((i * 217 + 130) % 1760) + 80;
          const speed = 0.45 + (i % 3) * 0.22;
          const y = 960 - ((frame * speed + i * 110) % 860);
          const x = baseX + Math.sin((frame + i * 31) / 38) * 18;
          const op = Math.sin(((frame + i * 25) % 90) / 90 * Math.PI) * (isGolden ? 0.55 : 0.32);
          const r = 2.5 + (i % 3) * 1.5;
          return <circle key={i} cx={x} cy={y} r={r} fill="#FFE9A3" opacity={op} />;
        })}
      </svg>
    );
  }

  // 2. Embers & warm heat shimmer for Furnace / Fire Cloud Cave
  if (background === 'cung-dau-suat' || background === 'hoa-van-dong') {
    const isFireCave = background === 'hoa-van-dong';
    const flicker = 0.08 + Math.sin(frame * 0.23) * 0.035 + Math.cos(frame * 0.37) * 0.02;
    return (
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        <defs>
          <radialGradient id="fireAmbient" cx="50%" cy="78%" r="60%">
            <stop offset="0%" stopColor="#FF7A21" stopOpacity={isFireCave ? flicker + 0.12 : flicker} />
            <stop offset="100%" stopColor="#FF7A21" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#fireAmbient)" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
          const baseX = ((i * 173 + 220) % 1560) + 180;
          const speed = (isFireCave ? 1.6 : 0.9) + (i % 4) * 0.35;
          const y = 980 - ((frame * speed + i * 95) % 820);
          const x = baseX + Math.sin((frame + i * 23) / 22) * 26;
          const op = interpolate(y, [160, 420, 960], [0, 0.72, 0.15], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.5 + (i % 3) * 1.4}
              fill={i % 2 === 0 ? '#FFB84D' : '#FF6B2B'}
              opacity={op}
            />
          );
        })}
      </svg>
    );
  }

  // 3. Underwater bubbles & light caustics for Dragon Palace
  if (background === 'dong-hai-long-cung') {
    return (
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        <defs>
          <linearGradient id="seaCaustics" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8DE5F7" stopOpacity="0.18" />
            <stop offset="45%" stopColor="#8DE5F7" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1920" height="600" fill="url(#seaCaustics)" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const bx = ((i * 211 + 140) % 1720) + 100;
          const y = 1040 - ((frame * (1.0 + (i % 3) * 0.4) + i * 120) % 980);
          const x = bx + Math.sin((frame + i * 19) / 24) * 14;
          const r = 5 + (i % 4) * 3;
          return (
            <g key={i} opacity="0.4">
              <circle cx={x} cy={y} r={r} fill="none" stroke="#D8F8FF" strokeWidth="2" />
              <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.25} fill="#FFFFFF" />
            </g>
          );
        })}
      </svg>
    );
  }

  // 4. Eerie drifting mist & will-o-wisps for Underworld / Demon Caves
  if (
    background === 'am-phu' ||
    background === 'dong-yeu-quai' ||
    background === 'dong-kim-dau' ||
    background === 'su-da-linh'
  ) {
    const isUnderworld = background === 'am-phu';
    const mistX = Math.sin(frame / 90) * 60;
    return (
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
      >
        <defs>
          <linearGradient id="groundMist" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={isUnderworld ? '#69D2C4' : '#B8A89A'} stopOpacity="0.18" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx={960 + mistX} cy={1040} rx={1150} ry={170} fill="url(#groundMist)" />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = ((i * 331 + 190) % 1600) + 160 + Math.sin((frame + i * 40) / 44) * 24;
          const y = 320 + (i % 3) * 180 + Math.cos((frame + i * 33) / 36) * 18;
          const op = 0.16 + Math.sin((frame + i * 27) / 28) * 0.14;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={isUnderworld ? 7 : 4}
              fill={isUnderworld ? '#7CF0D6' : '#F2C17A'}
              opacity={op}
            />
          );
        })}
      </svg>
    );
  }

  // 5. Falling peach petals for Peach Garden, or gentle warm leaves/dust for Mountain / Road
  const isPeach = background === 'vuon-ban-dao';
  return (
    <svg
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 6 }}
    >
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const startX = (i * 257 + 120) % 1920;
        const speedY = isPeach ? 1.15 : 0.55;
        const y = ((frame * speedY + i * 145) % 1160) - 40;
        const x = (startX + frame * (isPeach ? 0.5 : 0.3) + Math.sin((frame + i * 29) / 32) * 32) % 1980 - 30;
        const rot = (frame * 1.4 + i * 45) % 360;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={isPeach ? 8 : 4}
            ry={isPeach ? 4.5 : 2.5}
            transform={`rotate(${rot} ${x} ${y})`}
            fill={isPeach ? '#F9A9B8' : '#FFE8B0'}
            opacity={isPeach ? 0.58 : 0.34}
          />
        );
      })}
    </svg>
  );
};

/**
 * Standalone animated 2D storybook vector props & narrative VFX.
 * Styled with the exact dark-brown ink outline (#2B1D14) and warm flat cel palette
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
          {/* Motion trail */}
          {p > 0.05 && p < 0.98 && (
            <path
              d={`M ${fromX} ${fromY} Q ${(fromX + toX) / 2} ${(fromY + toY) / 2 - 110} ${cx} ${cy}`}
              fill="none"
              stroke="#FFF6D6"
              strokeWidth="6"
              strokeDasharray="16 12"
              opacity="0.65"
            />
          )}
          {/* Spinning Diamond Ring */}
          <g transform={`translate(${cx}, ${cy}) rotate(${rot})`} opacity={ringOp}>
            <circle r="44" fill="none" stroke="#FFF9E6" strokeWidth="18" opacity="0.35" />
            <circle r="38" fill="none" stroke={INK} strokeWidth="18" />
            <circle r="38" fill="none" stroke="#F8F4E8" strokeWidth="11" />
            <path d="M-26,-26 A36,36 0 0,1 20,-30" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          </g>
          {/* Impact starburst on Wukong's head */}
          {impactFlash > 0 && (
            <g transform={`translate(${toX}, ${toY}) scale(${0.6 + impactFlash * 0.7})`} opacity={impactFlash}>
              <polygon
                points="0,-74 16,-24 68,-38 26,-4 64,40 12,24 -4,76 -18,22 -70,34 -26,-4 -60,-46 -12,-24"
                fill="#FFF199"
                stroke={INK}
                strokeWidth="5"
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
      const pullP = interpolate(f, [6, 46], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic),
      });
      const staffX = interpolate(pullP, [0, 1], [fromX, ringX]);
      const staffY = interpolate(pullP, [0, 1], [fromY, ringY]);
      const staffRot = interpolate(pullP, [0, 1], [12, 395]);
      const staffScale = interpolate(pullP, [0.7, 1], [1, 0.2], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const pulse = 1 + Math.sin(f * 0.25) * 0.08;

      return (
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Swirling suction vortex */}
          <g transform={`translate(${ringX}, ${ringY})`}>
            {[0, 1, 2].map((rIdx) => {
              const rp = ((f * 0.03 + rIdx * 0.33) % 1);
              const radius = interpolate(rp, [0, 1], [210, 48]);
              return (
                <circle
                  key={rIdx}
                  r={radius}
                  fill="none"
                  stroke="#FFF2B8"
                  strokeWidth="4"
                  strokeDasharray="24 18"
                  transform={`rotate(${rot * (rIdx % 2 === 0 ? 1 : -1)})`}
                  opacity={interpolate(rp, [0, 0.3, 1], [0, 0.65, 0.1])}
                />
              );
            })}
            <g transform={`scale(${pulse})`}>
              <circle r="66" fill="rgba(255,248,220,0.22)" />
              <circle r="54" fill="none" stroke={INK} strokeWidth="22" />
              <circle r="54" fill="none" stroke="#FAF6EA" strokeWidth="14" />
              <path d="M-36,-38 A52,52 0 0,1 28,-44" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
            </g>
          </g>

          {/* Kim Cô Bổng being yanked away into the ring! */}
          {pullP < 0.98 && (
            <g transform={`translate(${staffX}, ${staffY}) rotate(${staffRot}) scale(${staffScale})`}>
              <rect x="-12" y="-120" width="24" height="240" rx="12" fill="#C83E31" stroke={INK} strokeWidth="6" />
              <rect x="-12" y="-120" width="24" height="44" rx="10" fill="#F2CC59" stroke={INK} strokeWidth="5" />
              <rect x="-12" y="76" width="24" height="44" rx="10" fill="#F2CC59" stroke={INK} strokeWidth="5" />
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
        <g transform={`translate(${cx}, ${cy})`}>
          <circle r="78" fill="rgba(255, 240, 185, 0.25)" />
          <circle r="60" fill="none" stroke={INK} strokeWidth="22" />
          <circle r="60" fill="none" stroke="#FCF8EC" strokeWidth="14" />
          <circle r="60" fill="none" stroke="#F5D782" strokeWidth="3" strokeDasharray="16 20" transform={`rotate(${rot * 0.4})`} />
        </g>
      </svg>
    );
  }

  // 2. CÂN ĐẨU VÂN (Somersault Cloud swooping across!)
  if (prop.type === 'can-dau-van') {
    const dir = prop.direction ?? 'right';
    const startX = dir === 'right' ? 280 : 1640;
    const endX = dir === 'right' ? 1680 : 240;
    const cx = prop.x ?? interpolate(frame, [0, Math.max(20, dur)], [startX, endX], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
    const cy = (prop.y ?? 340) + Math.sin(frame / 18) * 12;

    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${cx}, ${cy}) scale(1.6)`} opacity="0.96">
          {/* Speed lines */}
          <line x1={dir === 'right' ? -220 : 120} y1="-8" x2={dir === 'right' ? -110 : 230} y2="-8" stroke="#FFE9A3" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
          <line x1={dir === 'right' ? -260 : 140} y1="16" x2={dir === 'right' ? -130 : 260} y2="16" stroke="#FFE9A3" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
          {/* Fluffy golden cloud */}
          <path
            d="M-92,24 C-112,24 -120,0 -100,-12 C-98,-36 -66,-44 -44,-32 C-30,-54 14,-56 32,-34 C58,-44 92,-28 92,-4 C114,0 112,26 88,26 Z"
            fill="#FFF5D6"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path d="M-54,10 Q-18,-4 22,10 Q52,18 76,6" fill="none" stroke="#E5B95C" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // 3. POOF SMOKE (Transformation puff "Bùm!" / Lò Bát Quái burst)
  if (prop.type === 'poof-smoke') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0 || f > 42) return null;
    const p = f / 42;
    const sc = interpolate(p, [0, 0.25, 1], [0.25, 1.15, 1.45]);
    const op = interpolate(p, [0, 0.15, 0.7, 1], [0, 0.95, 0.85, 0]);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${sc})`} opacity={op}>
          <circle cx="-46" cy="8" r="46" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
          <circle cx="48" cy="12" r="42" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
          <circle cx="0" cy="-34" r="52" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
          <circle cx="0" cy="12" r="54" fill="#FBF7EE" />
        </g>
      </svg>
    );
  }

  // 4. WEAPON CLASH SPARKS (Crisp anime/storybook impact burst)
  if (prop.type === 'weapon-clash') {
    const every = prop.every ?? 92;
    const f = (frame - (prop.atFrame ?? 10)) % every;
    if (frame < (prop.atFrame ?? 10) || f > 16) return null;
    const p = f / 16;
    const sc = interpolate(p, [0, 0.25, 1], [0.4, 1.45, 1.7]);
    const op = interpolate(p, [0, 0.12, 1], [0, 1, 0]);
    const k = Math.floor((frame - (prop.atFrame ?? 10)) / every);
    const rot = (k * 47) % 90;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {f < 3 && <rect width="1920" height="1080" fill="#FFF8DC" opacity={0.35 * (1 - f / 3)} />}
        <g transform={`translate(${prop.x}, ${prop.y})`} opacity={op}>
          {/* radial speed lines */}
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2 + rot;
            const r1 = 90 + p * 60;
            const r2 = 190 + p * 160;
            return (
              <line
                key={i}
                x1={Math.cos(a) * r1}
                y1={Math.sin(a) * r1}
                x2={Math.cos(a) * r2}
                y2={Math.sin(a) * r2}
                stroke="#FFF3A8"
                strokeWidth={9 - p * 6}
                strokeLinecap="round"
              />
            );
          })}
          <g transform={`scale(${sc}) rotate(${rot})`}>
            <circle r={42 + p * 55} fill="none" stroke="#FFE78C" strokeWidth={8 - p * 5} opacity={0.85} />
            <polygon
              points="0,-64 14,-20 56,-42 24,-6 68,14 20,16 36,60 0,24 -36,60 -20,16 -68,14 -24,-6 -56,-42 -14,-20"
              fill="#FFF3A8"
              stroke={INK}
              strokeWidth="4.5"
            />
          </g>
        </g>
      </svg>
    );
  }

  // 5. TAM MUỘI CHÂN HỎA (True Samadhi Fire + optional rain making it flare)
  if (prop.type === 'tam-muoi-fire') {
    const flare = prop.rain ? 1.25 : 1.0;
    const sway = Math.sin(frame * 0.22) * 8;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {prop.rain && (
          <g stroke="#9ED8F5" strokeWidth="3.5" strokeLinecap="round" opacity="0.55">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
              const rx = ((i * 170 + 80) % 1800) + 60;
              const ry = ((frame * 16 + i * 90) % 980);
              return <line key={i} x1={rx} y1={ry} x2={rx - 18} y2={ry + 44} />;
            })}
          </g>
        )}
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${flare})`}>
          <path
            d={`M-85,40 C-105,-20 -55,-80 ${-20 + sway},-135 C0,-90 25,-125 ${38 - sway},-150 C75,-90 105,-25 85,40 Z`}
            fill="#FF6424"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <path
            d={`M-52,36 C-62,-8 -25,-48 ${sway * 0.7},-88 C22,-55 56,-10 48,36 Z`}
            fill="#FFD147"
            opacity="0.95"
          />
        </g>
      </svg>
    );
  }

  // 6. KIM CÔ HAT / CIRCLET
  if (prop.type === 'kim-co-hat') {
    const bob = Math.sin(frame / 22) * 8;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob})`}>
          <circle r="66" fill="rgba(255, 224, 128, 0.24)" />
          <path
            d="M-54,18 C-56,-34 56,-34 54,18 Z"
            fill="#D9533F"
            stroke={INK}
            strokeWidth="6"
          />
          <ellipse cx="0" cy="20" rx="60" ry="16" fill="#F2CC59" stroke={INK} strokeWidth="6" />
          <circle cx="0" cy="-24" r="10" fill="#F2CC59" stroke={INK} strokeWidth="4" />
        </g>
      </svg>
    );
  }

  // 7. SỔ SINH TỬ + BÚT GẠCH TÊN
  if (prop.type === 'so-sinh-tu') {
    const crossP = prop.crossedOut
      ? interpolate(frame, [18, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 0;
    const bob = Math.sin(frame / 26) * 6;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob})`}>
          <rect x="-72" y="-86" width="144" height="172" rx="12" fill="#E8D7B4" stroke={INK} strokeWidth="6" />
          <rect x="-72" y="-86" width="24" height="172" rx="6" fill="#5D3A24" stroke={INK} strokeWidth="5" />
          <line x1="-30" y1="-44" x2="50" y2="-44" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="-30" y1="-12" x2="46" y2="-12" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="-30" y1="20" x2="50" y2="20" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <line x1="-30" y1="52" x2="36" y2="52" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          {crossP > 0 && (
            <>
              <line
                x1="-38"
                y1="-52"
                x2={interpolate(crossP, [0, 1], [-38, 56])}
                y2={interpolate(crossP, [0, 1], [-52, 56])}
                stroke="#D93829"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <line
                x1="56"
                y1="-52"
                x2={interpolate(crossP, [0.3, 1], [56, -38], { extrapolateLeft: 'clamp' })}
                y2={interpolate(crossP, [0.3, 1], [-52, 56], { extrapolateLeft: 'clamp' })}
                stroke="#D93829"
                strokeWidth="10"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      </svg>
    );
  }

  // 8. PEACH OR KIM ĐAN GOURD
  if (prop.type === 'peach-gourd') {
    const bob = Math.sin(frame / 22) * 8;
    const isPeach = (prop.mode ?? 'peach') === 'peach';
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob})`}>
          {isPeach ? (
            <>
              <path
                d="M0,-58 C46,-40 62,14 30,48 C14,62 -14,62 -30,48 C-62,14 -46,-40 0,-58 Z"
                fill="#F78E9B"
                stroke={INK}
                strokeWidth="6"
              />
              <ellipse cx="-14" cy="-12" rx="12" ry="20" fill="#FFD0D6" opacity="0.65" />
              <path d="M4,-54 Q30,-76 48,-52 Q24,-40 4,-54 Z" fill="#6AA85B" stroke={INK} strokeWidth="5" />
            </>
          ) : (
            <>
              <circle cx="0" cy="24" r="42" fill="#E3A84B" stroke={INK} strokeWidth="6" />
              <circle cx="0" cy="-26" r="26" fill="#E3A84B" stroke={INK} strokeWidth="6" />
              <rect x="-12" y="-60" width="24" height="14" rx="4" fill="#9E3B2E" stroke={INK} strokeWidth="5" />
              <line x1="-22" y1="-2" x2="22" y2="-2" stroke="#9E3B2E" strokeWidth="7" strokeLinecap="round" />
            </>
          )}
        </g>
      </svg>
    );
  }

  // 9. ÁO CÀ SA (Stolen Kasaya robe)
  if (prop.type === 'ao-ca-sa') {
    const bob = Math.sin(frame / 24) * 7;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y + bob})`}>
          <circle r="76" fill="rgba(255, 212, 102, 0.24)" />
          <path
            d="M-54,-46 L54,-46 L68,54 L-68,54 Z"
            fill="#C83E31"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path d="M-54,-46 L68,54" stroke="#F2CC59" strokeWidth="14" />
          <rect x="-54" y="-46" width="108" height="18" fill="#F2CC59" stroke={INK} strokeWidth="5" />
        </g>
      </svg>
    );
  }

  // 10. SỔ KIẾP NẠN (Wordless illustrated scroll with glowing checkmarks & 1 added red seal)
  if (prop.type === 'so-kiep-nan') {
    const switched = frame > Math.floor(dur * 0.52);
    const pop = switched
      ? interpolate(frame, [Math.floor(dur * 0.52), Math.floor(dur * 0.52) + 12], [1.14, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${pop})`}>
          {/* Wooden scroll rollers */}
          <rect x="-112" y="-76" width="18" height="152" rx="6" fill="#8C5B35" stroke={INK} strokeWidth="4" />
          <rect x="94" y="-76" width="18" height="152" rx="6" fill="#8C5B35" stroke={INK} strokeWidth="4" />
          {/* Parchment scroll sheet */}
          <rect x="-94" y="-64" width="188" height="128" fill="#F6ECD8" stroke={INK} strokeWidth="4" />
          {/* Decorative brush lines representing recorded trials */}
          {[-34, -10, 14].map((ry) => (
            <line key={ry} x1="-66" y1={ry} x2="66" y2={ry} stroke="#7A624B" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          ))}
          {/* Added red vermilion stamp when Quan Âm adds the 81st trial */}
          <circle
            cx="42"
            cy="34"
            r="16"
            fill={switched ? '#C84435' : 'none'}
            stroke={switched ? '#8E281E' : '#B89F82'}
            strokeWidth="3.5"
            strokeDasharray={switched ? undefined : '5 4'}
          />
        </g>
      </svg>
    );
  }

  // 11. HEAVENLY ARMY SILHOUETTES (Conveys scale of 100k heavenly soldiers / 36 thunder generals)
  if (prop.type === 'heavenly-army') {
    const side = prop.side ?? 'right';
    const base =
      side === 'right'
        ? [1060, 1180, 1300, 1420, 1540, 1660, 1780, 1900]
        : side === 'left'
        ? [20, 140, 260, 380, 500, 620, 740]
        : [40, 160, 280, 400, 1520, 1640, 1760, 1880];
    const ranks = [
      { dy: 470, sc: 0.7, op: 0.32 },
      { dy: 560, sc: 0.95, op: 0.5 },
    ];
    const advance = interpolate(frame, [0, 60], [side === 'left' ? -60 : 60, 0], { extrapolateRight: 'clamp' });
    return (
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, zIndex: 7 }}
      >
        {/* banners */}
        {base.filter((_, i) => i % 3 === 0).map((px, i) => (
          <g key={`b${i}`} transform={`translate(${px + advance + 30}, ${360 + Math.sin((frame + i * 20) / 22) * 4})`} opacity="0.55">
            <line x1="0" y1="0" x2="0" y2="200" stroke="#3D2C20" strokeWidth="6" />
            <path d={`M0,0 L${70 + Math.sin(frame / 8 + i) * 8},16 L0,48 Z`} fill="#C8452E" stroke="#3D2C20" strokeWidth="4" />
          </g>
        ))}
        {ranks.map((rank, r) => (
          <g key={r} opacity={rank.op}>
            {base.map((px, i) => {
              const step = Math.abs(Math.sin((frame + i * 11 + r * 7) / 9));
              const py = rank.dy - step * 8;
              const x = px + advance + (r % 2) * 60;
              return (
                <g key={i} transform={`translate(${x}, ${py}) scale(${rank.sc})`}>
                  <line x1="-26" y1="-95" x2="-12" y2="80" stroke="#3D2C20" strokeWidth="5" />
                  <polygon points="-26,-115 -34,-90 -18,-90" fill="#3D2C20" />
                  <circle cx="0" cy="-28" r="28" fill="#4A3628" />
                  <path d="M-24,4 L24,4 L30,78 L-30,78 Z" fill="#4A3628" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    );
  }

  // 12. GOLDEN HALO BURST (Đấu Chiến Thắng Phật finale!)
  if (prop.type === 'halo-burst') {
    const rot = frame * 0.35;
    const grow = interpolate(frame, [0, 24], [0.2, 1.25], { extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
    const pulse = grow * (0.94 + Math.sin(frame / 24) * 0.06);
    return (
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, zIndex: 8 }}>
        <g transform={`translate(${prop.x}, ${prop.y}) rotate(${rot}) scale(${pulse})`} opacity="0.85">
          <circle r="190" fill="rgba(255, 224, 120, 0.25)" />
          <circle r="150" fill="none" stroke="#FFE082" strokeWidth="5" strokeDasharray="18 14" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-165"
              x2="0"
              y2="-240"
              stroke="#FFE699"
              strokeWidth="6"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </svg>
    );
  }

  return <MagicProp prop={prop} frame={frame} dur={dur} />;
};
