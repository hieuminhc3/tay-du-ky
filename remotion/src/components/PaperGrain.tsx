import React from 'react';

// Keep the static filter subtree separate from the moving mountains and clouds.
export const PaperGrain = React.memo(function PaperGrain({chapter = false}: {chapter?: boolean}) {
  const id = chapter ? 'chapter-paper-grain' : 'paper-grain';
  return (
    <svg
      width="1920" height="1080" viewBox="0 0 1920 1080"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      <defs>
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency={chapter ? 0.85 : 0.9} numOctaves="2" seed={chapter ? 11 : 7} />
          <feColorMatrix values={chapter
            ? '0 0 0 0 0.32  0 0 0 0 0.22  0 0 0 0 0.14  0 0 0 0.065 0'
            : '0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.15  0 0 0 0.07 0'} />
        </filter>
      </defs>
      <rect width="1920" height="1080" filter={`url(#${id})`} />
    </svg>
  );
});
