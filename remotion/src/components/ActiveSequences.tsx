import type {ReactElement} from 'react';
import {useCurrentFrame, useRemotionEnvironment} from 'remotion';

type TimedSequence = ReactElement<{from: number; durationInFrames: number}>;

// Only for direct, frame-based Sequences. Keep the full timeline editable in Studio.
export function ActiveSequences({children}: {children: TimedSequence[]}) {
  const frame = useCurrentFrame();
  const {isRendering} = useRemotionEnvironment();
  if (!isRendering) return children;

  // Multiple clips may be active during a crossfade, including the music tracks.
  return children.filter(({props: {from, durationInFrames}}) =>
    frame >= from && frame < from + durationInFrames
  );
}
