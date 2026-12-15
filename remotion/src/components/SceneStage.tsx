import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import type { AudioSegment, MoodTint, SceneDirection } from '../types';
import { ChibiRig } from './ChibiRig';
import { ChannelWatermark, ChapterRibbon, CitationBadge, SubtitleBar } from './HudElements';
import { SceneOverlay } from './Overlays';

const MOOD_OVERLAY: Record<MoodTint, string> = {
  neutral: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 45%, rgba(12,8,5,0.45) 100%)',
  dramatic: 'radial-gradient(circle at 50% 45%, rgba(60,10,5,0.12) 30%, rgba(18,5,3,0.68) 100%)',
  warm: 'radial-gradient(circle at 50% 40%, rgba(255,195,90,0.12) 30%, rgba(24,14,5,0.52) 100%)',
  dark: 'radial-gradient(circle at 50% 45%, rgba(10,14,28,0.22) 25%, rgba(5,8,18,0.74) 100%)',
  golden: 'radial-gradient(circle at 50% 35%, rgba(255,215,110,0.22) 25%, rgba(30,18,4,0.55) 100%)',
};

export interface SceneStageProps {
  segment: AudioSegment;
  direction: SceneDirection;
  fadeIn?: boolean;
}

export const SceneStage: React.FC<SceneStageProps> = ({
  segment,
  direction,
  fadeIn = false,
}) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, segment.durationInFrames);
  const camera = direction.camera ?? 'ken-burns-in';
  const mood = direction.mood ?? 'neutral';

  // Camera transform on background
  let bgScale = 1.06;
  let bgTx = 0;
  let bgTy = 0;

  if (camera === 'ken-burns-in') {
    bgScale = interpolate(frame, [0, dur], [1.02, 1.11], { extrapolateRight: 'clamp' });
  } else if (camera === 'ken-burns-out') {
    bgScale = interpolate(frame, [0, dur], [1.12, 1.02], { extrapolateRight: 'clamp' });
  } else if (camera === 'pan-left') {
    bgScale = 1.1;
    bgTx = interpolate(frame, [0, dur], [48, -48], { extrapolateRight: 'clamp' });
  } else if (camera === 'pan-right') {
    bgScale = 1.1;
    bgTx = interpolate(frame, [0, dur], [-48, 48], { extrapolateRight: 'clamp' });
  } else if (camera === 'shake') {
    bgScale = 1.08;
    const decay = interpolate(frame, [0, 36], [1, 0.2], { extrapolateRight: 'clamp' });
    bgTx = Math.sin(frame * 1.9) * 14 * decay;
    bgTy = Math.cos(frame * 2.3) * 9 * decay;
  } else {
    bgScale = 1.03;
  }

  const sceneOpacity = fadeIn
    ? interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' })
    : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120C08', opacity: sceneOpacity }}>
      {/* Voiceover Audio */}
      <Audio src={staticFile(segment.audioFile)} />

      {/* Background layer */}
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <Img
          src={staticFile(`boi-canh/${direction.background}.png`)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${bgTx}px, ${bgTy}px) scale(${bgScale})`,
            transformOrigin: 'center center',
          }}
        />
      </AbsoluteFill>

      {/* Atmospheric vignette & mood */}
      <AbsoluteFill
        style={{
          background: MOOD_OVERLAY[mood],
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      {/* Character Actors */}
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {direction.actors.map((actor, idx) => (
          <ChibiRig key={`${actor.slug}-${idx}`} {...actor} />
        ))}
      </AbsoluteFill>

      {/* Motion-graphic Story Overlays */}
      {direction.overlay && <SceneOverlay overlay={direction.overlay} />}

      {/* Chapter Ribbon (shown for sections 2–9 or whenever section starts) */}
      {segment.sectionIndex >= 1 && (
        <ChapterRibbon
          sectionIndex={segment.sectionIndex}
          sectionTitle={segment.sectionTitle}
        />
      )}

      {/* Citation Badge [Hồi ...] */}
      {segment.citation && <CitationBadge citation={segment.citation} />}

      {/* Subtitles */}
      <SubtitleBar text={segment.text} audioFrames={segment.audioFrames} />

      {/* Channel Watermark */}
      <ChannelWatermark />
    </AbsoluteFill>
  );
};
