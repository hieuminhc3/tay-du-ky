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
import { BODY_FONT } from '../fonts';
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
import { ChapterVisuals, PalaceDesk } from './ChapterVisuals';
import { ChibiRig } from './ChibiRig';
import { choreographBeat, collectSfx, impactEvents, type SfxEvent } from './Choreography';
import { StagePropsLayer } from './Effects';
import { BackgroundAtmosphere, ForegroundAtmosphere } from './EnvironmentEffects';
import { StageHaloProp } from './HaloEffects';
import { StudyLight, StudySources } from './NarratorIntro';
import { openingAudio, openingCamera, openingHits } from './Opening';
import { ContactSparks, OpeningFx } from './OpeningFx';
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
  desk?: boolean;
  side: 'left' | 'right';
  beatFrame: number;
  beatDurationFrames: number;
  segmentIndex: number;
  segmentFrame: number;
}> = ({ panel, desk, side, beatFrame, beatDurationFrames, segmentIndex, segmentFrame }) => {
  const bgScale = interpolate(beatFrame, [0, beatDurationFrames], [1.03, 1.09], {
    extrapolateRight: 'clamp',
  });
  const choreographed = React.useMemo(
    () => choreographBeat(panel.actors, panel.props),
    [panel.actors, panel.props]
  );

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
        {/* Split-panel ambient environment atmosphere */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'translateX(-480px)',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        >
          <BackgroundAtmosphere
            background={panel.background}
            mood={panel.mood ?? 'neutral'}
            frame={beatFrame}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: MOOD_OVERLAY[panel.mood ?? 'neutral'],
            zIndex: 7,
          }}
        />
        {/* Actors placed in 960x1080 panel space (x = 480 is panel center) */}
        {choreographed.actors.map((actor, idx) => (
          <ChibiRig
            key={`${actor.slug}-${idx}`}
            {...actor}
            instanceId={actor.instanceId ?? idx}
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
            segmentIndex={segmentIndex}
            segmentFrame={segmentFrame}
            background={panel.background}
            mood={panel.mood ?? 'neutral'}
          />
        ))}
        {desk && <PalaceDesk/>}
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
              fontFamily: BODY_FONT,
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

      {/* Props in 960x1080 panel space (no horizontal squash distortion!) */}
      {choreographed.props && choreographed.props.length > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          <StagePropsLayer
            props={choreographed.props}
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
    [rawActive.actors, rawActive.props, rawActive.cameraFocus]
  );
  const active = { ...rawActive, ...choreographed };
  const { beatFrame, beatDurationFrames, camera, cameraFocus, mood, background } = active;
  const opening = segment.sectionIndex===1 ? {segment:segment.index,beat:active.beatIndex,length:beatDurationFrames}:undefined;
  const sfxEvents: SfxEvent[] = React.useMemo(
    () => segment.sectionIndex===1 ? openingAudio(segment.index,direction,dur) : collectSfx(direction, dur, transitionIn !== 'fade' && fadeIn),
    [direction, dur, transitionIn, fadeIn, segment.index, segment.sectionIndex]
  );

  // Unified Camera Rig transform (wraps BOTH background and actors -> ZERO foot sliding!)
  let stageScale = 1.02;
  let stageTx = 0;
  let stageTy = 0;
  let focusX = cameraFocus?.x ?? 960;
  let focusY = cameraFocus?.y ?? 620;

  // Camera theo video tham khảo: đứng yên phần lớn thời gian, cứ ~5s (150 khung) lại có
  // một cú dịch ngắn 27 khung với vận tốc hình chuông (ease-in-out), thay vì trôi đều cả beat.
  const stepped = (from: number, to: number) => steppedMove(beatFrame, beatDurationFrames, from, to);
  const pushCurve = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) } as const;

  if (camera === 'ken-burns-in') {
    stageScale = stepped(1.02, 1.14);
  } else if (camera === 'ken-burns-out') {
    stageScale = stepped(1.16, 1.02);
  } else if (camera === 'pan-left') {
    stageScale = 1.14;
    stageTx = stepped(110, -110);
  } else if (camera === 'pan-right') {
    stageScale = 1.14;
    stageTx = stepped(-110, 110);
  } else if (camera === 'close-up') {
    // Đẩy vào nhân vật trong 24 khung, chậm-nhanh-chậm, rồi giữ yên
    const targetZoom = cameraFocus?.zoom ?? 1.24;
    stageScale = interpolate(beatFrame, [0, Math.min(24, beatDurationFrames)], [1.04, targetZoom], pushCurve);
  } else if (camera === 'pull-back') {
    // Kéo ra lộ toàn cảnh trong 36 khung (video tham khảo: -16% trong 1,2s)
    const startZoom = cameraFocus?.zoom ?? 1.3;
    stageScale = interpolate(beatFrame, [0, Math.min(36, beatDurationFrames)], [startZoom, 1.02], pushCurve);
  } else if (camera === 'push-in') {
    // Cú đẩy mạnh dành cho cao trào: vẫn lớn nhưng có gia tốc mềm ở hai đầu
    stageScale = interpolate(beatFrame, [0, Math.min(24, beatDurationFrames)], [1.0, cameraFocus?.zoom ?? 1.4], pushCurve);
  } else if (camera === 'low-angle') {
    // Looking up at someone mighty: tilt the frame down, then one slow step closer
    stageScale = stepped(1.22, 1.3);
    stageTy = stepped(90, 60);
    focusY = cameraFocus?.y ?? 980;
  } else if (camera === 'shake') {
    stageScale = 1.05;
  } else {
    stageScale = stepped(1.02, 1.06);
  }

  // Long wide shots (> 6s): push in to a medium shot on the main actor half-way (27-frame eased move)
  const isWide = ['ken-burns-in', 'ken-burns-out', 'pan-left', 'pan-right', 'static'].includes(camera);
  if (isWide && beatDurationFrames > 180 && !active.overlay && !active.splitScreen && active.actors.length > 0) {
    const cutAt = Math.floor(beatDurationFrames * 0.52);
    if (beatFrame >= cutAt) {
      const main =
        active.actors.find((a) => a.action === 'talk' || a.action === 'attack') ??
        active.actors.find((a) => a.slug === 'ton-ngo-khong') ??
        active.actors[0];
      const t = interpolate(beatFrame, [cutAt, cutAt + 27], [0, 1], pushCurve);
      focusX = interpolate(t, [0, 1], [focusX, main.toX ?? main.x]);
      focusY = interpolate(t, [0, 1], [focusY, main.y - 230]);
      stageTx = interpolate(t, [0, 1], [stageTx, 0]);
      stageScale = interpolate(t, [0, 1], [stageScale, 1.26]);
    }
  }

  // Chỉ dùng hai khung tương phản cho lần va chạm mạnh.
  const shot=opening && openingCamera(opening,beatFrame);
  if(shot){
    stageScale=shot.zoom;
    stageTx=shot.x;
    stageTy=shot.y;
    focusX=shot.origin?0:960;
    focusY=shot.origin?0:790;
  }
  const clash = active.props?.some(p=>p.type==='weapon-clash');
  const mounted = active.props?.some(p=>p.type==='can-dau-van');
  const reactionCut = segment.index===51 && active.beatIndex===2 && beatFrame>=52;
  const crying = active.actors.find(a=>a.action==='cry');
  if (!opening && !active.overlay && !active.splitScreen) {
    const walking = active.actors.find(a=>a.action==='walk' && a.toX!==undefined);
    const group = active.actors.length>=3;
    const crowded = group || clash || active.props?.some(p=>p.type==='heavenly-army');
    if (mounted || camera==='static') {
      stageScale=1.02;
      stageTx=stageTy=0;
    } else if (walking) {
      const travel=(walking.toX??walking.x)-walking.x;
      const shift=Math.max(-80,Math.min(80,travel*.3));
      stageScale=1.12;
      stageTx=interpolate(beatFrame,[0,beatDurationFrames],[shift,-shift],pushCurve);
      focusX=960;
    } else if (crowded) {
      stageScale=Math.min(stageScale,group?1.08:1.16);
      stageTx=Math.max(-36,Math.min(36,stageTx));
      stageTy=0;
      focusX=960;
      focusY=770;
    } else if (camera==='close-up' && active.actors.length>0) {
      const target=active.actors.reduce((a,b)=>Math.abs(a.x-focusX)<Math.abs(b.x-focusX)?a:b);
      focusY=target.y-230;
      stageTx=(960-focusX)*(stageScale-1)*.8;
      stageTy=(540-focusY)*(stageScale-1)*.45;
    }
    if (reactionCut) {
      // Once the ring has taken the prop, cut to the expression of the empty-handed god.
      focusX=focusY=0;
      stageScale=2.2;
      stageTx=-365;
      stageTy=-956;
    }
    if (crying) {
      // Smooth emotional push-in without violently cropping out co-actors like Buddha in #82.b2
      const z = interpolate(beatFrame, [16, Math.min(72, beatDurationFrames)], [1.06, 1.38], pushCurve);
      focusX = active.actors.length > 1 ? crying.x + 140 : crying.x;
      focusY = crying.y - 230;
      stageScale = z;
      stageTx = (960 - focusX) * (z - 1) * 0.55;
      stageTy = (540 - focusY) * (z - 1) * 0.35;
    }
    if(segment.index===35 && active.beatIndex===3){
      focusY=350;
      stageScale=Math.min(stageScale,1.15);
      stageTy=0;
    }
    if(segment.index===14){
      const zoom=interpolate(beatFrame,[24,49,105,130],[1.07,1.66,1.66,1.08],pushCurve);
      stageScale=zoom;
      focusX=960;
      focusY=520;
    }
    // Keep every edge covered, even when the subject is off-center.
    stageTx=Math.max(-(1920-focusX)*(stageScale-1),Math.min(focusX*(stageScale-1),stageTx));
    stageTy=Math.max(-(1080-focusY)*(stageScale-1),Math.min(focusY*(stageScale-1),stageTy));
  }
  const impacts = React.useMemo(
    () => segment.sectionIndex === 1
      ? openingHits(segment.index, active.beatIndex)
      : impactEvents({ ...choreographed, camera, cameraFocus }, beatDurationFrames),
    [segment.sectionIndex, segment.index, active.beatIndex, choreographed, camera, cameraFocus, beatDurationFrames]
  );
  let impactFrameStep = -1;
  let impactBoost = 0;
  const glints: { x: number; y: number; f: number }[] = [];
  for (const ev of impacts) {
    const sf = beatFrame - ev.frame;
    if (sf >= 0 && sf <= 14) {
      const decay = interpolate(sf, [0, 14], [1, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
      impactBoost = Math.max(impactBoost, decay);
      stageScale += 0.035 * decay * (sf < 2 ? sf / 2 : 1);
      stageTx += Math.sin(sf * 2.1) * 9 * decay;
      stageTy += Math.cos(sf * 2.5) * 6 * decay;
    }
    if (ev.strong && sf >= 0 && sf < 2) impactFrameStep = sf+1;
    const gf = sf - (ev.strong ? 2 : 0);
    if (!opening && !clash && gf >= 0 && gf < 12) glints.push({ x: ev.x, y: ev.y, f: gf });
  }
  const impactFilter =
    impactFrameStep === 1
      ? 'grayscale(1) contrast(14) brightness(1.1) invert(1)'
      : impactFrameStep === 2
      ? 'grayscale(1) contrast(14) brightness(1.15)'
      : undefined;

  // Scene fade-in / fade-out + sub-beat transitions
  const inOpacity =
    fadeIn && segment.index !== 1 && transitionIn === 'fade'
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
    !opening && mounted && active.bgChangedFromPrevBeat && beatDurationFrames >= 66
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
      {active.props?.some(p=>p.type==='source-book') ? (
        <StudySources frame={beatFrame} duration={beatDurationFrames}/>
      ) : active.overlay ? (
        <SceneOverlay overlay={active.overlay} beatFrame={beatFrame} overlayFrame={active.overlayFrame} />
      ) : active.splitScreen ? (
        <AbsoluteFill style={{ display: 'flex', flexDirection: 'row' }}>
          <SplitHalfPanel
            desk={segment.index===80}
            panel={active.splitScreen.left}
            side="left"
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
            segmentIndex={segment.index}
            segmentFrame={frame}
          />
          <SplitHalfPanel
            panel={active.splitScreen.right}
            side="right"
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
            segmentIndex={segment.index}
            segmentFrame={frame}
          />
        </AbsoluteFill>
      ) : (
        /* Unified Stage Camera Container (Pure visual storytelling — ZERO text!) */
        <AbsoluteFill style={{ overflow: 'hidden', filter: impactFilter }}>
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

            {/* Layer 1: Background atmospheric VFX (9 bespoke biomes, mood-reactive) */}
            <BackgroundAtmosphere
              background={background}
              mood={mood}
              frame={frame}
              impactBoost={impactBoost}
            />

            {/* Atmospheric vignette & mood */}
            <AbsoluteFill
              style={{
                background: MOOD_OVERLAY[mood],
                pointerEvents: 'none',
                zIndex: 7,
              }}
            />

            {/* Stage-level Dynamic Halos & Halo Burst behind characters (zIndex: 8) */}
            {active.props
              ?.filter(
                (p): p is Extract<StagePropSpec, { type: 'god-rays' | 'clash-aura' | 'treasure-halo' }> =>
                  p.type === 'god-rays' || p.type === 'clash-aura' || p.type === 'treasure-halo'
              )
              .map((hp, i) => (
                <StageHaloProp key={`halo-${hp.type}-${i}`} prop={hp} frame={beatFrame} />
              ))}
            {active.props?.some((p) => p.type === 'halo-burst') && (
              <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8 }}>
                <StagePropsLayer
                  props={active.props.filter((p) => p.type === 'halo-burst')}
                  beatFrame={beatFrame}
                  beatDurationFrames={beatDurationFrames}
                />
              </div>
            )}

            {opening ? <OpeningFx cue={opening} frame={beatFrame}/> : <ChapterVisuals props={active.props} actors={active.actors} frame={beatFrame} length={beatDurationFrames} hit={impacts[0]?.frame}/>}
            {/* Character Actors (locked to camera floor -> zero foot sliding!) */}
            <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 12 }}>
              {active.actors.map((actor, idx) => (
                <ChibiRig
                  key={`${active.beatIndex}-${actor.slug}-${idx}`}
                  {...actor}
                  instanceId={actor.instanceId ?? idx}
                  hideShadow={mounted && actor.slug==='ton-ngo-khong'}
                  opening={opening}
                  beatFrame={beatFrame}
                  beatDurationFrames={beatDurationFrames}
                  segmentIndex={segment.index}
                  segmentFrame={frame}
                  background={background}
                  mood={mood}
                  windImpulseAt={impacts[0]?.frame}
                />
              ))}
            </AbsoluteFill>

            {active.props?.some(p=>p.type==='tam-muoi-fire') && <AbsoluteFill style={{
              zIndex:16,background:'radial-gradient(ellipse at 50% 75%,#ff7d21,transparent 63%)',
              opacity:.18+.045*Math.sin(beatFrame*.45),mixBlendMode:'screen'}}/>}

            {/* Layer 2: 2.5D Foreground depth atmosphere with parallax (in front of characters, clear of faces) */}
            <ForegroundAtmosphere
              background={background}
              mood={mood}
              frame={frame}
              stageTx={stageTx}
              impactBoost={impactBoost}
            />
            {/* Standalone Narrative Props & Action VFX */}
            <StagePropsLayer
              props={reactionCut ? [] : active.props?.filter(p=>!['pop-label','speed-lines','god-rays','clash-aura','treasure-halo','halo-burst','weapon-clash','heavenly-army','can-dau-van','source-book','tam-muoi-fire'].includes(p.type))}
              beatFrame={beatFrame}
              beatDurationFrames={beatDurationFrames}
            />
            {!opening && clash && <ContactSparks hits={impacts} frame={beatFrame}/>}
            {glints.map((g, i) => (
              <StarGlint key={`glint-${i}`} x={g.x} y={g.y} frame={g.f} />
            ))}
          </div>
          {/* Screen-fixed captions & radial action speed-lines never cropped by the camera */}
          <StagePropsLayer
            props={active.props?.filter((p) => p.type === 'pop-label' || p.type === 'speed-lines')}
            beatFrame={beatFrame}
            beatDurationFrames={beatDurationFrames}
          />
        </AbsoluteFill>
      )}
      {beatFrame<11 && direction.beats?.[active.beatIndex-1]?.props?.some(p=>p.type==='source-book') && (
        <StudyLight opacity={(1-beatFrame/11)**2}/>
      )}
      {impactFrameStep === 2 && (
        <AbsoluteFill style={{ backgroundColor: '#FBF3DF', mixBlendMode: 'multiply', pointerEvents: 'none' }} />
      )}
      {cloudFrame >= 0 && cloudFrame < 13 && <CloudSweep frame={cloudFrame} dir={cloudDir} />}
    </AbsoluteFill>
  );
};

