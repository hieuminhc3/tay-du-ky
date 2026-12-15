import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  Sequence,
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
import { choreographBeat, impactFrames, collectSfx, type SfxEvent } from './Choreography';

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
  /** Frames since the current overlay type started (across consecutive beats sharing it). */
  overlayFrame: number;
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
      overlayFrame: frame,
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

  // Consecutive beats that show the same overlay type (e.g. three-losses 1 → 2 → 3) keep one intro:
  // only the highlight changes, the heading and cards do not re-enter.
  const overlayOf = (i: number) =>
    beats[i].overlay === undefined ? direction.overlay : beats[i].overlay;
  const currentOverlayType = overlayOf(activeIdx)?.type;
  let overlayStartIdx = activeIdx;
  while (
    currentOverlayType &&
    overlayStartIdx > 0 &&
    overlayOf(overlayStartIdx - 1)?.type === currentOverlayType
  ) {
    overlayStartIdx--;
  }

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
    overlayFrame: Math.max(0, frame - starts[overlayStartIdx]),
    splitScreen: beat.splitScreen === undefined ? direction.splitScreen : beat.splitScreen,
    bgChangedFromPrevBeat:
      activeIdx > 0 &&
      (resolvedBg !== prevBg ||
        Boolean(beat.splitScreen) !== Boolean(prevBeat?.splitScreen) ||
        (overlayOf(activeIdx) ?? null)?.type !== (overlayOf(activeIdx - 1) ?? null)?.type),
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

      {/* Panel tag (e.g. "LÚC TRẺ" / "LÚC ĐI LÀM") */}
      {(panel.tag || panel.label) && (
        <div
          style={{
            position: 'absolute',
            top: 46,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 30,
            transform: `scale(${interpolate(beatFrame, [0, 6, 10], [0.4, 1.12, 1], { extrapolateRight: 'clamp' })})`,
          }}
        >
          <div
            style={{
              padding: '12px 30px',
              borderRadius: 14,
              background: panel.accent === 'red' ? '#B84434' : panel.accent === 'blue' ? '#2F6FA6' : '#B8842E',
              border: '5px solid #2A1B10',
              color: '#FFF6E0',
              fontFamily: "'Be Vietnam Pro', 'Segoe UI', sans-serif",
              fontWeight: 900,
              fontSize: 46,
              letterSpacing: 1,
              boxShadow: '0 8px 0 rgba(0,0,0,0.25)',
            }}
          >
            {panel.tag || panel.label}
          </div>
        </div>
      )}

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
  /** How to enter when fadeIn: classic fade or a cloud-sweep reveal */
  transitionIn?: 'fade' | 'cloud-left' | 'cloud-right';
}

