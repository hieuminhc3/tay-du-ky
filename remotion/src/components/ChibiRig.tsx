import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import charactersMetaRaw from '../data/characters-meta.json';
import type {
  CharacterAction,
  CharacterMeta,
  CharacterSlug,
  EnterDirection,
  Expression,
  MouthState,
} from '../types';

const charactersMeta = charactersMetaRaw as Record<CharacterSlug, CharacterMeta>;

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) % 997;
  }
  return h;
}

export interface ChibiRigProps {
  slug: CharacterSlug;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  expression?: Expression;
  mouth?: MouthState;
  action?: CharacterAction;
  enterFrom?: EnterDirection;
  delayFrames?: number;
  zIndex?: number;
}

/**
 * Rigged 2D Chibi character component reading exact canvas, layers, and pivots
 * from nhan-vat/<slug>/meta.json (bundled in characters-meta.json).
 *
 * Follows animation-and-layers.md rules:
 * - Nested rig hierarchy (body -> head -> hair/eyes/brows/mouth)
 * - Volume-preserving squash & stretch (scaleX * scaleY = 1)
 * - 60-frame (2.0s @ 30fps) idle breathing cycle (scaleY: 1 -> 1.03)
 * - 2-3 frame head lag and 4-frame hair/back lag
 * - Deterministic periodic blinking every ~3.0s
 */
