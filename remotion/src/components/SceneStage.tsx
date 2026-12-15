import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import type {
  ActorPlacement,
  AudioSegment,
  BackgroundSlug,
  CameraFocus,
  CameraMotion,
  MoodTint,
  OverlaySpec,
  SceneDirection,
  SplitPanelSpec,
  SplitScreenSpec,
  StagePropSpec,
} from '../types';
import { ChibiRig } from './ChibiRig';
import { AmbientEffects, StagePropsLayer } from './Effects';
import { SceneOverlay } from './Overlays';

const MOOD_OVERLAY: Record<MoodTint, string> = {
  neutral: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 48%, rgba(12,8,5,0.42) 100%)',
  dramatic: 'radial-gradient(circle at 50% 45%, rgba(60,10,5,0.10) 32%, rgba(18,5,3,0.65) 100%)',
  warm: 'radial-gradient(circle at 50% 40%, rgba(255,195,90,0.10) 34%, rgba(24,14,5,0.46) 100%)',
  dark: 'radial-gradient(circle at 50% 45%, rgba(10,14,28,0.20) 28%, rgba(5,8,18,0.72) 100%)',
  golden: 'radial-gradient(circle at 50% 35%, rgba(255,215,110,0.20) 28%, rgba(30,18,4,0.48) 100%)',
};

interface ResolvedBeat {
  beatIndex: number;
  beatFrame: number;
  beatDurationFrames: number;
  background: BackgroundSlug;
  camera: CameraMotion;
  cameraFocus?: CameraFocus;
  mood: MoodTint;
  actors: ActorPlacement[];
  props?: StagePropSpec[];
  overlay?: OverlaySpec | null;
  splitScreen?: SplitScreenSpec | null;
  bgChangedFromPrevBeat: boolean;
}

function resolveActiveBeat(
  direction: SceneDirection,
  frame: number,
  dur: number
): ResolvedBeat {
  const beats = direction.beats;
  if (!beats || beats.length === 0) {
    return {
      beatIndex: 0,
      beatFrame: frame,
      beatDurationFrames: dur,
      background: direction.background,
      camera: direction.camera ?? 'ken-burns-in',
      cameraFocus: direction.cameraFocus,
      mood: direction.mood ?? 'neutral',
      actors: direction.actors,
      props: direction.props,
      overlay: direction.overlay,
      splitScreen: direction.splitScreen,
      bgChangedFromPrevBeat: false,
    };
  }

  // Sort beat start frames ascending
  const starts = beats.map((b) => Math.floor(Math.max(0, Math.min(0.95, b.at)) * dur));
  let activeIdx = 0;
  for (let i = 0; i < starts.length; i++) {
    if (frame >= starts[i]) {
      activeIdx = i;
    }
  }

  const startF = starts[activeIdx];
  const endF = activeIdx + 1 < starts.length ? starts[activeIdx + 1] : dur;
  const beat = beats[activeIdx];
  const prevBeat = activeIdx > 0 ? beats[activeIdx - 1] : null;
  const resolvedBg = beat.background ?? direction.background;
  const prevBg = prevBeat ? prevBeat.background ?? direction.background : direction.background;

  return {
    beatIndex: activeIdx,
    beatFrame: Math.max(0, frame - startF),
    beatDurationFrames: Math.max(1, endF - startF),
    background: resolvedBg,
    camera: beat.camera ?? direction.camera ?? 'ken-burns-in',
    cameraFocus: beat.cameraFocus ?? direction.cameraFocus,
    mood: beat.mood ?? direction.mood ?? 'neutral',
    actors: beat.actors ?? direction.actors,
    props: beat.props ?? direction.props,
    overlay: beat.overlay === undefined ? direction.overlay : beat.overlay,
    splitScreen: beat.splitScreen === undefined ? direction.splitScreen : beat.splitScreen,
    bgChangedFromPrevBeat:
      activeIdx > 0 &&
      (resolvedBg !== prevBg ||
        Boolean(beat.splitScreen) !== Boolean(prevBeat?.splitScreen) ||
        Boolean(beat.overlay) !== Boolean(prevBeat?.overlay)),
  };
}

const SplitHalfPanel: React.FC<{
  panel: SplitPanelSpec;
  side: 'left' | 'right';
  beatFrame: number;
  beatDurationFrames: number;
}> = ({ panel, side, beatFrame, beatDurationFrames }) => {
  const bgScale = interpolate(beatFrame, [0, beatDurationFrames], [1.03, 1.09], {
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 1080,
        overflow: 'hidden',
        borderRight: side === 'left' ? '2px solid #D9B66A' : undefined,
        borderLeft: side === 'right' ? '2px solid #D9B66A' : undefined,
      }}
    >
      {/* Unified Panel Camera (Background + Actors locked together) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${bgScale})`,
          transformOrigin: '50% 65%',
        }}
      >
        <Img
          src={staticFile(`boi-canh/${panel.background}.png`)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: MOOD_OVERLAY[panel.mood ?? 'neutral'],
          }}
        />
        {/* Actors placed in 960x1080 panel space (x = 480 is panel center) */}
        {panel.actors.map((actor, idx) => (
          <ChibiRig
            key={`${actor.slug}-${idx}`}
            {...actor}
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
        ))}
      </div>

      {/* Props in panel space (scaled to fit 960px half if needed) */}
      {panel.props && panel.props.length > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'scale(0.5, 1)',
            transformOrigin: 'top left',
            pointerEvents: 'none',
          }}
        >
          <StagePropsLayer
            props={panel.props}
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
        </div>
      )}
    </div>
  );
};

