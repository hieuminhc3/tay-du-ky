import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import charactersMetaRaw from '../data/characters-meta.json';
import type {
  CharacterAction,
  CharacterMeta,
  CharacterSlug,
  EmotionVfx,
  EnterDirection,
  Expression,
  MouthState,
} from '../types';

const charactersMeta = charactersMetaRaw as Record<CharacterSlug, CharacterMeta>;

const HALO_SLUGS = new Set<CharacterSlug>([
  'phat-to-nhu-lai',
  'quan-am-bo-tat',
  'thai-thuong-lao-quan',
  'thai-at-thien-ton',
  'van-thu-bo-tat',
  'pho-hien-bo-tat',
  'phat-di-lac',
  'hang-nga',
]);

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) % 997;
  }
  return h;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface ChibiRigProps {
  slug: CharacterSlug;
  x: number;
  y: number;
  toX?: number;
  toY?: number;
  scale?: number;
  flipX?: boolean;
  expression?: Expression;
  mouth?: MouthState;
  action?: CharacterAction;
  enterFrom?: EnterDirection;
  delayFrames?: number;
  actionDelayFrames?: number;
  hideHeadband?: boolean;
  hideProp?: boolean;
  vfx?: EmotionVfx;
  zIndex?: number;
  /** Optional local frame override when rendered inside a sub-beat */
  beatFrame?: number;
  /** Optional beat duration for smooth toX/toY interpolation */
  beatDurationFrames?: number;
}

