import React from 'react';
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import charactersMetaRaw from '../data/characters-meta.json';
import { getSpeechActivity, getVoiceEnergy } from '../data/voice';
import type {
  ActorCue,
  BackgroundSlug,
  CharacterAction,
  CharacterMeta,
  CharacterSlug,
  EmotionVfx,
  EnterDirection,
  Expression,
  MoodTint,
  MouthState,
} from '../types';
import { CharacterHalo, isHaloVfx } from './HaloEffects';
import { GeneralDress } from './HeavenlyHost';
import { directPose, GestureDetails, seat, SingleTear, type OpeningCue } from './Opening';

const charactersMeta = charactersMetaRaw as Record<CharacterSlug, CharacterMeta>;

// Categorize `phia-sau` back-layer archetypes so tails wag, wings flap, ribbons billow,
// and sacred divine halos stay anchored with a gentle luminous pulse.
const HALO_PHIA_SAU_SLUGS = new Set<CharacterSlug>([
  'phat-to-nhu-lai',
  'quan-am-bo-tat',
  'thai-at-thien-ton',
  'van-thu-bo-tat',
  'pho-hien-bo-tat',
  'hang-nga',
]);
const TAIL_SLUGS = new Set<CharacterSlug>([
  'ton-ngo-khong',
  'hao-thien-khuyen',
  'chuot-dia-dung',
]);
const WING_SLUGS = new Set<CharacterSlug>(['dai-bang']);
const RIBBON_SLUGS = new Set<CharacterSlug>([
  'na-tra',
  'bach-cot-tinh',
  'hong-hai-nhi',
  'nhi-lang-than',
]);
const MULTIHEAD_SLUGS = new Set<CharacterSlug>(['su-tu-chin-dau']);

function hashSlug(slug: string, instanceId = 0): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) % 997;
  }
  return (h + instanceId * 137) % 997;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function defaultMouthForExpression(expr: Expression): MouthState {
  if (expr === 'vui') return 'cuoi';
  if (expr === 'gian') return 'gian';
  if (expr === 'buon') return 'buon';
  if (expr === 'ngac-nhien') return 'ngac-nhien';
  return 'none';
}

export interface ChibiRigProps {
  opening?: OpeningCue;
  hideShadow?: boolean;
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
  cues?: ActorCue[];
  gesture?: 'none' | 'point' | 'clasp';
  instanceId?: number;
  knockback?: boolean;
  singleStrike?: boolean;
  /** Optional local frame override when rendered inside a sub-beat */
  beatFrame?: number;
  /** Optional beat duration for smooth toX/toY interpolation */
  beatDurationFrames?: number;
  /** Optional audio segment context for real RMS voice lip-sync */
  segmentIndex?: number;
  segmentFrame?: number;
  /** Optional scene lighting context for subtle environmental rim-tinting */
  background?: BackgroundSlug;
  mood?: MoodTint;
  /** Optional impact frame to trigger a wind gust on capes/plumes */
  windImpulseAt?: number;
}

