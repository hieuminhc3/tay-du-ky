import React from 'react';
import { Composition, Folder } from 'remotion';
import { MANIFEST, NgoKhongYeuDi } from './NgoKhongYeuDi';

// Group segments by section for convenient chapter-by-chapter preview & rendering
const sections = Array.from(
  new Map(
    MANIFEST.segments.map((s) => [s.sectionIndex, s.sectionTitle])
  ).entries()
).map(([sectionIndex, sectionTitle]) => {
  const segs = MANIFEST.segments.filter((s) => s.sectionIndex === sectionIndex);
  const startSegment = segs[0].index;
  const endSegment = segs[segs.length - 1].index;
  const durationInFrames = segs.reduce((sum, s) => sum + s.durationInFrames, 0);
  return { sectionIndex, sectionTitle, startSegment, endSegment, durationInFrames };
});

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="NgoKhongYeuDi"
        component={NgoKhongYeuDi}
        durationInFrames={MANIFEST.totalFrames}
        fps={MANIFEST.fps}
        width={MANIFEST.width}
        height={MANIFEST.height}
        defaultProps={{
          startSegment: 1,
          endSegment: MANIFEST.totalSegments,
        }}
      />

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