const EmotionOverlay: React.FC<{
  vfx: EmotionVfx;
  frame: number;
  headCenterX: number;
  headCenterY: number;
  headDiameter: number;
  flipX: boolean;
}> = ({ vfx, frame, headCenterX, headCenterY, headDiameter: D, flipX }) => {
  if (vfx === 'none') return null;

  const pop = interpolate(frame, [0, 8], [0.2, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.8)),
  });

  // Counter-flip text/symbols like '?' so they read cleanly even when character is flipped
  const symFlip = flipX ? 'scaleX(-1)' : '';

  if (vfx === 'alert') {
    const fade = interpolate(frame, [0, 6, 48, 60], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX + D * 0.44,
          top: headCenterY - D * 0.68,
          opacity: fade,
          transform: `${symFlip} scale(${pop})`,
          transformOrigin: 'center bottom',
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.34} height={D * 0.48} viewBox="0 0 60 84">
          <path
            d="M30 8 C37 8 41 13 39 22 L35 50 C34 54 26 54 25 50 L21 22 C19 13 23 8 30 8 Z"
            fill="#E36A54"
            stroke="#4D3B2E"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <circle cx="30" cy="70" r="8" fill="#E36A54" stroke="#4D3B2E" strokeWidth="3.6" />
        </svg>
      </div>
    );
  }

  if (vfx === 'question') {
    const bob = Math.sin((frame / 28) * Math.PI * 2) * 5;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX + D * 0.42,
          top: headCenterY - D * 0.68 + bob,
          opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' }),
          transform: `${symFlip} scale(${pop})`,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.38} height={D * 0.48} viewBox="0 0 70 88">
          <text
            x="35"
            y="64"
            textAnchor="middle"
            fontSize="66"
            fontWeight="900"
            fontFamily="'Be Vietnam Pro', sans-serif"
            fill="#EBC46A"
            stroke="#4D3B2E"
            strokeWidth="5"
            paintOrder="stroke"
          >
            ?
          </text>
        </svg>
      </div>
    );
  }

  if (vfx === 'sweat') {
    const cycle = frame % 54;
    const dropY = interpolate(cycle, [0, 42, 54], [0, D * 0.16, D * 0.18], {
      extrapolateRight: 'clamp',
    });
    const op = interpolate(cycle, [0, 8, 38, 52], [0, 0.95, 0.95, 0], {
      extrapolateRight: 'clamp',
    });
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX - D * 0.56,
          top: headCenterY - D * 0.36 + dropY,
          opacity: op,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.24} height={D * 0.34} viewBox="0 0 44 62">
          <path
            d="M22 5 C22 5 38 28 38 40 C38 50 31 57 22 57 C13 57 6 50 6 40 C6 28 22 5 22 5 Z"
            fill="#9BD4EC"
            stroke="#4D3B2E"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <ellipse cx="16" cy="37" rx="3.5" ry="6.5" fill="#FFFFFF" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (vfx === 'anger') {
    const pulse = 1 + Math.sin((frame / 18) * Math.PI * 2) * 0.08;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX + D * 0.34,
          top: headCenterY - D * 0.52,
          transform: `scale(${pop * pulse})`,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.32} height={D * 0.32} viewBox="0 0 64 64">
          <g stroke="#E34B3B" strokeWidth="6.5" strokeLinecap="round" fill="none">
            <path d="M12 24 Q24 24 24 12" />
            <path d="M52 24 Q40 24 40 12" />
            <path d="M12 40 Q24 40 24 52" />
            <path d="M52 40 Q40 40 40 52" />
          </g>
        </svg>
      </div>
    );
  }

  if (vfx === 'tear') {
    const c1 = frame % 46;
    const c2 = (frame + 23) % 46;
    const makeDrop = (c: number, offsetX: number) => {
      const ty = interpolate(c, [0, 40], [0, D * 0.28], { extrapolateRight: 'clamp' });
      const op = interpolate(c, [0, 6, 32, 44], [0, 0.92, 0.85, 0], { extrapolateRight: 'clamp' });
      return (
        <div
          style={{
            position: 'absolute',
            left: headCenterX + offsetX,
            top: headCenterY + D * 0.04 + ty,
            opacity: op,
            pointerEvents: 'none',
          }}
        >
          <svg width={D * 0.14} height={D * 0.2} viewBox="0 0 26 38">
            <path
              d="M13 3 C13 3 23 18 23 25 C23 31 18.5 35 13 35 C7.5 35 3 31 3 25 C3 18 13 3 13 3 Z"
              fill="#8BC9E6"
              stroke="#4D3B2E"
              strokeWidth="2.6"
            />
          </svg>
        </div>
      );
    };
    return (
      <>
        {makeDrop(c1, D * 0.02)}
        {makeDrop(c2, D * 0.24)}
      </>
    );
  }

  if (vfx === 'dizzy') {
    const angle = (frame / 32) * Math.PI * 2;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX - D * 0.46,
          top: headCenterY - D * 0.66,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.96} height={D * 0.34} viewBox="0 0 180 64">
          <ellipse
            cx="90"
            cy="34"
            rx="68"
            ry="16"
            fill="none"
            stroke="#F5C556"
            strokeWidth="3.5"
            strokeDasharray="10 8"
            opacity="0.7"
          />
          {[0, 2.1, 4.2].map((phase, idx) => {
            const sx = 90 + Math.cos(angle + phase) * 66;
            const sy = 34 + Math.sin(angle + phase) * 16;
            return (
              <polygon
                key={idx}
                points="0,-10 3,-3 10,-3 4,2 6,9 0,5 -6,9 -4,2 -10,-3 -3,-3"
                transform={`translate(${sx}, ${sy}) scale(${0.75 + Math.sin(angle + phase) * 0.2})`}
                fill="#F5DC86"
                stroke="#4D3B2E"
                strokeWidth="1.9"
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (vfx === 'fire-eyes') {
    const pulse = 0.65 + Math.sin((frame / 14) * Math.PI * 2) * 0.3;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX - D * 0.14,
          top: headCenterY - D * 0.16,
          opacity: pulse,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 0.62} height={D * 0.3} viewBox="0 0 120 60">
          <defs>
            <radialGradient id="fireEyeGlow">
              <stop offset="0%" stopColor="#FFF5B8" stopOpacity="1" />
              <stop offset="55%" stopColor="#FF9D1C" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FF4800" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="34" cy="30" r="24" fill="url(#fireEyeGlow)" />
          <circle cx="84" cy="30" r="24" fill="url(#fireEyeGlow)" />
        </svg>
      </div>
    );
  }

  if (vfx === 'headache') {
    const ring1 = (frame % 28) / 28;
    const ring2 = ((frame + 14) % 28) / 28;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX - D * 0.58,
          top: headCenterY - D * 0.58,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 1.2} height={D * 0.5} viewBox="0 0 220 90">
          {[ring1, ring2].map((p, idx) => (
            <ellipse
              key={idx}
              cx="110"
              cy="46"
              rx={52 + p * 44}
              ry={14 + p * 16}
              fill="none"
              stroke={idx === 0 ? '#FFD452' : '#F25C43'}
              strokeWidth={5 - p * 3}
              opacity={1 - p}
            />
          ))}
        </svg>
      </div>
    );
  }

  return null;
};