export interface SceneStageProps {
  segment: AudioSegment;
  direction: SceneDirection;
  fadeIn?: boolean;
  fadeOut?: boolean;
}

export const SceneStage: React.FC<SceneStageProps> = ({
  segment,
  direction,
  fadeIn = false,
  fadeOut = false,
}) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, segment.durationInFrames);

  const active = resolveActiveBeat(direction, frame, dur);
  const { beatFrame, beatDurationFrames, camera, cameraFocus, mood, background } = active;

  // Unified Camera Rig transform (wraps BOTH background and actors -> ZERO foot sliding!)
  let stageScale = 1.02;
  let stageTx = 0;
  let stageTy = 0;
  const focusX = cameraFocus?.x ?? 960;
  const focusY = cameraFocus?.y ?? 620;

  if (camera === 'ken-burns-in') {
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.01, 1.08], {
      extrapolateRight: 'clamp',
    });
  } else if (camera === 'ken-burns-out') {
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.09, 1.01], {
      extrapolateRight: 'clamp',
    });
  } else if (camera === 'pan-left') {
    stageScale = 1.07;
    stageTx = interpolate(beatFrame, [0, beatDurationFrames], [34, -34], {
      extrapolateRight: 'clamp',
    });
  } else if (camera === 'pan-right') {
    stageScale = 1.07;
    stageTx = interpolate(beatFrame, [0, beatDurationFrames], [-34, 34], {
      extrapolateRight: 'clamp',
    });
  } else if (camera === 'close-up') {
    const targetZoom = cameraFocus?.zoom ?? 1.32;
    stageScale = interpolate(beatFrame, [0, Math.min(28, beatDurationFrames)], [1.04, targetZoom], {
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  } else if (camera === 'pull-back') {
    const startZoom = cameraFocus?.zoom ?? 1.28;
    stageScale = interpolate(beatFrame, [0, Math.min(40, beatDurationFrames)], [startZoom, 1.02], {
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  } else if (camera === 'shake') {
    stageScale = 1.05;
  } else {
    stageScale = 1.01;
  }

  // Triggered crisp impact shake (either via camera='shake' or cameraFocus.shakeAt)
  const shakeStart = cameraFocus?.shakeAt ?? (camera === 'shake' ? 0 : -1);
  if (shakeStart >= 0 && beatFrame >= shakeStart && beatFrame <= shakeStart + 24) {
    const sf = beatFrame - shakeStart;
    const decay = interpolate(sf, [0, 24], [1, 0], { extrapolateRight: 'clamp' });
    stageTx += Math.sin(sf * 2.1) * 11 * decay;
    stageTy += Math.cos(sf * 2.5) * 7 * decay;
  }

  // Scene fade-in / fade-out + smooth sub-beat transition fade
  const inOpacity = fadeIn
    ? interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 1;
  const outOpacity = fadeOut
    ? interpolate(frame, [Math.max(0, dur - 6), dur], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const beatFade = active.bgChangedFromPrevBeat
    ? interpolate(beatFrame, [0, 7], [0.25, 1], { extrapolateRight: 'clamp' })
    : 1;
  const sceneOpacity = Math.min(inOpacity, outOpacity) * beatFade;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120C08', opacity: sceneOpacity }}>
      {/* Voiceover Audio */}
      <Audio src={staticFile(segment.audioFile)} />

      {/* Strict Separation: Dedicated Full-Screen Text Explainer Scene vs Pure Visual Character Scene */}
      {active.overlay ? (
        <SceneOverlay overlay={active.overlay} beatFrame={beatFrame} />
      ) : active.splitScreen ? (
        <AbsoluteFill style={{ display: 'flex', flexDirection: 'row' }}>
          <SplitHalfPanel
            panel={active.splitScreen.left}
            side="left"
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
          <SplitHalfPanel
            panel={active.splitScreen.right}
            side="right"
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
        </AbsoluteFill>
      ) : (
        /* Unified Stage Camera Container (Pure visual storytelling — ZERO text!) */
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transformOrigin: `${focusX}px ${focusY}px`,
              transform: `translate(${stageTx}px, ${stageTy}px) scale(${stageScale})`,
            }}
          >
            {/* Background layer with subtle depth parallax */}
            <Img
              src={staticFile(`boi-canh/${background}.png`)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(1.03) translate(${stageTx * -0.15}px, 0px)`,
                transformOrigin: 'center center',
              }}
            />

            {/* Atmospheric ambient VFX */}
            <AmbientEffects background={background} mood={mood} />

            {/* Atmospheric vignette & mood */}
            <AbsoluteFill
              style={{
                background: MOOD_OVERLAY[mood],
                pointerEvents: 'none',
                zIndex: 7,
              }}
            />

            {/* Character Actors (locked to camera floor -> zero foot sliding!) */}
            <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 12 }}>
              {active.actors.map((actor, idx) => (
                <ChibiRig
                  key={`${active.beatIndex}-${actor.slug}-${idx}`}
                  {...actor}
                  beatFrame={beatFrame}
                  beatDurationFrames={beatDurationFrames}
                />
              ))}
            </AbsoluteFill>

            {/* Standalone Narrative Props & Action VFX */}
            <StagePropsLayer
              props={active.props}
              beatFrame={beatFrame}
              beatDurationFrames={beatDurationFrames}
            />
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