/** Storybook cloud sweep: swirled auspicious clouds cover the frame then roll away sideways */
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
          <rect x={dir > 0 ? -400 : -200} y="-50" width="2520" height="1180" fill="#F7E8C5" opacity={interpolate(p, [0, 0.25], [1, 0], { extrapolateRight: 'clamp' })} />
          {puffs.map(([x, y, r], i) => (
            <g key={i} strokeLinecap="round">
              <circle cx={x} cy={y} r={r} fill="#F7E8C5" stroke="#4D3B2E" strokeWidth="7" />
              <circle cx={x - r * 0.22} cy={y - r * 0.18} r={r * 0.58} fill="#FFF7E4" />
              <path
                d={`M${x - r * 0.28},${y + r * 0.12} C${x - r * 0.28},${y - r * 0.16} ${x + r * 0.08},${y - r * 0.2} ${x + r * 0.12},${y + r * 0.04} C${x + r * 0.14},${y + r * 0.18} ${x - r * 0.04},${y + r * 0.2} ${x - r * 0.08},${y + r * 0.1}`}
                fill="none"
                stroke="#6E4E36"
                strokeWidth="5"
                opacity="0.45"
              />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Camera "đứng rồi dịch": chia beat thành các khối ~150 khung; mỗi khối giữ yên rồi dịch
 * một bước trong 27 khung với Easing.inOut(cubic). Tổng hành trình from -> to giữ nguyên.
 */
function steppedMove(frame: number, dur: number, from: number, to: number): number {
  const steps = Math.max(1, Math.round(dur / 150));
  const block = dur / steps;
  const k = Math.min(steps - 1, Math.floor(frame / block));
  const local = frame - k * block;
  const moveLen = Math.min(27, block * 0.6);
  const moveStart = Math.max(0, block * 0.55 - moveLen / 2);
  const e = interpolate(local, [moveStart, moveStart + moveLen], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  return from + ((to - from) * (k + e)) / steps;
}

/** Ngôi sao lóe 4 cánh ở điểm chạm: bật lên trong 2 khung, giữ rồi mờ dần tới khung 12 */
const StarGlint: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => {
  const sc = interpolate(frame, [0, 2, 12], [0.3, 1.15, 0.7], { extrapolateRight: 'clamp' });
  const op = interpolate(frame, [0, 1, 6, 12], [0, 1, 0.9, 0], { extrapolateRight: 'clamp' });
  const rot = interpolate(frame, [0, 12], [0, 18]);
  const star = 'M0,-120 C8,-20 20,-8 120,0 C20,8 8,20 0,120 C-8,20 -20,8 -120,0 C-20,-8 -8,-20 0,-120 Z';
  return (
    <svg
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40, overflow: 'visible' }}
    >
      <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${sc})`} opacity={op}>
        <circle r="70" fill="#FFF2C4" opacity="0.35" />
        <path d={star} fill="#FFFDF4" stroke="#FFD46B" strokeWidth="4" />
        <path d={star} transform="rotate(45) scale(0.45)" fill="#FFFDF4" />
      </g>
    </svg>
  );
};
