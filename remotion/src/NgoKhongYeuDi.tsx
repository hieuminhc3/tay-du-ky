import React, { useMemo } from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { ActiveSequences } from './components/ActiveSequences';
import { ChapterCard } from './components/ChapterCard';
import { MusicBed } from './components/MusicBed';
import { greeting, NarratorIntro } from './components/NarratorIntro';
import { SceneStage } from './components/SceneStage';
import manifestRaw from './data/audio-manifest.json';
import { buildVideoSchedule } from './data/chapters';
import { getSceneDirection } from './data/storyboard';
import type { AudioManifest, BackgroundSlug, SceneDirection } from './types';

export const MANIFEST = manifestRaw as AudioManifest;

/** Số khung hoà tan chéo khi đổi bối cảnh giữa hai đoạn */
const CROSSFADE = 8;

function edgeBackground(dir: SceneDirection, edge: 'first' | 'last'): BackgroundSlug {
  const beats = dir.beats;
  if (!beats || beats.length === 0) return dir.background;
  const beat = edge === 'first' ? beats[0] : beats[beats.length - 1];
  return beat.background ?? dir.background;
}

function hasEdgeOverlay(dir: SceneDirection, edge: 'first' | 'last'): boolean {
  const beats = dir.beats;
  if (!beats || beats.length === 0) return Boolean(dir.overlay);
  const beat = edge === 'first' ? beats[0] : beats[beats.length - 1];
  return Boolean(beat.overlay !== undefined ? beat.overlay : dir.overlay);
}

export interface NgoKhongYeuDiProps {
  /** Optional 1-based start/end segment index for rendering a single chapter or preview */
  startSegment?: number;
  endSegment?: number;
}

export const NgoKhongYeuDi: React.FC<NgoKhongYeuDiProps> = ({
  startSegment = 1,
  endSegment = MANIFEST.totalSegments,
}) => {
  const { cards, segments } = useMemo(() => {
    const sliced = MANIFEST.segments.filter(
      (s) => s.index >= startSegment && s.index <= endSegment
    );
    return buildVideoSchedule(sliced);
  }, [startSegment, endSegment]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1E140D' }}>
      <ActiveSequences>{segments.map((entry, i) => {
        const { segment, from, precededByChapterCard } = entry;
        if (segment.index === greeting.index) {
          return (
            <Sequence
              key={segment.index}
              from={from}
              durationInFrames={segment.durationInFrames}
              name="Giới thiệu người kể"
            >
              <NarratorIntro />
            </Sequence>
          );
        }

        const direction = getSceneDirection(segment.index);
        const prevEntry = i > 0 ? segments[i - 1] : null;
        const nextEntry = i + 1 < segments.length ? segments[i + 1] : null;
        const prevDir = prevEntry ? getSceneDirection(prevEntry.segment.index) : null;
        const nextDir = nextEntry ? getSceneDirection(nextEntry.segment.index) : null;

        const shouldFadeIn =
          precededByChapterCard ||
          !prevDir ||
          edgeBackground(prevDir, 'last') !== edgeBackground(direction, 'first') ||
          hasEdgeOverlay(prevDir, 'last') !== hasEdgeOverlay(direction, 'first') ||
          Boolean(prevDir.splitScreen) !== Boolean(direction.splitScreen);

        const shouldFadeOutRaw =
          Boolean(nextDir) &&
          (Boolean(nextEntry?.precededByChapterCard) ||
            edgeBackground(nextDir!, 'first') !== edgeBackground(direction, 'last') ||
            hasEdgeOverlay(nextDir!, 'first') !== hasEdgeOverlay(direction, 'last') ||
            Boolean(nextDir?.splitScreen) !== Boolean(direction.splitScreen));

        // Hoà tan chéo 8 khung khi đổi cảnh hoặc bước vào thẻ chương
        const overlapOut =
          shouldFadeOutRaw && nextEntry?.segment.index !== greeting.index ? CROSSFADE : 0;

        return (
          <Sequence
            key={segment.index}
            from={from}
            durationInFrames={segment.durationInFrames + overlapOut}
            name={`#${segment.index} S${segment.sectionIndex}: ${segment.text.slice(0, 32)}`}
          >
            <SceneStage
              segment={segment}
              direction={direction}
              fadeIn={shouldFadeIn && prevEntry?.segment.index !== greeting.index}
              fadeOut={false}
              transitionIn="fade"
            />
          </Sequence>
        );
      })}</ActiveSequences>

      {/* Thẻ chuyển chương đồng bộ phong cách tranh truyện bối cảnh (chèn tách bạch giữa các phần) */}
      <ActiveSequences>{cards.map((card) => (
        <Sequence
          key={`chapter-${card.sectionIndex}`}
          from={card.from}
          durationInFrames={card.durationInFrames}
          name={`Thẻ chương · Phần ${card.sectionIndex}: ${card.config.title}`}
        >
          <ChapterCard index={card.sectionIndex} config={card.config} />
        </Sequence>
      ))}</ActiveSequences>

      <MusicBed scheduled={segments} cards={cards} />
    </AbsoluteFill>
  );
};