export const ChibiRig: React.FC<ChibiRigProps> = ({
  slug,
  x,
  y,
  scale = 1,
  flipX = false,
  expression = 'binh-thuong',
  mouth = 'none',
  action = 'idle',
  enterFrom = 'none',
  delayFrames = 0,
  zIndex = 10,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const meta = charactersMeta[slug];

  if (!meta) {
    return null;
  }

  const localFrame = Math.max(0, frame - delayFrames);
  const seed = hashSlug(slug);

  // Entrance spring
  const enterProgress =
    enterFrom === 'none'
      ? 1
      : spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 120, mass: 0.9 },
        });

  let enterTx = 0;
  let enterTy = 0;
  let enterScale = 1;
  let enterOpacity = 1;

  if (enterFrom === 'left') {
    enterTx = interpolate(enterProgress, [0, 1], [-420, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'right') {
    enterTx = interpolate(enterProgress, [0, 1], [420, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'bottom') {
    enterTy = interpolate(enterProgress, [0, 1], [260, 0]);
    enterOpacity = interpolate(enterProgress, [0, 0.3], [0, 1], { extrapolateRight: 'clamp' });
  } else if (enterFrom === 'pop') {
    enterScale = interpolate(enterProgress, [0, 1], [0.2, 1]);
    enterOpacity = interpolate(enterProgress, [0, 0.25], [0, 1], { extrapolateRight: 'clamp' });
  }

  // Body motion helper (sampled at f for lag computation)
  const sampleMotion = (f: number) => {
    const t = Math.max(0, f) + (seed % 37);
    // Base idle breathing: 60 frames = 2.0s at 30fps, scaleY 1.0 -> 1.03
    const breathWave = (Math.sin((t / 60) * Math.PI * 2) + 1) * 0.5;
    let bodyScaleY = 1 + breathWave * 0.03;
    let bodyRotate = Math.sin((t / 90) * Math.PI * 2) * 1.1;
    let jumpY = 0;
    let handRotate = Math.sin((t / 60) * Math.PI * 2) * 3;

    if (action === 'talk') {
      const talkBounce = Math.abs(Math.sin((t / 14) * Math.PI * 2));
      bodyScaleY = 1 + talkBounce * 0.045;
      bodyRotate = Math.sin((t / 28) * Math.PI * 2) * 2.5;
      handRotate = Math.sin((t / 16) * Math.PI * 2) * 8;
    } else if (action === 'bounce') {
      const bounceWave = Math.abs(Math.sin((t / 22) * Math.PI * 2));
      jumpY = -bounceWave * 36;
      bodyScaleY = 0.94 + bounceWave * 0.12;
      handRotate = -10 + bounceWave * 18;
    } else if (action === 'attack') {
      const swing = Math.sin((t / 18) * Math.PI * 2);
      bodyScaleY = 1 + swing * 0.07;
      bodyRotate = swing * 7;
      jumpY = -Math.max(0, swing) * 22;
      handRotate = swing * 24;
    } else if (action === 'float') {
      jumpY = -36 + Math.sin((t / 55) * Math.PI * 2) * 18;
      bodyScaleY = 1 + breathWave * 0.02;
      bodyRotate = Math.sin((t / 70) * Math.PI * 2) * 2;
    } else if (action === 'defeat') {
      bodyScaleY = 0.93 + breathWave * 0.02;
      bodyRotate = -12 + Math.sin((t / 40) * Math.PI * 2) * 1.5;
      jumpY = 10;
      handRotate = -18;
    } else if (action === 'cry') {
      const sob = Math.abs(Math.sin((t / 12) * Math.PI * 2));
      bodyScaleY = 0.95 + sob * 0.05;
      bodyRotate = Math.sin((t / 12) * Math.PI * 2) * 3;
      jumpY = 4 + sob * 5;
    } else if (action === 'bow') {
      bodyRotate = 10 + Math.sin((t / 60) * Math.PI * 2) * 1.5;
      bodyScaleY = 0.97 + breathWave * 0.02;
    }

    const bodyScaleX = 1 / bodyScaleY;
    return { bodyScaleX, bodyScaleY, bodyRotate, jumpY, handRotate };
  };

  const now = sampleMotion(localFrame);
  // Head lags 2 frames behind body; half squash-stretch amplitude
  const headLag = sampleMotion(localFrame - 2);
  const headScaleY = 1 + (headLag.bodyScaleY - 1) * 0.5;
  const headScaleX = 1 / headScaleY;
  const headExtraRotate =
    action === 'talk'
      ? Math.sin(((localFrame + seed) / 20) * Math.PI * 2) * 3
      : action === 'cry'
      ? 6 + Math.sin(((localFrame + seed) / 10) * Math.PI * 2) * 2.5
      : Math.sin(((localFrame + seed) / 75) * Math.PI * 2) * 1.5;

  // Hair & back layer lag 4 frames
  const hairLag = sampleMotion(localFrame - 4);
  const hairExtraRotate = (hairLag.bodyRotate - now.bodyRotate) * 1.4;

  // Deterministic blinking every ~96 frames (~3.2s), closed for 4 frames
  const blinkCycle = 88 + (seed % 28);
  const blinkPos = (localFrame + seed) % blinkCycle;
  const isBlinking =
    expression !== 'nham' &&
    expression !== 'vui' &&
    action !== 'cry' &&
    blinkPos >= blinkCycle - 4;

  const activeEyeExpr: Expression = isBlinking ? 'nham' : expression;
  const activeBrowExpr: Expression = expression;

  // Mouth visibility & talking lip-flap
  let resolvedMouth: MouthState = mouth;
  if (mouth === 'none' && action === 'talk') {
    const flap = Math.floor(localFrame / 5) % 2 === 0;
    resolvedMouth = flap ? 'noi' : 'none';
  } else if (mouth === 'none' && action === 'cry') {
    resolvedMouth = 'buon';
  } else if (mouth === 'noi' && action === 'talk') {
    const flap = Math.floor(localFrame / 5) % 3 !== 0;
    resolvedMouth = flap ? 'noi' : 'none';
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
  const handPivot = meta.pivots['hand-center'] ?? {
    x: meta.canvas.width * 0.65,
    y: meta.canvas.height * 0.7,
  };

  const layerUrl = (filename: string) =>
    staticFile(`nhan-vat/${slug}/layers/${filename}`);

  // Shadow shrinks slightly when character jumps or floats
  const shadowScale = interpolate(now.jumpY, [-60, 0, 15], [0.72, 1, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const { width, height, groundY } = meta.canvas;
  const effectiveScale = scale * enterScale;

  // Position container so (bodyPivot.x, groundY) aligns with (x, y)
  const left = x - bodyPivot.x;
  const top = y - groundY;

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
            opacity: shadowScale * 0.9,
          }}
        />
      )}

      {/* Body Root Rig */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: `${bodyPivot.x}px ${bodyPivot.y}px`,
          transform: `translateY(${now.jumpY}px) rotate(${now.bodyRotate}deg) scale(${now.bodyScaleX}, ${now.bodyScaleY})`,
        }}
      >
        {/* 2. Back accessories (tail, halo, cape) with slight lag */}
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
        {hasLayer('dao-cu') && (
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

        {/* Head Rig (inherits body transform, adds lagged squash & tilt) */}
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

          {/* 6. Hair / Crown / Horns / Ears */}
          {hasLayer('toc-sung') && (
            <Img
              src={layerUrl(layerMap.get('toc-sung')!.file)}
              style={{
                ...layerImgStyle,
                transformOrigin: `${neckPivot.x}px ${neckPivot.y}px`,
                transform: `rotate(${hairExtraRotate * 0.7}deg)`,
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

          {/* 9. Mouth (optional, off by default) */}
          {hasLayer('mieng') && resolvedMouth !== 'none' && (
            <Img
              src={layerUrl(`mieng-${resolvedMouth}.png`)}
              style={layerImgStyle}
            />
          )}
        </div>

        {/* 10. Foreground Hand (overlaps prop handle) */}
        {hasLayer('ban-tay') && (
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