const EmotionOverlay: React.FC<{
  vfx: EmotionVfx;
  frame: number;
  headCenterX: number;
  headCenterY: number;
  headDiameter: number;
  flipX: boolean;
  uid: string;
}> = ({ vfx, frame, headCenterX, headCenterY, headDiameter: D, flipX, uid }) => {
  if (vfx === 'none' || isHaloVfx(vfx)) return null;

  const pop = interpolate(frame, [0, 8], [0.2, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.8)),
  });

  // Counter-flip text/symbols like '?' so they read cleanly even when character is flipped
  const symFlip = flipX ? 'scaleX(-1)' : '';

  if (vfx === 'alert') {
    const fade = interpolate(frame, [0, 6, 52, 66], [0, 1, 1, 0], {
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
    const c1 = frame % 44;
    const c2 = (frame + 22) % 44;
    const makeDrop = (c: number, offsetX: number) => {
      const ty = interpolate(c, [0, 38], [0, D * 0.32], { extrapolateRight: 'clamp' });
      const op = interpolate(c, [0, 6, 30, 42], [0, 0.94, 0.88, 0], { extrapolateRight: 'clamp' });
      const sc = interpolate(c, [0, 8, 38], [0.55, 1, 0.88], { extrapolateRight: 'clamp' });
      return (
        <div
          style={{
            position: 'absolute',
            left: headCenterX + offsetX,
            top: headCenterY + D * 0.04 + ty,
            opacity: op,
            transform: `scale(${sc})`,
            pointerEvents: 'none',
          }}
        >
          <svg width={D * 0.14} height={D * 0.2} viewBox="0 0 26 38">
            <path
              d="M13 3 C13 3 23 18 23 25 C23 31 18.5 35 13 35 C7.5 35 3 31 3 25 C3 18 13 3 13 3 Z"
              fill="#92D1EE"
              stroke="#4D3B2E"
              strokeWidth="2.6"
            />
            <ellipse cx="9.5" cy="23" rx="2.2" ry="4.5" fill="#FFFFFF" opacity="0.75" />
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
    const pulse = 0.72 + Math.sin((frame / 12) * Math.PI * 2) * 0.26;
    const gradId = `fireEyeGlow-${uid}`;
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
        <svg width={D * 0.62} height={D * 0.32} viewBox="0 0 120 64" style={{ overflow: 'visible' }}>
          <defs>
            <radialGradient id={gradId}>
              <stop offset="0%" stopColor="#FFF8C8" stopOpacity="1" />
              <stop offset="52%" stopColor="#FF9D1C" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#FF4800" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="34" cy="32" r="24" fill={`url(#${gradId})`} />
          <circle cx="84" cy="32" r="24" fill={`url(#${gradId})`} />
          {/* Crisp golden pupil glints */}
          <path d="M34,20 L37,29 L46,32 L37,35 L34,44 L31,35 L22,32 L31,29 Z" fill="#FFFDF2" opacity={0.85} />
          <path d="M84,20 L87,29 L96,32 L87,35 L84,44 L81,35 L72,32 L81,29 Z" fill="#FFFDF2" opacity={0.85} />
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
        <svg width={D * 1.2} height={D * 0.54} viewBox="0 0 220 96" style={{ overflow: 'visible' }}>
          {[ring1, ring2].map((p, idx) => (
            <ellipse
              key={idx}
              cx="110"
              cy="48"
              rx={50 + p * 48}
              ry={14 + p * 18}
              fill="none"
              stroke={idx === 0 ? '#FFD452' : '#F25C43'}
              strokeWidth={5.5 - p * 3.2}
              opacity={1 - p}
            />
          ))}
          {/* Sharp lightning-pain zaps around the golden headband */}
          {[-1, 1].map((side) => {
            const zop = Math.max(0, Math.sin((frame / 7) * Math.PI * 2 + side));
            return (
              <path
                key={side}
                d={`M${110 + side * 64},36 L${110 + side * 88},20 L${110 + side * 78},34 L${110 + side * 102},24`}
                fill="none"
                stroke="#FFE066"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={zop * 0.9}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (vfx === 'sparkle') {
    const stars = [
      { ox: -0.58, oy: -0.42, phase: 0, s: 1.0 },
      { ox: 0.52, oy: -0.5, phase: 10, s: 0.85 },
      { ox: 0.62, oy: -0.06, phase: 20, s: 0.7 },
    ];
    return (
      <>
        {stars.map((st, idx) => {
          const c = ((frame + st.phase) % 36) / 36;
          const sc = Math.sin(c * Math.PI) * st.s;
          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                left: headCenterX + D * st.ox,
                top: headCenterY + D * st.oy - c * 14,
                transform: `scale(${sc}) rotate(${c * 24}deg)`,
                opacity: Math.sin(c * Math.PI),
                pointerEvents: 'none',
              }}
            >
              <svg width={D * 0.22} height={D * 0.22} viewBox="-24 -24 48 48">
                <path
                  d="M0,-20 L5,-5 L20,0 L5,5 L0,20 L-5,5 L-20,0 L-5,-5 Z"
                  fill="#FFF3A8"
                  stroke="#4D3B2E"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          );
        })}
      </>
    );
  }

  if (vfx === 'shock') {
    const fade = interpolate(frame, [0, 4, 24, 34], [0, 1, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const pulse = 1 + Math.sin(frame * 0.9) * 0.06;
    if (fade <= 0.01) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: headCenterX - D * 0.72,
          top: headCenterY - D * 0.72,
          opacity: fade,
          transform: `scale(${pop * pulse})`,
          pointerEvents: 'none',
        }}
      >
        <svg width={D * 1.44} height={D * 1.05} viewBox="-140 -120 280 200" style={{ overflow: 'visible' }}>
          {[-68, -42, -16, 16, 42, 68].map((deg, idx) => (
            <path
              key={idx}
              transform={`rotate(${deg})`}
              d="M-4,-86 L0,-118 L4,-86 Z"
              fill={idx % 2 === 0 ? '#FFE27A' : '#E36A54'}
              stroke="#4D3B2E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>
    );
  }

  return null;
};

/** Dynamic curved motion smear arc attached to handPivot during fast attack strike frames */
const WeaponSmearArc: React.FC<{
  cycleF: number;
  handX: number;
  handY: number;
}> = ({ cycleF, handX, handY }) => {
  if (cycleF < 10 || cycleF > 18) return null;
  const p = interpolate(cycleF, [10, 14, 18], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
      <g transform={`translate(${handX + 34}, ${handY})`} opacity={p * 0.86}>
        <path
          d="M-30,-320 C145,-335 300,-195 340,12 C258,-122 118,-230 -18,-258 Z"
          fill="#FFF4C2"
          stroke="#4D3B2E"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M12,-282 C136,-276 245,-166 286,-16"
          fill="none"
          stroke="#FFC847"
          strokeWidth="11"
          strokeLinecap="round"
          opacity="0.78"
        />
      </g>
    </svg>
  );
};

/** Storybook dust puffs at feet on dashes, knockback slides, bounce landings, and frantic fleeing */
const FootDustPuffs: React.FC<{
  cx: number;
  groundY: number;
  mode: 'none' | 'dash' | 'slide' | 'hop' | 'run';
  t: number;
}> = ({ cx, groundY, mode, t }) => {
  if (mode === 'none' || t < 0 || t > 18) return null;
  const p = t / 18;
  const op = interpolate(p, [0, 0.2, 0.75, 1], [0, 0.85, 0.6, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dir = mode === 'slide' ? 1 : -1;
  const puffs =
    mode === 'hop'
      ? [
          { dx: -70 - p * 75, dy: -8 - p * 22, r: 22 + p * 14 },
          { dx: 70 + p * 75, dy: -8 - p * 22, r: 22 + p * 14 },
        ]
      : [
          { dx: dir * (58 + p * 115), dy: -14 - p * 34, r: 24 + p * 18 },
          { dx: dir * (105 + p * 155), dy: -4 - p * 18, r: 16 + p * 12 },
        ];
  return (
    <svg width="984" height="1100" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}>
      <g opacity={op} stroke="#4D3B2E" strokeWidth="5.5" strokeLinejoin="round">
        {puffs.map((pf, i) => (
          <path
            key={i}
            transform={`translate(${cx + pf.dx}, ${groundY + pf.dy}) scale(${pf.r / 24})`}
            d="M-28,6 C-36,-4 -26,-20 -12,-16 C-6,-30 14,-28 18,-14 C32,-16 36,2 24,10 C12,18 -18,18 -28,6 Z"
            fill="#F6E8C8"
          />
        ))}
      </g>
    </svg>
  );
};

function computeEnvFilter(
  background: BackgroundSlug | undefined,
  mood: MoodTint | undefined,
  flash: number,
  frame: number
): string | undefined {
  const parts: string[] = [];
  if (flash > 0.01) {
    parts.push(`brightness(${(1 + flash * 0.88).toFixed(3)})`);
    parts.push(`saturate(${(1 - flash * 0.4).toFixed(3)})`);
  }
  if (background === 'hoa-van-dong' || background === 'cung-dau-suat') {
    const flick = 0.28 + Math.sin(frame * 0.31) * 0.08;
    parts.push(`drop-shadow(0 0 14px rgba(255, 136, 42, ${flick.toFixed(2)}))`);
  } else if (
    background === 'tay-thien-linh-son' ||
    background === 'ban-tay-phat' ||
    mood === 'golden'
  ) {
    parts.push('drop-shadow(0 0 13px rgba(255, 222, 126, 0.34))');
  } else if (background === 'dong-hai-long-cung') {
    parts.push('drop-shadow(0 0 12px rgba(124, 218, 240, 0.26))');
  } else if (background === 'am-phu') {
    parts.push('drop-shadow(0 0 14px rgba(105, 220, 196, 0.28))');
  } else if (mood === 'dramatic') {
    parts.push('contrast(1.03)');
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

/**
 * Rigged 2D Chibi character component reading exact canvas, layers, and pivots
 * from nhan-vat/<slug>/meta.json (bundled in characters-meta.json).
 *
 * Storytelling-first choreography (Upgraded Tier 1–3):
 * - Automatic expression-to-mouth mapping (with explicit 'closed' override)
 * - Real audio-envelope lip-sync for 'talk' actions
 * - Mid-beat micro-acting cues with smooth transition blending
 * - Archetype-aware `phia-sau` motion (wagging tails, flapping wings, flowing ribbons, luminous halos)
 * - Unified hit/defeat knockback + continuous heavy breathing (never freezes into a statue)
 * - Weapon smear arcs, foot dust puffs, and subtle environmental lighting rim-tint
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
  cues,
  gesture = 'none',
  instanceId = 0,
  knockback = false,
  singleStrike = false,
  opening,
  hideShadow,
  beatFrame,
  beatDurationFrames = 90,
  segmentIndex,
  segmentFrame,
  background,
  mood,
  windImpulseAt,
}) => {
  const globalFrame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const meta = charactersMeta[slug];

  if (!meta) {
    return null;
  }

  const frame = beatFrame ?? globalFrame;
  const localFrame = Math.max(0, frame - delayFrames);

  // Resolve timed micro-acting cues inside long beats
  let curExpr: Expression = expression;
  let curMouth: MouthState = mouth;
  let curAction: CharacterAction = action;
  let curVfx: EmotionVfx = vfx;
  let curHideProp = hideProp;
  let vfxStartFrame = 0;

  if (cues && cues.length > 0) {
    const sortedCues = [...cues]
      .map((c) => ({
        ...c,
        triggerFrame: c.at < 1 ? Math.floor(Math.max(0, c.at) * beatDurationFrames) : Math.floor(c.at),
      }))
      .sort((a, b) => a.triggerFrame - b.triggerFrame);

    for (const c of sortedCues) {
      if (localFrame >= c.triggerFrame) {
        if (c.expression !== undefined) curExpr = c.expression;
        if (c.mouth !== undefined) curMouth = c.mouth;
        if (c.action !== undefined) curAction = c.action;
        if (c.vfx !== undefined) {
          if (c.vfx !== curVfx) vfxStartFrame = c.triggerFrame;
          curVfx = c.vfx;
        }
        if (c.hideProp !== undefined) curHideProp = c.hideProp;
      }
    }
  }

  // Opening #3 keeps its dedicated seated tear sequence; normal scenes use expressive sobbing cry
  const seated = opening?.segment === 3 && slug === 'ton-ngo-khong';
  const sitting = seated ? seat(frame) : 0;
  const pleading =
    opening?.segment === 2 && opening.beat >= 2 && opening.beat <= 5 && slug === 'ton-ngo-khong';
  const isPointing =
    slug === 'ngoc-hoang' &&
    ((opening?.segment === 1 && opening.beat === 2) || gesture === 'point');
  const pointP = isPointing
    ? interpolate(localFrame, [7, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) *
      (1 - interpolate(localFrame, [47, 63], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
    : 0;

  const seed = hashSlug(slug, instanceId);
  const uid = `${slug}-${instanceId}-${Math.round(x)}`;
  const isHaloBack = HALO_PHIA_SAU_SLUGS.has(slug);
  const isTailChar = TAIL_SLUGS.has(slug);
  const isWingChar = WING_SLUGS.has(slug);
  const isRibbonChar = RIBBON_SLUGS.has(slug);
  const isMultiHeadChar = MULTIHEAD_SLUGS.has(slug);

  // Real voice activity when segment audio envelope is available
  const speechActivity = getSpeechActivity(segmentIndex, segmentFrame);
  const voiceEnergy = getVoiceEnergy(segmentIndex, segmentFrame);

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
  const moveProgress =
    curAction === 'walk' || curAction === 'flee'
      ? Math.min(1, localFrame / moveDur)
      : interpolate(localFrame, [0, moveDur], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        });
  const currentX = toX !== undefined ? interpolate(moveProgress, [0, 1], [x, toX]) : x;
  const currentY = toY !== undefined ? interpolate(moveProgress, [0, 1], [y, toY]) : y;

  // Bow factor helper (used both for body rotation and Wukong's clasped-hand crossfade)
  const computeBowFactor = (actF: number) => {
    if (actF < 22) {
      return interpolate(actF, [0, 22], [0, 1], { easing: Easing.inOut(Easing.quad) });
    }
    if (actF < 62) return 1;
    if (actF < 88) {
      return interpolate(actF, [62, 88], [1, 0], { easing: Easing.inOut(Easing.quad) });
    }
    return 0;
  };

  // Restrained, expressive body motion helper (sampled at f for secondary lag computation)
  const sampleMotion = (f: number) => {
    const rawF = Math.max(0, f);
    const t = rawF + (seed % 37);
    const actF = Math.max(0, rawF - actionDelayFrames);
    const elapsed = rawF - actionDelayFrames;

    // Calm 2.2s idle breathing (66 frames @ 30fps)
    const breathWave = (Math.sin((t / 66) * Math.PI * 2) + 1) * 0.5;
    let bodyScaleY = 1 + breathWave * 0.022;
    let bodyRotate = Math.sin((t / 108) * Math.PI * 2) * 0.65;
    let jumpY = 0;
    let handRotate = Math.sin((t / 72) * Math.PI * 2) * 2.0;
    let lungeX = 0;
    let flash = 0;

    if (curAction === 'talk') {
      const phraseActive =
        speechActivity !== null
          ? speechActivity > 0.12
            ? 0.35 + speechActivity * 0.78
            : 0.14
          : (rawF % 75) < 48
          ? 1
          : 0.25;
      const nodWave = Math.sin((t / 32) * Math.PI * 2);
      bodyScaleY = 1 + breathWave * 0.024 + Math.max(0, nodWave) * 0.009 * phraseActive;
      bodyRotate = nodWave * 1.6 * phraseActive;
      handRotate = Math.sin((t / 38) * Math.PI * 2) * 5.2 * phraseActive;
    } else if (curAction === 'bounce') {
      const cycleF = actF % 135;
      if (cycleF < 34) {
        const hopPhase = cycleF < 17 ? cycleF / 17 : (cycleF - 17) / 17;
        const hopArch = Math.sin(hopPhase * Math.PI);
        const amp = cycleF < 17 ? 32 : 17;
        jumpY = -hopArch * amp;
        bodyScaleY = 0.97 + hopArch * 0.06;
        handRotate = -4 + hopArch * 12;
        bodyRotate = Math.sin(hopPhase * Math.PI) * 1.8;
      } else {
        bodyScaleY = 1 + breathWave * 0.026;
        bodyRotate = Math.sin((t / 64) * Math.PI * 2) * 1.2;
        handRotate = Math.sin((t / 54) * Math.PI * 2) * 3.5;
      }
    } else if (curAction === 'attack') {
      const cycleF = singleStrike ? Math.min(actF, 60) : actF % 92;
      if (cycleF < 10) {
        const p = Easing.out(Easing.quad)(cycleF / 10);
        bodyRotate = interpolate(p, [0, 1], [1.5, -11.5]);
        bodyScaleY = interpolate(p, [0, 1], [1, 0.935]);
        handRotate = interpolate(p, [0, 1], [4, -48]);
        lungeX = interpolate(p, [0, 1], [0, -14]);
      } else if (cycleF < 16) {
        const p = Easing.in(Easing.cubic)((cycleF - 10) / 6);
        bodyRotate = interpolate(p, [0, 1], [-11.5, 17]);
        bodyScaleY = interpolate(p, [0, 1], [0.935, 1.075]);
        jumpY = -Math.sin(p * Math.PI) * 28;
        handRotate = interpolate(p, [0, 1], [-48, 66]);
        lungeX = interpolate(p, [0, 1], [-14, 70]);
      } else if (cycleF < 20) {
        bodyRotate = 17;
        bodyScaleY = 1.075;
        handRotate = 66;
        lungeX = 70;
      } else if (cycleF < 44) {
        const p = Easing.inOut(Easing.cubic)((cycleF - 20) / 24);
        bodyRotate = interpolate(p, [0, 1], [17, 2.2]);
        bodyScaleY = interpolate(p, [0, 1], [1.075, 1.0]);
        handRotate = interpolate(p, [0, 1], [66, 8]);
        lungeX = interpolate(p, [0, 1], [70, 0]);
        jumpY = -Math.sin(p * Math.PI) * 8;
      } else {
        bodyRotate = 2.2 + Math.sin((t / 40) * Math.PI * 2) * 1.4;
        bodyScaleY = 1 + Math.abs(Math.sin((t / 24) * Math.PI)) * 0.03;
        jumpY = -Math.abs(Math.sin((t / 24) * Math.PI)) * 5;
        handRotate = 8 + Math.sin((t / 40) * Math.PI * 2) * 5;
      }
    } else if (curAction === 'hit') {
      if (elapsed < 0) {
        // Stay alive in poised combat guard while waiting for actionDelayFrames
        bodyRotate = 2.0 + Math.sin((t / 60) * Math.PI * 2) * 0.9;
        bodyScaleY = 1 + breathWave * 0.024;
        handRotate = 7 + Math.sin((t / 52) * Math.PI * 2) * 2.4;
      } else {
        const cycle = elapsed % 92;
        const recoil = interpolate(cycle, [0, 2, 9, 20, 42], [0, 0.2, 1, 0.92, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.quad),
        });
        const stagger = cycle >= 6 && cycle < 26 ? Math.sin(cycle * 2.1) * 2.8 * (1 - (cycle - 6) / 20) : 0;
        lungeX = -recoil * 92;
        bodyRotate = -recoil * 22 + stagger + (1 - recoil) * (2.0 + Math.sin((t / 58) * Math.PI * 2) * 0.9);
        handRotate = -recoil * 30 + (1 - recoil) * (6 + Math.sin((t / 50) * Math.PI * 2) * 2.5);
        jumpY = interpolate(cycle, [1, 5, 10], [0, -38, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        bodyScaleY = 1 - recoil * 0.09 + (1 - recoil) * breathWave * 0.024;
        flash = cycle < 5 ? 0.58 * (1 - cycle / 5) : 0;
      }
    } else if (curAction === 'guard') {
      bodyRotate = 2.2 + Math.sin((t / 64) * Math.PI * 2) * 0.9;
      bodyScaleY = 1 + breathWave * 0.025;
      handRotate = 8 + Math.sin((t / 56) * Math.PI * 2) * 2.8;
    } else if (curAction === 'float') {
      jumpY = -24 + Math.sin((t / 110) * Math.PI * 2) * 8;
      bodyScaleY = 1 + breathWave * 0.014;
      bodyRotate = Math.sin((t / 140) * Math.PI * 2) * 0.55;
      handRotate = Math.sin((t / 110) * Math.PI * 2) * 1.5;
    } else if (curAction === 'fly') {
      // Aerodynamic cloud-surfing posture leaning into the wind
      jumpY = -12 + Math.sin((t / 26) * Math.PI * 2) * 7;
      bodyRotate = 10.5 + Math.sin((t / 30) * Math.PI * 2) * 2.2;
      bodyScaleY = 1 + breathWave * 0.018;
      handRotate = -14 + Math.sin((t / 22) * Math.PI * 2) * 4.5;
    } else if (curAction === 'defeat') {
      const heavyBreath = (Math.sin((t / 70) * Math.PI * 2) + 1) * 0.5;
      if (knockback) {
        if (elapsed < 0) {
          // Poised before the strike lands
          bodyRotate = 1.6 + Math.sin((t / 60) * Math.PI * 2) * 0.8;
          bodyScaleY = 1 + breathWave * 0.022;
          handRotate = 5 + Math.sin((t / 54) * Math.PI * 2) * 2.0;
        } else {
          // Sharp impact knockback settling into continuous weary heavy breathing (never freezes!)
          const recoil = interpolate(elapsed, [0, 2, 9, 21, 40], [0, 0.25, 1, 0.95, 0.48], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.inOut(Easing.quad),
          });
          const settled = interpolate(elapsed, [24, 42], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          lungeX = -recoil * 92;
          bodyRotate =
            -recoil * 22 +
            settled * (Math.sin((t / 70) * Math.PI * 2) * 1.15);
          handRotate = -recoil * 28 + settled * Math.sin((t / 70) * Math.PI * 2) * 2.2;
          jumpY =
            interpolate(elapsed, [1, 6, 11], [0, -38, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }) +
            settled * 6;
          bodyScaleY = 1 - recoil * 0.085 + settled * heavyBreath * 0.022;
          flash = elapsed < 5 ? 0.58 * (1 - elapsed / 5) : 0;
        }
      } else {
        const slump = interpolate(actF, [0, 16], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });
        bodyScaleY = 1 - slump * 0.06 + heavyBreath * 0.022;
        bodyRotate = -slump * 9 + Math.sin((t / 72) * Math.PI * 2) * 1.0;
        jumpY = slump * 6;
        handRotate = -slump * 16 + Math.sin((t / 72) * Math.PI * 2) * 2.0;
      }
    } else if (curAction === 'faint') {
      const slump = interpolate(actF, [0, 18], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.quad),
      });
      bodyScaleY = 1 - slump * 0.075 + breathWave * 0.016;
      const wobble = actF < 18 ? Math.sin(actF * 1.4) * 6 * (1 - actF / 18) : 0;
      bodyRotate = -slump * 22 + wobble + Math.sin((t / 84) * Math.PI * 2) * 0.7;
      jumpY = slump * 18;
      handRotate = -slump * 26;
      lungeX = knockback ? -slump * 30 : 0;
      flash = knockback && actF < 3 ? 0.8 : 0;
    } else if (curAction === 'cry') {
      // Genuine sobbing shoulders + heavy breath
      const sob = Math.pow((Math.sin((t / 40) * Math.PI * 2) + 1) * 0.5, 2);
      bodyScaleY = 0.962 + sob * 0.028;
      bodyRotate = -3.2 + Math.sin((t / 40) * Math.PI * 2) * 1.6;
      jumpY = 4 + sob * 3.5;
      handRotate = -9 + sob * 5;
    } else if (curAction === 'bow') {
      const bowFactor = computeBowFactor(actF);
      bodyRotate = bowFactor * 9.5 + Math.sin((t / 84) * Math.PI * 2) * 0.6;
      bodyScaleY = 1 - bowFactor * 0.028 + breathWave * 0.018;
      handRotate = bowFactor * 6;
    } else if (curAction === 'walk') {
      const step = Math.abs(Math.sin((t / 20) * Math.PI * 2));
      jumpY = -step * 12;
      bodyScaleY = 0.975 + step * 0.045;
      bodyRotate = 2.5 + Math.sin((t / 20) * Math.PI * 2) * 2.4;
      handRotate = Math.sin((t / 20) * Math.PI * 2) * 9;
    } else if (curAction === 'flee') {
      const step = Math.abs(Math.sin((t / 14) * Math.PI * 2));
      jumpY = -step * 11;
      bodyScaleY = 0.975 + step * 0.05;
      bodyRotate = 7.2 + Math.sin((t / 14) * Math.PI * 2) * 2.2;
      handRotate = -10 + step * 10;
    } else if (curAction === 'cower') {
      // Hunched low and shivering in fear (e.g. Jade Emperor under desk, terrified Yama)
      const shiver = Math.sin(t * 1.9);
      bodyScaleY = 0.88 + Math.sin((t / 18) * Math.PI * 2) * 0.015;
      jumpY = 16;
      bodyRotate = -10.5 + shiver * 2.4;
      handRotate = -18 + shiver * 4.5;
    } else if (curAction === 'pain') {
      // Periodic Kim Cô headband pain surges synced with 28-frame headache rings
      const phase = (rawF % 28) / 28;
      const surge = phase < 0.36 ? Math.sin((phase / 0.36) * Math.PI) : 0;
      const tremble = Math.sin(t * 2.5) * (1.4 + surge * 2.2);
      bodyScaleY = 0.92 - surge * 0.055;
      bodyRotate = -7 - surge * 7.5 + tremble;
      jumpY = 7 + surge * 7;
      handRotate = -24 - surge * 16;
    } else if (curAction === 'laugh') {
      // Hearty rhythmic chuckle bounce
      const chuckle = Math.abs(Math.sin((t / 9.5) * Math.PI));
      bodyScaleY = 0.98 + chuckle * 0.046;
      jumpY = -chuckle * 8;
      bodyRotate = -2.2 - chuckle * 3.0;
      handRotate = 6 + chuckle * 11;
    } else if (curAction === 'tend') {
      // Rhythmic caring lean-and-pat (e.g. Bajie reviving Wukong)
      const pat = Math.sin((t / 13) * Math.PI * 2);
      bodyRotate = 8 + pat * 2.8;
      bodyScaleY = 0.97 + breathWave * 0.02;
      handRotate = 20 + pat * 16;
    }

    if (seated) {
      const pose = seat(rawF);
      return { bodyScaleX: 1, bodyScaleY: 1, bodyRotate: 4 * pose, handRotate: 70 * pose, lungeX: 0, jumpY: 0, flash: 0 };
    }
    if (opening) {
      const pose = directPose(opening, slug, rawF, { bodyScaleY, bodyRotate, jumpY, handRotate, lungeX, flash });
      return { ...pose, bodyScaleX: 1 / pose.bodyScaleY };
    }
    const bodyScaleX = 1 / bodyScaleY;
    return { bodyScaleX, bodyScaleY, bodyRotate, jumpY, handRotate, lungeX, flash };
  };

  const now = sampleMotion(localFrame);
  // Head lags 2 frames behind body; half squash-stretch amplitude
  const headLag = sampleMotion(localFrame - 2);
  const headScaleY = 1 + (headLag.bodyScaleY - 1) * 0.45;
  const headScaleX = 1 / headScaleY;
  const talkActive = speechActivity !== null ? (speechActivity > 0.12 ? 0.5 + speechActivity * 0.7 : 0.2) : (localFrame % 75) < 48 ? 1 : 0.4;
  const headExtraRotate = seated
    ? sitting * (6 + Math.sin(Math.min(99, frame) * 0.28) * 1.6)
    : pleading
    ? opening.beat === 4
      ? -6
      : 4
    : curAction === 'talk'
    ? Math.sin(((localFrame + seed) / 24) * Math.PI * 2) * 3.6 * talkActive
    : curAction === 'cry'
    ? 4.6 + Math.sin(((localFrame + seed) / 40) * Math.PI * 2) * 1.5
    : curAction === 'pain'
    ? 6.5 + Math.sin(localFrame * 2.2) * 2.6
    : curAction === 'laugh'
    ? -3.5 - Math.abs(Math.sin(((localFrame + seed) / 9.5) * Math.PI)) * 3.2
    : curAction === 'cower'
    ? 5.5 + Math.sin(localFrame * 1.7) * 1.8
    : curAction === 'faint'
    ? -4
    : Math.sin(((localFrame + seed) / 96) * Math.PI * 2) * 0.9;

  // Hair (`toc-sung`) gets subtle secondary lag for EVERY character (even halo deities!)
  const hairLag = sampleMotion(localFrame - 4);
  const tocSungExtraRotate = clamp((hairLag.bodyRotate - now.bodyRotate) * 0.85, -3.2, 3.2);

  // Archetype-driven `phia-sau` back layer transform (tails wag, wings flap, ribbons billow, halos glow!)
  const tNow = localFrame + (seed % 37);
  let backTransform = `rotate(${clamp((hairLag.bodyRotate - now.bodyRotate) * 1.0, -3.5, 3.5)}deg)`;
  let backFilter: string | undefined;
  if (isHaloBack) {
    const haloPulse = 1 + Math.sin((tNow / 54) * Math.PI * 2) * 0.026;
    backTransform = `scale(${haloPulse.toFixed(4)})`;
    backFilter = 'drop-shadow(0 0 18px rgba(255, 224, 130, 0.52))';
  } else if (isTailChar) {
    const excited = curAction === 'bounce' || curAction === 'attack' || curAction === 'laugh' || curAction === 'fly' || curExpr === 'vui';
    const sad = curAction === 'defeat' || curAction === 'cry' || curAction === 'faint' || curAction === 'cower' || curAction === 'pain';
    const wagPeriod = excited ? 18 : sad ? 68 : 34;
    const wagAmp = excited ? 7.5 : sad ? 1.8 : 4.2;
    const droop = sad ? -6 : curAction === 'fly' ? -9 : 0;
    const wag = Math.sin((tNow / wagPeriod) * Math.PI * 2) * wagAmp + droop + tocSungExtraRotate * 0.5;
    backTransform = `rotate(${wag.toFixed(2)}deg)`;
  } else if (isWingChar) {
    const airborne = curAction === 'float' || curAction === 'fly' || curAction === 'attack';
    const flapFreq = airborne ? 14 : 46;
    const flap = Math.sin((tNow / flapFreq) * Math.PI * 2);
    const wingScaleX = 1 + flap * (airborne ? 0.09 : 0.025);
    const wingRot = flap * (airborne ? 4.8 : 1.2);
    backTransform = `rotate(${wingRot.toFixed(2)}deg) scaleX(${wingScaleX.toFixed(4)})`;
  } else if (isRibbonChar) {
    const wave = Math.sin((tNow / 24) * Math.PI * 2) * 3.4 + tocSungExtraRotate;
    backTransform = `rotate(${wave.toFixed(2)}deg)`;
  } else if (isMultiHeadChar) {
    const rumble = Math.sin((tNow / 20) * Math.PI * 2) * 1.9;
    backTransform = `rotate(${rumble.toFixed(2)}deg)`;
  }

  // Deterministic blinking every ~3.2s, closed for 4 frames
  const blinkCycle = 92 + (seed % 28);
  const blinkPos = (localFrame + seed) % blinkCycle;
  const isBlinking =
    curExpr !== 'nham' &&
    curExpr !== 'vui' &&
    curAction !== 'cry' &&
    curAction !== 'faint' &&
    curAction !== 'pain' &&
    blinkPos >= blinkCycle - 4;

  const shocked = opening?.segment === 2 && opening.beat === 6 && slug === 'ton-ngo-khong' && frame >= 61;
  const activeEyeExpr: Expression = seated
    ? frame >= 21 && frame < 40
      ? 'nham'
      : 'buon'
    : shocked
    ? 'ngac-nhien'
    : pleading
    ? opening.beat === 3
      ? 'nham'
      : opening.beat === 4
      ? 'ngac-nhien'
      : 'buon'
    : curAction === 'faint'
    ? 'nham'
    : isBlinking
    ? 'nham'
    : curExpr;
  const activeBrowExpr: Expression = shocked ? 'ngac-nhien' : curExpr;

  // Natural mouth resolution:
  // 1) Special Opening cues
  // 2) Audio-driven lip-sync for 'talk'
  // 3) Automatic expression-to-mouth mapping when mouth === 'none' (keeps 'closed' explicitly mouthless)
  let resolvedMouth: MouthState;
  if (shocked) {
    resolvedMouth = 'ngac-nhien';
  } else if (pleading && opening.beat === 5 && frame % 8 < 4) {
    resolvedMouth = 'noi';
  } else if (curAction === 'talk' && (curMouth === 'none' || curMouth === 'noi')) {
    if (voiceEnergy !== null) {
      const talkingNow = voiceEnergy > 0.2;
      const syllableOpen = voiceEnergy > 0.44 ? Math.floor(localFrame / 3) % 3 !== 2 : talkingNow;
      resolvedMouth = talkingNow && syllableOpen ? 'noi' : defaultMouthForExpression(curExpr);
    } else {
      const inPhrase = (localFrame % 75) < 44;
      const flap = inPhrase && Math.floor(localFrame / 3) % 2 === 0;
      resolvedMouth = flap ? 'noi' : 'none';
    }
  } else if (curMouth === 'closed') {
    resolvedMouth = 'none';
  } else if (curMouth === 'none') {
    if (curAction === 'cry') resolvedMouth = 'buon';
    else if (curAction === 'laugh') resolvedMouth = 'cuoi';
    else if (curAction === 'pain') resolvedMouth = 'gian';
    else resolvedMouth = defaultMouthForExpression(curExpr);
  } else {
    resolvedMouth = curMouth;
  }

  // Automatic teardrop VFX when crying, dizzy when fainted, headache when in pain (unless overridden)
  const activeVfx: EmotionVfx = seated
    ? 'none'
    : curVfx !== 'none'
    ? curVfx
    : curAction === 'cry'
    ? 'tear'
    : curAction === 'faint'
    ? 'dizzy'
    : curAction === 'pain'
    ? 'headache'
    : 'none';

  // Clasped-hands crossfade for Wukong's bow (never gets stuck after rising upright!)
  const wukongBowFactor =
    slug === 'ton-ngo-khong' && curAction === 'bow'
      ? computeBowFactor(Math.max(0, localFrame - actionDelayFrames))
      : 0;
  const claspOpacity =
    slug !== 'ton-ngo-khong'
      ? 0
      : pleading || gesture === 'clasp'
      ? 1
      : curAction === 'bow'
      ? clamp(wukongBowFactor * 1.8, 0, 1)
      : 0;
  const propOpacity = clamp(1 - Math.max(claspOpacity, pointP), 0, 1);

  // Compute foot dust trigger mode & age
  const actFNow = Math.max(0, localFrame - actionDelayFrames);
  const attackCycleF = singleStrike ? Math.min(actFNow, 60) : actFNow % 92;
  let dustMode: 'none' | 'dash' | 'slide' | 'hop' | 'run' = 'none';
  let dustAge = -1;
  if (!hideShadow && !seated && curAction !== 'float' && curAction !== 'fly') {
    if (curAction === 'attack' && attackCycleF >= 10 && attackCycleF <= 28) {
      dustMode = 'dash';
      dustAge = attackCycleF - 10;
    } else if (curAction === 'hit' && localFrame >= actionDelayFrames) {
      const hc = (localFrame - actionDelayFrames) % 92;
      if (hc >= 1 && hc <= 19) {
        dustMode = 'slide';
        dustAge = hc - 1;
      }
    } else if (curAction === 'defeat' && knockback && localFrame >= actionDelayFrames) {
      const dc = localFrame - actionDelayFrames;
      if (dc >= 1 && dc <= 19) {
        dustMode = 'slide';
        dustAge = dc - 1;
      }
    } else if (curAction === 'bounce') {
      const bc = actFNow % 135;
      if (bc >= 16 && bc <= 32) {
        dustMode = 'hop';
        dustAge = bc - 16;
      }
    } else if (curAction === 'flee') {
      dustMode = 'run';
      dustAge = localFrame % 16;
    }
  }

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

  const envFilter = computeEnvFilter(background, mood, now.flash, localFrame);
  const resolvedWindImpulse =
    windImpulseAt !== undefined ? windImpulseAt : opening?.segment === 1 && opening.beat < 2 ? 16 : undefined;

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
        transform: `translate(${enterTx + now.lungeX * (flipX ? -1 : 1)}px, ${enterTy}px) scale(${
          flipX ? -effectiveScale : effectiveScale
        }, ${effectiveScale})`,
        filter: envFilter,
      }}
    >
      {/* 0. Faction-Specific Character Halo / Aura behind body & head */}
      {isHaloVfx(activeVfx) && (
        <CharacterHalo
          slug={slug}
          vfx={activeVfx}
          frame={Math.max(0, localFrame - vfxStartFrame)}
          headX={headCenter.x}
          headY={headCenter.y}
          bodyX={bodyPivot.x}
          groundY={groundY}
          uid={uid}
        />
      )}

      {/* 1. Ground Shadow (stays on ground plane) */}
      {!hideShadow && hasLayer('bong-do') && !(opening?.segment === 2 && opening.beat === 1) && (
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

      {/* 1b. Foot Dust Puffs on ground plane */}
      <FootDustPuffs cx={bodyPivot.x} groundY={groundY} mode={dustMode} t={dustAge} />

      {/* Body Root Rig */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${bodyPivot.x}px ${bodyPivot.y}px`,
          transform: `translateY(${localJumpY}px) rotate(${now.bodyRotate}deg) scale(${now.bodyScaleX}, ${now.bodyScaleY})`,
        }}
      >
        {/* 2. Back accessories (tail, halo, wings, silk ribbon) with archetype-specific motion */}
        {hasLayer('phia-sau') && (
          <Img
            src={layerUrl(layerMap.get('phia-sau')!.file)}
            style={{
              ...layerImgStyle,
              transformOrigin: isHaloBack
                ? `${headCenter.x}px ${headCenter.y}px`
                : isWingChar
                ? `${bodyPivot.x}px ${neckPivot.y + 80}px`
                : `${bodyPivot.x}px ${bodyPivot.y}px`,
              transform: backTransform,
              filter: backFilter,
            }}
          />
        )}

        <GeneralDress slug={slug} frame={localFrame} layer="cape" windImpulseAt={resolvedWindImpulse} />

        {/* 3. Prop / Weapon behind hand */}
        {!curHideProp && propOpacity > 0.01 && hasLayer('dao-cu') && (
          <Img
            src={layerUrl(layerMap.get('dao-cu')!.file)}
            style={{
              ...layerImgStyle,
              opacity: propOpacity,
              transformOrigin: `${handPivot.x}px ${handPivot.y}px`,
              transform: `translate(${sitting * 188}px, ${sitting * 178}px) rotate(${now.handRotate}deg)`,
            }}
          />
        )}

        {/* 3b. Dynamic Weapon Smear Arc during strike snap */}
        {!curHideProp && curAction === 'attack' && hasLayer('dao-cu') && (
          <WeaponSmearArc cycleF={attackCycleF} handX={handPivot.x} handY={handPivot.y} />
        )}

        {/* 4. Body */}
        {hasLayer('than') && (
          <Img
            src={layerUrl(layerMap.get('than')!.file)}
            style={
              seated
                ? {
                    ...layerImgStyle,
                    transformOrigin: '394px 1004px',
                    transform: 'scaleY(' + (1 - 0.47 * sitting) + ')',
                  }
                : layerImgStyle
            }
          />
        )}
        <GeneralDress slug={slug} frame={localFrame} layer="armor" windImpulseAt={resolvedWindImpulse} />
        {(seated || claspOpacity > 0.01 || isPointing) && (
          <GestureDetails
            seated={seated}
            clasped={claspOpacity > 0.01}
            claspOpacity={claspOpacity}
            pointing={isPointing}
            frame={seated ? frame : localFrame}
            slug={slug}
          />
        )}

        {/* Head Rig */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${neckPivot.x}px ${neckPivot.y}px`,
            transform: `translateY(${sitting * 210}px) rotate(${headExtraRotate}deg) scale(${headScaleX}, ${headScaleY})`,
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
                transform: `rotate(${tocSungExtraRotate * 0.65}deg)`,
              }}
            />
          )}

          <GeneralDress slug={slug} frame={localFrame} layer="crown" windImpulseAt={resolvedWindImpulse} />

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

          {seated && <SingleTear f={frame} />}
          {/* 11. Localized Emotion / Story VFX */}
          <EmotionOverlay
            vfx={activeVfx}
            frame={Math.max(0, localFrame - vfxStartFrame)}
            headCenterX={headCenter.x}
            headCenterY={headCenter.y}
            headDiameter={meta.headDiameterPx || 386}
            flipX={flipX}
            uid={uid}
          />
        </div>

        {/* 10. Foreground Hand (fades smoothly with clasped/pointing gesture or hideProp) */}
        {!curHideProp && propOpacity > 0.01 && (!seated || frame < 17) && hasLayer('ban-tay') && (
          <Img
            src={layerUrl(layerMap.get('ban-tay')!.file)}
            style={{
              ...layerImgStyle,
              opacity: seated ? interpolate(frame, [10, 17], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : propOpacity,
              transformOrigin: `${handPivot.x}px ${handPivot.y}px`,
              transform: `rotate(${now.handRotate}deg)`,
            }}
          />
        )}
      </div>
    </div>
  );
};
