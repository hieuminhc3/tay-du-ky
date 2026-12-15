import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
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
        const shouldFadeIn = !prevDir || prevDir.background !== direction.background;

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
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