/**
 * Rigged 2D Chibi character component reading exact canvas, layers, and pivots
 * from nhan-vat/<slug>/meta.json (bundled in characters-meta.json).
 *
 * Storytelling-first choreography:
 * - Restrained breathing, subtle secondary lag (clamped), natural burst-and-rest actions
 * - Supports one-shot attack/bow/defeat transitions instead of manic infinite sine loops
 * - Supports smooth beat-based translation (toX/toY), pre-journey headband toggle, prop toggle, and comic VFX
 */
export const ChibiRig: React.FC<ChibiRigProps> = ({
  slug,
  x,
  y,
  toX,
  toY,
  scale = 1,
  flipX = false,
  expression = 'binh-thuong',
  mouth = 'none',
  action = 'idle',
  enterFrom = 'none',
  delayFrames = 0,
  actionDelayFrames = 0,
  hideHeadband = false,
  hideProp = false,
  vfx = 'none',
  zIndex = 10,
  beatFrame,
  beatDurationFrames = 90,
}) => {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const meta = charactersMeta[slug];

  if (!meta) {
    return null;
  }

  const frame = beatFrame ?? globalFrame;
  const localFrame = Math.max(0, frame - delayFrames);
  const seed = hashSlug(slug);
  const isHaloChar = HALO_SLUGS.has(slug);

  // Entrance spring (smooth, zero jitter)
  const enterProgress =
    enterFrom === 'none'
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: { damping: 16, stiffness: 110, mass: 0.95 },
        });

  let enterTx = 0;
  let enterTy = 0;
  let enterScale = 1;
  let enterOpacity = 1;

  if (enterFrom === 'left') {
    enterTx = interpolate(enterProgress, [0, 1], [-320, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'right') {
    enterTx = interpolate(enterProgress, [0, 1], [320, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'bottom') {
    enterTy = interpolate(enterProgress, [0, 1], [200, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.35], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'pop') {
    enterScale = interpolate(enterProgress, [0, 1], [0.45, 1]);
    enterOpacity = interpolate(enterProgress, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' });
  }

  // Smooth positional translation across the beat if toX/toY provided
  const moveDur = Math.max(20, beatDurationFrames - delayFrames);
  const moveProgress = interpolate(localFrame, [0, moveDur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const currentX = toX !== undefined ? interpolate(moveProgress, [0, 1], [x, toX]) : x;
  const currentY = toY !== undefined ? interpolate(moveProgress, [0, 1], [y, toY]) : y;

  // Restrained, expressive body motion helper (sampled at f for lag computation)
  const sampleMotion = (f: number) => {
    const rawF = Math.max(0, f);
    const t = rawF + (seed % 37);
    const actF = Math.max(0, rawF - actionDelayFrames);

    // Calm 2.2s idle breathing (66 frames @ 30fps)
    const breathWave = (Math.sin((t / 66) * Math.PI * 2) + 1) * 0.5;
    let bodyScaleY = 1 + breathWave * 0.022;
    let bodyRotate = Math.sin((t / 108) * Math.PI * 2) * 0.65;
    let jumpY = 0;
    let handRotate = Math.sin((t / 72) * Math.PI * 2) * 2.0;

    if (action === 'talk') {
      // Gentle storytelling cadence: soft nod + mild hand gesture, zero manic bouncing
      const phraseActive = (rawF % 75) < 48 ? 1 : 0.25;
      const nodWave = Math.sin((t / 34) * Math.PI * 2);
      bodyScaleY = 1 + breathWave * 0.024 + Math.max(0, nodWave) * 0.008 * phraseActive;
      bodyRotate = nodWave * 1.4 * phraseActive;
      handRotate = Math.sin((t / 42) * Math.PI * 2) * 4.5 * phraseActive;
    } else if (action === 'bounce') {
      // 1-2 cheerful hops on cue, then calm happy sway with rare gentle hop every 4.5s
      const cycleF = actF % 135;
      if (cycleF < 34) {
        const hopPhase = cycleF < 17 ? cycleF / 17 : (cycleF - 17) / 17;
        const hopArch = Math.sin(hopPhase * Math.PI);
        const amp = cycleF < 17 ? 15 : 8;
        jumpY = -hopArch * amp;
        bodyScaleY = 0.975 + hopArch * 0.055;
        handRotate = -4 + hopArch * 10;
        bodyRotate = Math.sin(hopPhase * Math.PI) * 1.5;
      } else {
        bodyScaleY = 1 + breathWave * 0.026;
        bodyRotate = Math.sin((t / 64) * Math.PI * 2) * 1.2;
        handRotate = Math.sin((t / 54) * Math.PI * 2) * 3.5;
      }
    } else if (action === 'attack') {
      // Crisp one-shot strike (windup -> strike -> settle -> poised guard), repeats gently every ~3s
      const cycleF = actF % 92;
      if (cycleF < 9) {
        // Wind-up
        const p = cycleF / 9;
        bodyRotate = interpolate(p, [0, 1], [1.5, -3.5]);
        bodyScaleY = interpolate(p, [0, 1], [1, 0.965]);
        handRotate = interpolate(p, [0, 1], [4, -12]);
      } else if (cycleF < 17) {
        // Strike snap
        const p = (cycleF - 9) / 8;
        bodyRotate = interpolate(p, [0, 1], [-3.5, 5.2]);
        bodyScaleY = interpolate(p, [0, 1], [0.965, 1.045]);
        jumpY = -Math.sin(p * Math.PI) * 10;
        handRotate = interpolate(p, [0, 1], [-12, 18]);
      } else if (cycleF < 30) {
        // Follow-through to poised guard
        const p = (cycleF - 17) / 13;
        bodyRotate = interpolate(p, [0, 1], [5.2, 2.2]);
        bodyScaleY = interpolate(p, [0, 1], [1.045, 1.01]);
        handRotate = interpolate(p, [0, 1], [18, 7]);
      } else {
        // Poised combat guard breathing
        bodyRotate = 2.2 + Math.sin((t / 58) * Math.PI * 2) * 0.9;
        bodyScaleY = 1 + breathWave * 0.025;
        handRotate = 7 + Math.sin((t / 50) * Math.PI * 2) * 2.5;
      }
    } else if (action === 'guard') {
      // Focused combat readiness without swinging
      bodyRotate = 2.2 + Math.sin((t / 68) * Math.PI * 2) * 0.8;
      bodyScaleY = 1 + breathWave * 0.024;
      handRotate = 8 + Math.sin((t / 60) * Math.PI * 2) * 2.2;
    } else if (action === 'float') {
      // Serene, dignified levitation (3.7s cycle)
      jumpY = -24 + Math.sin((t / 110) * Math.PI * 2) * 8;
      bodyScaleY = 1 + breathWave * 0.014;
      bodyRotate = Math.sin((t / 140) * Math.PI * 2) * 0.55;
      handRotate = Math.sin((t / 110) * Math.PI * 2) * 1.5;
    } else if (action === 'defeat') {
      // Smooth transition from upright -> weary slump, then heavy breathing
      const slump = interpolate(actF, [0, 16], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
      const heavyBreath = (Math.sin((t / 76) * Math.PI * 2) + 1) * 0.5;
      bodyScaleY = 1 - slump * 0.045 + heavyBreath * 0.018;
      bodyRotate = -slump * 6.5 + Math.sin((t / 76) * Math.PI * 2) * 0.8;
      jumpY = slump * 6;
      handRotate = -slump * 11;
    } else if (action === 'faint') {
      const slump = interpolate(actF, [0, 18], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.quad),
      });
      bodyScaleY = 1 - slump * 0.075 + breathWave * 0.012;
      bodyRotate = -slump * 13.5;
      jumpY = slump * 15;
      handRotate = -slump * 18;
    } else if (action === 'cry') {
      // Slow, gentle sobs (1.5s cycle) instead of frantic 5Hz shaking
      const sob = Math.pow((Math.sin((t / 46) * Math.PI * 2) + 1) * 0.5, 2);
      bodyScaleY = 0.968 + sob * 0.022;
      bodyRotate = -2.2 + Math.sin((t / 46) * Math.PI * 2) * 1.1;
      jumpY = 3 + sob * 2.5;
      handRotate = -6 + sob * 3;
    } else if (action === 'bow') {
      // Respectful bow down -> hold -> rise back to upright idle
      let bowFactor = 0;
      if (actF < 22) {
        bowFactor = interpolate(actF, [0, 22], [0, 1], { easing: Easing.inOut(Easing.quad) });
      } else if (actF < 62) {
        bowFactor = 1;
      } else if (actF < 88) {
        bowFactor = interpolate(actF, [62, 88], [1, 0], { easing: Easing.inOut(Easing.quad) });
      }
      bodyRotate = bowFactor * 8.5 + Math.sin((t / 84) * Math.PI * 2) * 0.6;
      bodyScaleY = 1 - bowFactor * 0.025 + breathWave * 0.018;
      handRotate = bowFactor * 5;
    } else if (action === 'walk') {
      const step = Math.abs(Math.sin((t / 20) * Math.PI * 2));
      jumpY = -step * 7;
      bodyScaleY = 0.985 + step * 0.03;
      bodyRotate = 1.8 + Math.sin((t / 20) * Math.PI * 2) * 1.4;
      handRotate = Math.sin((t / 20) * Math.PI * 2) * 5;
    } else if (action === 'flee') {
      const step = Math.abs(Math.sin((t / 15) * Math.PI * 2));
      jumpY = -step * 9;
      bodyScaleY = 0.98 + step * 0.04;
      bodyRotate = 5.5 + Math.sin((t / 15) * Math.PI * 2) * 1.6;
      handRotate = -8 + step * 7;
    }

    const bodyScaleX = 1 / bodyScaleY;
    return { bodyScaleX, bodyScaleY, bodyRotate, jumpY, handRotate };
  };

  const now = sampleMotion(localFrame);
  // Head lags 2 frames behind body; half squash-stretch amplitude
  const headLag = sampleMotion(localFrame - 2);
  const headScaleY = 1 + (headLag.bodyScaleY - 1) * 0.45;
  const headScaleX = 1 / headScaleY;
  const headExtraRotate =
    action === 'talk'
      ? Math.sin(((localFrame + seed) / 36) * Math.PI * 2) * 1.8
      : action === 'cry'
      ? 4.2 + Math.sin(((localFrame + seed) / 46) * Math.PI * 2) * 1.1
      : action === 'faint'
      ? -4
      : Math.sin(((localFrame + seed) / 96) * Math.PI * 2) * 0.9;

  // Hair & back layer lag 4 frames, clamped cleanly so tails/capes never detach; zero lag on divine halos
  const hairLag = sampleMotion(localFrame - 4);
  const hairExtraRotate = isHaloChar
    ? 0
    : clamp((hairLag.bodyRotate - now.bodyRotate) * 1.0, -3.5, 3.5);

  // Deterministic blinking every ~3.2s, closed for 4 frames
  const blinkCycle = 92 + (seed % 28);
  const blinkPos = (localFrame + seed) % blinkCycle;
  const isBlinking =
    expression !== 'nham' &&
    expression !== 'vui' &&
    action !== 'cry' &&
    action !== 'faint' &&
    blinkPos >= blinkCycle - 4;

  const activeEyeExpr: Expression =
    action === 'faint' ? 'nham' : isBlinking ? 'nham' : expression;
  const activeBrowExpr: Expression = expression;

  // Natural mouth phrasing instead of constant rapid flapping
  let resolvedMouth: MouthState = mouth;
  if (action === 'talk' && (mouth === 'none' || mouth === 'noi')) {
    const inPhrase = (localFrame % 75) < 44;
    const flap = inPhrase && Math.floor(localFrame / 7) % 2 === 0;
    resolvedMouth = flap ? 'noi' : 'none';
  } else if (mouth === 'none' && action === 'cry') {
    resolvedMouth = 'buon';
  }

  // Automatic teardrop VFX when crying unless a different VFX is explicitly set
  const activeVfx: EmotionVfx =
    vfx !== 'none'
      ? vfx
      : action === 'cry'
      ? 'tear'
      : action === 'faint'
      ? 'dizzy'
      : 'none';

  const layerMap = new Map(meta.layers.map((l) => [l.id, l]));
  const bodyPivot = meta.pivots['body-bottom-center'] ?? {
    x: meta.canvas.width / 2,
    y: meta.canvas.groundY,
  };
  const neckPivot = meta.pivots['neck-joint'] ?? {
    x: meta.canvas.width / 2,
    y: meta.canvas.height * 0.5,
  };
  const headCenter = meta.pivots['head-center'] ?? {
    x: neckPivot.x,
    y: neckPivot.y - meta.headDiameterPx * 0.45,
  };
  const handPivot = meta.pivots['hand-center'] ?? {
    x: meta.canvas.width * 0.65,
    y: meta.canvas.height * 0.7,
  };

  const layerUrl = (filename: string) =>
    staticFile(`nhan-vat/${slug}/layers/${filename}`);

  // Shadow shrinks slightly when character jumps or floats
  const shadowScale = interpolate(now.jumpY, [-40, 0, 15], [0.76, 1, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const { width, height, groundY } = meta.canvas;
  const resolutionScale = 193 / (meta.headDiameterPx || 193);
  const effectiveScale = scale * enterScale * resolutionScale;
  const localJumpY = now.jumpY / resolutionScale;

  const left = currentX - bodyPivot.x;
  const top = currentY - groundY;

  const hasLayer = (id: string) => layerMap.has(id);

  const layerImgStyle: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    width,
    height,
    pointerEvents: 'none',
    userSelect: 'none',
  };

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        zIndex,
        opacity: enterOpacity,
        transformOrigin: `${bodyPivot.x}px ${groundY}px`,
        transform: `translate(${enterTx}px, ${enterTy}px) scale(${
          flipX ? -effectiveScale : effectiveScale
        }, ${effectiveScale})`,
      }}
    >
      {/* 1. Ground Shadow (stays on ground plane) */}
      {hasLayer('bong-do') && (
        <Img
          src={layerUrl(layerMap.get('bong-do')!.file)}
          style={{
            ...layerImgStyle,
            transformOrigin: `${bodyPivot.x}px ${groundY}px`,
            transform: `scale(${shadowScale}, ${shadowScale})`,
            opacity: shadowScale * 0.88,
          }}
        />
      )}

      {/* Body Root Rig */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${bodyPivot.x}px ${bodyPivot.y}px`,
          transform: `translateY(${localJumpY}px) rotate(${now.bodyRotate}deg) scale(${now.bodyScaleX}, ${now.bodyScaleY})`,
        }}
      >
        {/* 2. Back accessories (tail, halo, cape) with clamped lag */}
        {hasLayer('phia-sau') && (
          <Img
            src={layerUrl(layerMap.get('phia-sau')!.file)}
            style={{
              ...layerImgStyle,
              transformOrigin: `${bodyPivot.x}px ${bodyPivot.y}px`,
              transform: `rotate(${hairExtraRotate}deg)`,
            }}
          />
        )}

        {/* 3. Prop / Weapon behind hand */}
        {!hideProp && hasLayer('dao-cu') && (
          <Img
            src={layerUrl(layerMap.get('dao-cu')!.file)}
            style={{
              ...layerImgStyle,
              transformOrigin: `${handPivot.x}px ${handPivot.y}px`,
              transform: `rotate(${now.handRotate}deg)`,
            }}
          />
        )}

        {/* 4. Body */}
        {hasLayer('than') && (
          <Img
            src={layerUrl(layerMap.get('than')!.file)}
            style={layerImgStyle}
          />
        )}

        {/* Head Rig */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${neckPivot.x}px ${neckPivot.y}px`,
            transform: `rotate(${headExtraRotate}deg) scale(${headScaleX}, ${headScaleY})`,
          }}
        >
          {/* 5. Head base */}
          {hasLayer('dau') && (
            <Img
              src={layerUrl(layerMap.get('dau')!.file)}
              style={layerImgStyle}
            />
          )}

          {/* 6. Hair / Crown / Horns / Ears (optional hideHeadband for pre-journey Wukong) */}
          {!hideHeadband && hasLayer('toc-sung') && (
            <Img
              src={layerUrl(layerMap.get('toc-sung')!.file)}
              style={{
                ...layerImgStyle,
                transformOrigin: `${neckPivot.x}px ${neckPivot.y}px`,
                transform: `rotate(${hairExtraRotate * 0.65}deg)`,
              }}
            />
          )}

          {/* 7. Eyes */}
          {hasLayer('mat') && (
            <Img
              src={layerUrl(`mat-${activeEyeExpr}.png`)}
              style={layerImgStyle}
            />
          )}

          {/* 8. Eyebrows */}
          {hasLayer('may') && (
            <Img
              src={layerUrl(`may-${activeBrowExpr}.png`)}
              style={layerImgStyle}
            />
          )}

          {/* 9. Mouth */}
          {hasLayer('mieng') && resolvedMouth !== 'none' && (
            <Img
              src={layerUrl(`mieng-${resolvedMouth}.png`)}
              style={layerImgStyle}
            />
          )}

          {/* 11. Localized Emotion / Story VFX */}
          <EmotionOverlay
            vfx={activeVfx}
            frame={localFrame}
            headCenterX={headCenter.x}
            headCenterY={headCenter.y}
            headDiameter={meta.headDiameterPx || 386}
            flipX={flipX}
          />
        </div>

        {/* 10. Foreground Hand (hidden when prop is hidden) */}
        {!hideProp && hasLayer('ban-tay') && (
          <Img
            src={layerUrl(layerMap.get('ban-tay')!.file)}
            style={{
              ...layerImgStyle,
              transformOrigin: `${handPivot.x}px ${handPivot.y}px`,
              transform: `rotate(${now.handRotate}deg)`,
            }}
          />
        )}
      </div>
    </div>
  );
};
