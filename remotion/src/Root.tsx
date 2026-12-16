import React from 'react';
import { Composition, Folder } from 'remotion';
import { ChapterTemplate, mountainProps, scrollProps } from './components/ChapterTemplates';
import { greeting, NarratorIntro } from './components/NarratorIntro';
import { buildVideoSchedule } from './data/chapters';
import { MANIFEST, NgoKhongYeuDi } from './NgoKhongYeuDi';

const fullSchedule = buildVideoSchedule(MANIFEST.segments);

// Group segments by section for convenient chapter-by-chapter preview & rendering
const sections = Array.from(
  new Map(MANIFEST.segments.map((s) => [s.sectionIndex, s.sectionTitle])).entries()
).map(([sectionIndex, sectionTitle]) => {
  const segs = MANIFEST.segments.filter((s) => s.sectionIndex === sectionIndex);
  const startSegment = segs[0].index;
  const endSegment = segs[segs.length - 1].index;
  const { totalFrames } = buildVideoSchedule(segs);
  return { sectionIndex, sectionTitle, startSegment, endSegment, durationInFrames: totalFrames };
});

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="NgoKhongYeuDi"
        component={NgoKhongYeuDi}
        durationInFrames={fullSchedule.totalFrames}
        fps={MANIFEST.fps}
        width={MANIFEST.width}
        height={MANIFEST.height}
        defaultProps={{
          startSegment: 1,
          endSegment: MANIFEST.totalSegments,
        }}
      />

      <Composition
        id="Gioi-thieu-nguoi-ke"
        component={NarratorIntro}
        durationInFrames={greeting.durationInFrames}
        fps={MANIFEST.fps}
        width={MANIFEST.width}
        height={MANIFEST.height}
      />

      <Folder name="TheChuong">
        <Composition
          id="TheChuong-MinhHoa"
          component={ChapterTemplate}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={104}
          defaultProps={mountainProps}
        />
        <Composition
          id="TheChuong-BanDo"
          component={ChapterTemplate}
          width={1920}
          height={1080}
          fps={30}
          durationInFrames={104}
          defaultProps={scrollProps}
        />
      </Folder>

      <Folder name="Chapters">
        {sections.map((sec) => (
          <Composition
            key={sec.sectionIndex}
            id={`Phan-${sec.sectionIndex}`}
            component={NgoKhongYeuDi}
            durationInFrames={sec.durationInFrames}
            fps={MANIFEST.fps}
            width={MANIFEST.width}
            height={MANIFEST.height}
            defaultProps={{
              startSegment: sec.startSegment,
              endSegment: sec.endSegment,
            }}
          />
        ))}
      </Folder>
    </>
  );
};