export const SceneStage: React.FC<SceneStageProps> = ({
  segment,
  direction,
  fadeIn = false,
  fadeOut = false,
  transitionIn = 'fade',
}) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, segment.durationInFrames);

  const rawActive = resolveActiveBeat(direction, frame, dur);
  // Fight choreography: pull fighters into striking range, desync attackers, sync clash sparks
  const choreographed = React.useMemo(
    () => choreographBeat(rawActive.actors, rawActive.props, rawActive.cameraFocus),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [direction, rawActive.beatIndex]
  );
  const active = { ...rawActive, ...choreographed };
  const { beatFrame, beatDurationFrames, camera, cameraFocus, mood, background } = active;
  const sfxEvents: SfxEvent[] = React.useMemo(
    () => collectSfx(direction, dur, transitionIn !== 'fade' && fadeIn),
    [direction, dur, transitionIn, fadeIn]
  );

  // Unified Camera Rig transform (wraps BOTH background and actors -> ZERO foot sliding!)
  let stageScale = 1.02;
  let stageTx = 0;
  let stageTy = 0;
  let focusX = cameraFocus?.x ?? 960;
  let focusY = cameraFocus?.y ?? 620;
  const smooth = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin) } as const;

  if (camera === 'ken-burns-in') {
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.02, 1.16], smooth);
  } else if (camera === 'ken-burns-out') {
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.18, 1.02], smooth);
  } else if (camera === 'pan-left') {
    stageScale = 1.14;
    stageTx = interpolate(beatFrame, [0, beatDurationFrames], [110, -110], smooth);
  } else if (camera === 'pan-right') {
    stageScale = 1.14;
    stageTx = interpolate(beatFrame, [0, beatDurationFrames], [-110, 110], smooth);
  } else if (camera === 'close-up') {
    const targetZoom = cameraFocus?.zoom ?? 1.36;
    stageScale = interpolate(beatFrame, [0, Math.min(14, beatDurationFrames)], [1.06, targetZoom], {
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }) + interpolate(beatFrame, [14, beatDurationFrames], [0, 0.06], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  } else if (camera === 'pull-back') {
    const startZoom = cameraFocus?.zoom ?? 1.4;
    stageScale = interpolate(beatFrame, [0, Math.min(36, beatDurationFrames)], [startZoom, 1.02], {
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
  } else if (camera === 'push-in') {
    // Fast dramatic push toward focus
    stageScale = interpolate(beatFrame, [0, Math.min(20, beatDurationFrames)], [1.0, cameraFocus?.zoom ?? 1.45], {
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.quad),
    });
  } else if (camera === 'low-angle') {
    // Looking up at someone mighty: tilt the frame down & zoom slowly
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.22, 1.3], smooth);
    stageTy = interpolate(beatFrame, [0, beatDurationFrames], [90, 60], smooth);
    focusY = cameraFocus?.y ?? 980;
  } else if (camera === 'shake') {
    stageScale = 1.05;
  } else {
    stageScale = interpolate(beatFrame, [0, beatDurationFrames], [1.02, 1.06], smooth);
  }

  // Long wide shots (> 6s): cut in to a medium shot on the main actor half-way, so the frame keeps changing
  const isWide = ['ken-burns-in', 'ken-burns-out', 'pan-left', 'pan-right', 'static'].includes(camera);
  if (isWide && beatDurationFrames > 180 && !active.overlay && !active.splitScreen && active.actors.length > 0) {
    const cutAt = Math.floor(beatDurationFrames * 0.52);
    if (beatFrame >= cutAt) {
      const main =
        active.actors.find((a) => a.action === 'talk' || a.action === 'attack') ??
        active.actors.find((a) => a.slug === 'ton-ngo-khong') ??
        active.actors[0];
      const t = interpolate(beatFrame, [cutAt, cutAt + 4], [0, 1], { extrapolateRight: 'clamp' });
      focusX = main.toX ?? main.x;
      focusY = main.y - 230;
      stageTx = 0;
      stageScale = interpolate(t, [0, 1], [stageScale, 1.34]) + interpolate(beatFrame, [cutAt, beatDurationFrames], [0, 0.05], { extrapolateRight: 'clamp' });
    }
  }

  // Impact punches: quick zoom kick + shake on every strike / clash / shakeAt
  const impacts = impactFrames(active, beatDurationFrames);
  let flashOpacity = 0;
  for (const at of impacts) {
    const sf = beatFrame - at;
    if (sf >= 0 && sf <= 22) {
      const decay = interpolate(sf, [0, 22], [1, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
      stageScale += 0.07 * decay * (sf < 3 ? sf / 3 : 1);
      stageTx += Math.sin(sf * 2.1) * 16 * decay;
      stageTy += Math.cos(sf * 2.5) * 10 * decay;
      if (sf < 3) flashOpacity = Math.max(flashOpacity, 0.28 * (1 - sf / 3));
    }
  }

  // Scene fade-in / fade-out + sub-beat transitions
  const inOpacity =
    fadeIn && transitionIn === 'fade'
      ? interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;
  const outOpacity = fadeOut
    ? interpolate(frame, [Math.max(0, dur - 5), dur], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const sceneOpacity = Math.min(inOpacity, outOpacity);
  // Cloud sweep on background change inside a segment, or as the segment's entrance
  // Quick montage beats (< 2.2s) hard-cut instead, so the clouds never smother the picture
  const cloudFrame =
    active.bgChangedFromPrevBeat && beatDurationFrames >= 66
      ? beatFrame
      : !active.bgChangedFromPrevBeat && active.beatIndex === 0 && fadeIn && transitionIn !== 'fade'
      ? frame
      : -1;
  const cloudDir = active.bgChangedFromPrevBeat ? (active.beatIndex % 2 === 0 ? 1 : -1) : transitionIn === 'cloud-left' ? -1 : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120C08', opacity: sceneOpacity }}>
      {/* Voiceover Audio */}
      <Audio src={staticFile(segment.audioFile)} />

      {/* Sound effects synced to props, strikes, impacts and transitions */}
      {sfxEvents.map((ev, i) => (
        <Sequence key={`sfx-${i}`} from={ev.frame} durationInFrames={Math.max(1, Math.min(ev.lengthFrames, dur - ev.frame))} layout="none">
          <Audio src={staticFile(`am-thanh/sfx/${ev.sound}.wav`)} volume={ev.volume} />
        </Sequence>
      ))}

      {/* Strict Separation: Dedicated Full-Screen Text Explainer Scene vs Pure Visual Character Scene */}
      {active.overlay ? (
        <SceneOverlay overlay={active.overlay} beatFrame={beatFrame} overlayFrame={active.overlayFrame} />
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
              props={active.props?.filter((p) => p.type !== 'pop-label')}
              beatFrame={beatFrame}
              beatDurationFrames={beatDurationFrames}
            />
          </div>
          {/* On-screen captions stay fixed to the screen, never cropped by the camera */}
          <StagePropsLayer
            props={active.props?.filter((p) => p.type === 'pop-label')}
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
        </AbsoluteFill>
      )}
      {flashOpacity > 0 && (
        <AbsoluteFill style={{ backgroundColor: '#FFF8E8', opacity: flashOpacity, pointerEvents: 'none' }} />
      )}
      {cloudFrame >= 0 && cloudFrame < 13 && <CloudSweep frame={cloudFrame} dir={cloudDir} />}
    </AbsoluteFill>
  );
};

/** Storybook cloud sweep: clouds cover the frame then roll away sideways (0..15 frames) */
const CloudSweep: React.FC<{ frame: number; dir: number }> = ({ frame, dir }) => {
  const p = interpolate(frame, [0, 12], [0.08, 1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  const tx = p * 2300 * dir;
  const puffs = [
    [0, 80, 260], [300, 0, 300], [640, 90, 280], [980, -20, 320], [1320, 70, 290], [1660, 10, 300], [1960, 90, 260],
    [150, 420, 300], [500, 360, 320], [860, 440, 300], [1200, 380, 330], [1540, 450, 300], [1880, 390, 300],
    [0, 760, 300], [340, 820, 320], [700, 740, 300], [1060, 830, 320], [1400, 760, 310], [1760, 830, 300], [2000, 760, 280],
  ];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 60 }}>
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <g transform={`translate(${tx}, 0)`}>
          <rect x={dir > 0 ? -400 : -200} y="-50" width="2520" height="1180" fill="#FBF3DF" opacity={interpolate(p, [0, 0.25], [1, 0], { extrapolateRight: 'clamp' })} />
          {puffs.map(([x, y, r], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={r} fill="#FBF3DF" stroke="#4D3B2E" strokeWidth="7" />
              <circle cx={x - r * 0.25} cy={y - r * 0.2} r={r * 0.55} fill="#FFFDF6" />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
