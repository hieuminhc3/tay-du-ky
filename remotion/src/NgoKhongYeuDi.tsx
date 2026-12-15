import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { MusicBed } from './components/MusicBed';
import manifestRaw from './data/audio-manifest.json';
import { getSceneDirection } from './data/storyboard';
import { SceneStage } from './components/SceneStage';
import type { AudioManifest } from './types';

export const MANIFEST = manifestRaw as AudioManifest;

export interface NgoKhongYeuDiProps {
  /** Optional 1-based start/end segment index for rendering a single chapter or preview */
  startSegment?: number;
  endSegment?: number;
}

export const NgoKhongYeuDi: React.FC<NgoKhongYeuDiProps> = ({
  startSegment = 1,
  endSegment = MANIFEST.totalSegments,
}) => {
  const sliced = MANIFEST.segments.filter(
    (s) => s.index >= startSegment && s.index <= endSegment
  );
  const baseOffset = sliced.length > 0 ? sliced[0].from : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120C08' }}>
      {sliced.map((segment, i) => {
        const direction = getSceneDirection(segment.index);
        const prevDir = i > 0 ? getSceneDirection(sliced[i - 1].index) : null;
        const nextDir = i + 1 < sliced.length ? getSceneDirection(sliced[i + 1].index) : null;

        const firstBg = direction.beats?.[0]?.background ?? direction.background;
        const lastBg =
          direction.beats && direction.beats.length > 0
            ? direction.beats[direction.beats.length - 1].background ?? direction.background
            : direction.background;
        const prevLastBg = prevDir
          ? prevDir.beats && prevDir.beats.length > 0
            ? prevDir.beats[prevDir.beats.length - 1].background ?? prevDir.background
            : prevDir.background
          : null;
        const nextFirstBg = nextDir
          ? nextDir.beats?.[0]?.background ?? nextDir.background
          : null;

        const firstOverlay = Boolean(direction.beats?.[0]?.overlay ?? direction.overlay);
        const lastOverlay = Boolean(
          direction.beats && direction.beats.length > 0
            ? direction.beats[direction.beats.length - 1].overlay !== undefined
              ? direction.beats[direction.beats.length - 1].overlay
              : direction.overlay
            : direction.overlay
        );
        const prevLastOverlay = prevDir
          ? Boolean(
              prevDir.beats && prevDir.beats.length > 0
                ? prevDir.beats[prevDir.beats.length - 1].overlay !== undefined
                  ? prevDir.beats[prevDir.beats.length - 1].overlay
                  : prevDir.overlay
                : prevDir.overlay
            )
          : false;
        const nextFirstOverlay = nextDir
          ? Boolean(nextDir.beats?.[0]?.overlay ?? nextDir.overlay)
          : false;

        const shouldFadeIn =
          !prevDir ||
          prevLastBg !== firstBg ||
          prevLastOverlay !== firstOverlay ||
          Boolean(prevDir.splitScreen) !== Boolean(direction.splitScreen);
        const shouldFadeOutRaw =
          Boolean(nextDir) &&
          (nextFirstBg !== lastBg ||
            nextFirstOverlay !== lastOverlay ||
            Boolean(nextDir?.splitScreen) !== Boolean(direction.splitScreen));

        // Story scene -> story scene with a new background: cloud sweep instead of a dip to black.
        // Text explainers (overlay) and split screens keep the soft fade.
        const isStory = (d: typeof direction | null, first: boolean) =>
          Boolean(d) &&
          !(first ? d!.beats?.[0]?.overlay ?? d!.overlay : d!.overlay) &&
          !(first ? d!.beats?.[0]?.splitScreen ?? d!.splitScreen : d!.splitScreen);
        const useCloud = Boolean(prevDir) && shouldFadeIn && isStory(direction, true) && isStory(prevDir, false);
        const transitionIn = useCloud ? (segment.index % 2 === 0 ? 'cloud-right' : 'cloud-left') : 'fade';
        const nextUsesCloud =
          Boolean(nextDir) && shouldFadeOutRaw && isStory(nextDir, true) && isStory(direction, false);
        const shouldFadeOut = shouldFadeOutRaw && !nextUsesCloud;

        return (
          <Sequence
            key={segment.index}
            from={segment.from - baseOffset}
            durationInFrames={segment.durationInFrames}
            name={`#${segment.index} S${segment.sectionIndex}: ${segment.text.slice(0, 32)}`}
          >
            <SceneStage
              segment={segment}
              direction={direction}
              fadeIn={shouldFadeIn}
              fadeOut={shouldFadeOut}
              transitionIn={transitionIn as 'fade' | 'cloud-left' | 'cloud-right'}
            />
          </Sequence>
        );
      })}
      <MusicBed segments={sliced} baseOffset={baseOffset} />
    </AbsoluteFill>
  );
};
