import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

const FONT_STACK = "'Be Vietnam Pro', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

/**
 * Splits a Vietnamese narration paragraph into readable subtitle chunks (~70–95 chars max)
 * so each chunk stays 1–2 crisp lines and syncs proportionally across audioFrames.
 */
function chunkText(text: string, maxChars = 92): string[] {
  const clean = text.trim();
  if (clean.length <= maxChars) return [clean];

  // Split by sentence boundaries first
  const sentences = clean
    .split(/(?<=[.?!:;])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const sent of sentences) {
    if (sent.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      // Split long sentence on commas or spaces
      const words = sent.split(/\s+/);
      let buf = '';
      for (const w of words) {
        if (buf && (buf + ' ' + w).length > maxChars) {
          chunks.push(buf);
          buf = w;
        } else {
          buf = buf ? `${buf} ${w}` : w;
        }
      }
      if (buf) chunks.push(buf);
    } else if (current && (current + ' ' + sent).length > maxChars) {
      chunks.push(current);
      current = sent;
    } else {
      current = current ? `${current} ${sent}` : sent;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export const SubtitleBar: React.FC<{
  text: string;
  audioFrames: number;
}> = ({ text, audioFrames }) => {
  const frame = useCurrentFrame();
  const chunks = useMemo(() => chunkText(text, 96), [text]);

  // Weight each chunk duration by its character count
  const activeChunk = useMemo(() => {
    const totalChars = chunks.reduce((sum, c) => sum + c.length, 0) || 1;
    let acc = 0;
    for (let i = 0; i < chunks.length; i++) {
      const share = (chunks[i].length / totalChars) * audioFrames;
      if (frame < acc + share || i === chunks.length - 1) {
        return chunks[i];
      }
      acc += share;
    }
    return chunks[chunks.length - 1];
  }, [chunks, audioFrames, frame]);

  const opacity = interpolate(
    frame,
    [0, 5, Math.max(6, audioFrames - 4), audioFrames + 6],
    [0, 1, 1, 0.85],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: 100,
        right: 100,
        bottom: 34,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 60,
        pointerEvents: 'none',
        opacity,
      }}
    >
      <div
        style={{
          background: 'rgba(18, 13, 10, 0.82)',
          border: '1.5px solid rgba(242, 198, 109, 0.45)',
          borderRadius: 16,
          padding: '14px 30px',
          maxWidth: 1520,
          textAlign: 'center',
          fontFamily: FONT_STACK,
          fontSize: 32,
          fontWeight: 600,
          lineHeight: 1.38,
          color: '#FFF9EC',
          textShadow: '0 2px 6px rgba(0,0,0,0.85)',
          boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
        }}
      >
        {activeChunk}
      </div>
    </div>
  );
};

export const CitationBadge: React.FC<{ citation: string }> = ({ citation }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 26,
        right: 32,
        zIndex: 55,
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [14, 0])}px)`,
        background: 'linear-gradient(135deg, rgba(35, 23, 15, 0.9), rgba(62, 39, 22, 0.9))',
        border: '1.5px solid #F2C66D',
        borderRadius: 12,
        padding: '7px 18px',
        fontFamily: FONT_STACK,
        fontSize: 20,
        fontWeight: 700,
        color: '#F6D386',
        letterSpacing: 0.4,
        boxShadow: '0 6px 18px rgba(0,0,0,0.4)',
      }}
    >
      📜 {citation}
    </div>
  );
};

export const ChapterRibbon: React.FC<{
  sectionIndex: number;
  sectionTitle: string;
}> = ({ sectionIndex, sectionTitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 130 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 30,
        left: 38,
        zIndex: 55,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        opacity: enter,
        transform: `translateX(${interpolate(enter, [0, 1], [-30, 0])}px)`,
        background: 'rgba(20, 14, 10, 0.84)',
        border: '1.5px solid rgba(242, 198, 109, 0.6)',
        borderRadius: 14,
        padding: '8px 20px 8px 12px',
        fontFamily: FONT_STACK,
        boxShadow: '0 8px 22px rgba(0,0,0,0.4)',
      }}
    >
      <div
        style={{
          background: '#F2C66D',
          color: '#1E140B',
          fontWeight: 900,
          fontSize: 18,
          padding: '4px 12px',
          borderRadius: 9,
        }}
      >
        PHẦN {sectionIndex}
      </div>
      <div style={{ color: '#FFF6E0', fontSize: 22, fontWeight: 700 }}>
        {sectionTitle}
      </div>
    </div>
  );
};

export const ChannelWatermark: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 34,
        right: 36,
        zIndex: 50,
        fontFamily: FONT_STACK,
        fontSize: 18,
        fontWeight: 800,
        letterSpacing: 1.5,
        color: 'rgba(255, 244, 218, 0.52)',
        textShadow: '0 2px 6px rgba(0,0,0,0.75)',
        pointerEvents: 'none',
      }}
    >
      CODER KỂ CHUYỆN
    </div>
  );
};
