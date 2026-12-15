import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { OverlaySpec } from '../types';
import { BODY_FONT, HEADING_FONT, ensureFontsLoaded } from '../fonts';

ensureFontsLoaded();

const INK = '#3A2A1F';
const INK_MUTED = '#5E4A39';
const GOLD = '#B8842E';
const VERMILION = '#B23A2B';
const PAPER = 'rgba(255, 251, 242, 0.96)';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

/** Ink-wash mountains + drifting clouds behind the parchment, so text scenes feel like the illustrated world. */
const ParchmentBackdrop: React.FC<{ frame: number }> = ({ frame }) => {
  const drift = frame * 0.35;
  return (
    <svg
      width="1920"
      height="1080"
      viewBox="0 0 1920 1080"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <defs>
        <filter id="paper-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.15  0 0 0 0.07 0" />
        </filter>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A6450" stopOpacity="0.16" />
          <stop offset="1" stopColor="#7A6450" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" filter="url(#paper-grain)" />
      {/* far mountains */}
      <path
        d="M0,900 C120,820 210,760 300,800 C380,835 430,700 540,690 C640,680 700,800 800,820 C900,840 980,760 1080,770 C1180,780 1240,690 1360,700 C1480,710 1540,820 1660,810 C1780,800 1850,760 1920,780 L1920,1080 L0,1080 Z"
        fill="url(#mist)"
        transform={`translate(${-drift * 0.3}, 0)`}
      />
      {/* near mountains */}
      <path
        d="M0,1000 C160,930 260,900 380,950 C470,985 560,880 700,890 C820,900 900,990 1040,990 C1160,990 1250,900 1400,910 C1540,920 1620,1000 1760,980 C1840,968 1890,950 1920,955 L1920,1080 L0,1080 Z"
        fill="#6B5541"
        opacity="0.08"
        transform={`translate(${drift * 0.2}, 0)`}
      />
      {/* drifting auspicious clouds */}
      {[
        { x: 260, y: 190, s: 1, o: 0.1 },
        { x: 1560, y: 260, s: 0.8, o: 0.08 },
      ].map((c, i) => (
        <g
          key={i}
          transform={`translate(${c.x + (i === 0 ? drift : -drift)}, ${c.y}) scale(${c.s})`}
          opacity={c.o}
          fill="none"
          stroke="#4D3B2E"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M-120,0 C-120,-40 -70,-50 -50,-25 C-40,-70 30,-70 40,-25 C60,-50 120,-40 115,0 Z" />
          <path d="M-40,-8 C-30,-28 -8,-28 0,-12" />
        </g>
      ))}
    </svg>
  );
};

/** Full-screen storybook parchment for text explainer scenes. */
const StorybookParchmentScene: React.FC<{ children: React.ReactNode; frame: number }> = ({
  children,
  frame,
}) => {
  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 40%, #FBF5E8 0%, #F2E6CF 60%, #E2CFAC 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: BODY_FONT,
        color: INK,
        overflow: 'hidden',
      }}
    >
      <ParchmentBackdrop frame={frame} />
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <rect x="40" y="36" width="1840" height="1008" rx="18" fill="none" stroke="#4D3B2E" strokeWidth="2.5" opacity="0.3" />
        <rect x="54" y="50" width="1812" height="980" rx="12" fill="none" stroke={GOLD} strokeWidth="1.8" opacity="0.42" />
        {[
          [74, 70, 1, 1],
          [1846, 70, -1, 1],
          [74, 1010, 1, -1],
          [1846, 1010, -1, -1],
        ].map(([cx, cy, sx, sy], idx) => (
          <g key={idx} transform={`translate(${cx}, ${cy}) scale(${sx}, ${sy})`} opacity="0.45">
            <path
              d="M0,36 L0,0 L36,0 M12,24 L12,12 L24,12"
              fill="none"
              stroke="#4D3B2E"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </svg>
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: 1720,
          padding: '0 70px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Small red label with gold rules that grow out to both sides. */
const Kicker: React.FC<{ text: string; frame: number; pill?: boolean }> = ({ text, frame, pill }) => {
  const grow = interpolate(frame, [2, 20], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const opacity = interpolate(frame, [0, 8], [0, 1], clamp);
  const rule = (
    <div style={{ width: 90 * grow, height: 2.5, background: GOLD, borderRadius: 2, opacity: 0.8 }} />
  );
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, opacity, marginBottom: 18 }}>
      {rule}
      <div
        style={{
          fontFamily: BODY_FONT,
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: interpolate(grow, [0, 1], [10, 5]),
          color: VERMILION,
          ...(pill
            ? {
                padding: '8px 26px',
                borderRadius: 999,
                border: `2px solid ${GOLD}`,
                background: 'rgba(184, 132, 46, 0.10)',
              }
            : {}),
        }}
      >
        {text}
      </div>
      {rule}
    </div>
  );
};

type HeadingPart = { t: string; color?: string; brush?: boolean };

/** Hand-drawn brush stroke that paints itself under a keyword. */
const BrushUnderline: React.FC<{ progress: number; color: string }> = ({ progress, color }) => (
  <svg
    viewBox="0 0 100 20"
    preserveAspectRatio="none"
    style={{ position: 'absolute', left: '-2%', width: '104%', bottom: '-0.08em', height: '0.34em', zIndex: -1 }}
  >
    <path
      d="M2,13 C20,7 45,15 70,9 C82,6 92,8 98,7"
      fill="none"
      stroke={color}
      strokeOpacity="0.3"
      strokeWidth="9"
      strokeLinecap="round"
      pathLength={1}
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
      opacity={progress > 0.02 ? 1 : 0}
    />
  </svg>
);

/** Heading whose words rise in one after another (serif display font). */
const RevealHeading: React.FC<{
  parts: HeadingPart[];
  frame: number;
  size: number;
  start?: number;
  step?: number;
  lineHeight?: number;
  marginBottom?: number;
  breakAfter?: number;
}> = ({ parts, frame, size, start = 4, step = 2.5, lineHeight = 1.18, marginBottom = 0, breakAfter }) => {
  const { fps } = useVideoConfig();
  let wordIndex = 0;
  const totalWords = parts.reduce((n, p) => n + p.t.split(' ').filter(Boolean).length, 0);
  const brushStart = start + totalWords * step + 4;
  return (
    <div
      style={{
        fontFamily: HEADING_FONT,
        fontSize: size,
        fontWeight: 800,
        lineHeight,
        color: INK,
        textAlign: 'center',
        marginBottom,
        letterSpacing: -0.5,
      }}
    >
      {parts.map((part, pi) => {
        const words = part.t.split(' ').filter(Boolean);
        const node = (
          <span
            key={pi}
            style={{ color: part.color ?? INK, position: 'relative', display: 'inline-block', zIndex: 0 }}
          >
            {words.map((w, wi) => {
              const idx = wordIndex++;
              const s = spring({ frame: frame - start - idx * step, fps, config: { damping: 14, stiffness: 140 } });
              return (
                <span
                  key={wi}
                  style={{
                    display: 'inline-block',
                    opacity: s,
                    transform: `translateY(${interpolate(s, [0, 1], [0.45 * size, 0])}px)`,
                    filter: `blur(${interpolate(s, [0, 1], [6, 0])}px)`,
                    marginRight: wi < words.length - 1 ? '0.25em' : 0,
                  }}
                >
                  {w}
                </span>
              );
            })}
            {part.brush && (
              <BrushUnderline
                color={part.color ?? VERMILION}
                progress={interpolate(frame, [brushStart, brushStart + 14], [0, 1], {
                  ...clamp,
                  easing: Easing.inOut(Easing.cubic),
                })}
              />
            )}
          </span>
        );
        return (
          <React.Fragment key={pi}>
            {node}
            {breakAfter === pi ? <br /> : pi < parts.length - 1 ? ' ' : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Red seal stamp that slams onto a card. */
const SealStamp: React.FC<{ text: string; frame: number }> = ({ text, frame }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 11, stiffness: 220, mass: 0.7 } });
  return (
    <div
      style={{
        position: 'absolute',
        top: -26,
        right: -18,
        width: 118,
        height: 74,
        background: 'rgba(255, 249, 238, 0.92)',
        borderRadius: 14,
        border: `4px solid ${VERMILION}`,
        color: VERMILION,
        fontFamily: HEADING_FONT,
        fontWeight: 900,
        fontSize: 24,
        letterSpacing: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `rotate(-12deg) scale(${interpolate(s, [0, 1], [1.9, 1])})`,
        opacity: interpolate(frame, [0, 4], [0, 0.85], clamp),
        boxShadow: `inset 0 0 0 3px rgba(255,251,242,0.9), inset 0 0 0 6px ${VERMILION}`,
      }}
    >
      {text}
    </div>
  );
};

type CardItem = { n: string; title: string; desc: string };

/**
 * Three-column card row used by three-losses / three-reasons / novel-vs-film.
 * Cards enter staggered on the intro; afterwards the focused card lifts and glows
 * while the others stay readable but quieter.
 */
const CardRow: React.FC<{
  items: CardItem[];
  introFrame: number;
  focusFrame: number;
  isVisible: (idx: number) => boolean;
  isFocused: (idx: number) => boolean;
  accent: string;
  numberStyle: 'big' | 'chip';
  stamp?: string;
}> = ({ items, introFrame, focusFrame, isVisible, isFocused, accent, numberStyle, stamp }) => {
  const { fps } = useVideoConfig();
  const anyFocus = items.some((_, i) => isFocused(i));
  return (
    <div style={{ display: 'flex', gap: 34, width: '100%' }}>
      {items.map((it, idx) => {
        const enter = spring({ frame: introFrame - 10 - idx * 6, fps, config: { damping: 15, stiffness: 120 } });
        const visible = isVisible(idx);
        const focused = isFocused(idx);
        const focusIn = focused
          ? spring({ frame: focusFrame, fps, config: { damping: 13, stiffness: 150 } })
          : 0;
        const dim = anyFocus && !focused;
        const baseOpacity = !visible ? 0.4 : dim ? 0.55 : 1;
        return (
          <div
            key={it.n}
            style={{
              flex: 1,
              position: 'relative',
              padding: '40px 36px 38px',
              borderRadius: 24,
              background: visible ? PAPER : 'rgba(244, 234, 214, 0.5)',
              border: `3px solid ${focused ? accent : visible ? 'rgba(77, 59, 46, 0.28)' : 'rgba(77, 59, 46, 0.16)'}`,
              opacity: enter * baseOpacity,
              filter: dim || !visible ? 'saturate(0.55)' : 'none',
              transform: `translateY(${interpolate(enter, [0, 1], [40, 0]) - focusIn * 12}px) scale(${1 + focusIn * 0.035})`,
              boxShadow: focused
                ? `0 22px 50px rgba(77, 59, 46, 0.22), 0 0 0 6px rgba(184, 132, 46, ${0.16 * focusIn})`
                : visible
                ? '0 12px 30px rgba(77, 59, 46, 0.10)'
                : 'none',
            }}
          >
            {numberStyle === 'big' ? (
              <div
                style={{
                  fontFamily: HEADING_FONT,
                  fontSize: 64,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: visible ? VERMILION : 'rgba(77, 59, 46, 0.35)',
                  marginBottom: 14,
                }}
              >
                {it.n}
              </div>
            ) : (
              <div
                style={{
                  display: 'inline-block',
                  padding: '7px 20px',
                  borderRadius: 999,
                  background: visible ? VERMILION : 'rgba(77, 59, 46, 0.22)',
                  color: '#FFF9EE',
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: 1.5,
                  marginBottom: 20,
                }}
              >
                {it.n}
              </div>
            )}
            <div
              style={{
                fontFamily: HEADING_FONT,
                fontSize: 40,
                fontWeight: 800,
                color: INK,
                marginBottom: 16,
                lineHeight: 1.18,
              }}
            >
              {it.title}
            </div>
            <div style={{ fontSize: 29, lineHeight: 1.45, color: INK_MUTED, fontWeight: 500 }}>{it.desc}</div>
            {stamp && visible && (focused || !anyFocus) && (
              <SealStamp text={stamp} frame={focused ? focusFrame - 6 : introFrame - 20 - idx * 6} />
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Scene overlay                                                       */
/* ------------------------------------------------------------------ */

export const SceneOverlay: React.FC<{
  overlay: OverlaySpec;
  beatFrame?: number;
  /** Frames since this overlay type first appeared in a run of consecutive beats. */
  overlayFrame?: number;
}> = ({ overlay, beatFrame, overlayFrame }) => {
  const globalFrame = useCurrentFrame();
  const frame = beatFrame ?? globalFrame;
  // The intro (heading, cards entering) plays once per run of beats with the same overlay;
  // when only the highlight changes, just the highlight animates.
  const intro = overlayFrame ?? frame;
  const { fps } = useVideoConfig();
  const enter = spring({ frame: intro, fps, config: { damping: 16, stiffness: 120 } });

  // 1. TITLE CARD
  if (overlay.type === 'title-card') {
    return (
      <StorybookParchmentScene frame={intro}>
        <Kicker text="NGUYÊN TÁC TÂY DU KÝ 100 HỒI" frame={intro} pill />
        <RevealHeading
          frame={intro}
          size={112}
          start={8}
          step={3}
          lineHeight={1.14}
          breakAfter={0}
          parts={[
            { t: 'Tôn Ngộ Không yếu đi thật,' },
            { t: 'hay có lý do khác?', color: VERMILION, brush: true },
          ]}
        />
        {overlay.subtitle && (
          <div
            style={{
              marginTop: 40,
              fontSize: 36,
              color: INK_MUTED,
              fontWeight: 600,
              opacity: interpolate(intro, [36, 50], [0, 1], clamp),
              transform: `translateY(${interpolate(intro, [36, 50], [14, 0], clamp)}px)`,
            }}
          >
            {overlay.subtitle}
          </div>
        )}
      </StorybookParchmentScene>
    );
  }

  // 2. QUOTE / CALLOUT
  if (overlay.type === 'quote-banner') {
    const accentColor = overlay.accent === 'red' ? VERMILION : GOLD;
    return (
      <StorybookParchmentScene frame={intro}>
        <div style={{ textAlign: 'center', maxWidth: 1400 }}>
          <div
            style={{
              fontFamily: HEADING_FONT,
              fontSize: 160,
              lineHeight: 0.6,
              color: accentColor,
              opacity: enter * 0.6,
            }}
          >
            “
          </div>
          <RevealHeading frame={intro} size={68} parts={[{ t: overlay.text }]} />
          {overlay.subtext && (
            <div
              style={{
                marginTop: 28,
                fontSize: 34,
                color: INK_MUTED,
                fontWeight: 600,
                opacity: interpolate(intro, [24, 36], [0, 1], clamp),
              }}
            >
              {overlay.subtext}
            </div>
          )}
        </div>
      </StorybookParchmentScene>
    );
  }

  // 3. THREE LOSSES
  if (overlay.type === 'three-losses') {
    const cards: CardItem[] = [
      { n: 'LẦN 1', title: 'Nhị Lang Thần + Lão Quân', desc: '300 hiệp bất phân, dính vòng Kim Cương Trác (Hồi 6)' },
      { n: 'LẦN 2', title: 'Vương Linh Quan + 36 Lôi Tướng', desc: 'Bị chặn đứng ngoài điện Linh Tiêu (Hồi 7)' },
      { n: 'LẦN 3', title: 'Phật Tổ Như Lai', desc: 'Thua cược bàn tay Phật, bị đè 500 năm (Hồi 7)' },
    ];
    const count = overlay.highlightCount ?? 3;
    return (
      <StorybookParchmentScene frame={intro}>
        <Kicker text="ĐẠI NÁO THIÊN CUNG" frame={intro} />
        <RevealHeading
          frame={intro}
          size={76}
          marginBottom={56}
          parts={[{ t: 'Ngộ Không đã' }, { t: 'thua mấy lần?', color: VERMILION, brush: true }]}
        />
        <CardRow
          items={cards}
          introFrame={intro}
          focusFrame={frame}
          isVisible={(i) => i < count}
          isFocused={(i) => overlay.highlightCount !== undefined && i === count - 1}
          accent={VERMILION}
          numberStyle="chip"
          stamp="THUA"
        />
      </StorybookParchmentScene>
    );
  }

  // 4. KIM CƯƠNG TRÁC CALLBACK
  if (overlay.type === 'kim-cuong-trac-callback') {
    return (
      <StorybookParchmentScene frame={intro}>
        <RevealHeading
          frame={intro}
          size={64}
          marginBottom={44}
          parts={[{ t: 'Cùng một món đồ —' }, { t: 'Kim Cương Trác', color: VERMILION, brush: true }]}
        />
        <div style={{ display: 'flex', gap: 40, alignItems: 'stretch', width: '100%' }}>
          {[
            {
              badge: 'HỒI 6 · 500 NĂM TRƯỚC',
              bg: 'boi-canh/nui-hoa-qua.png',
              caption: 'Lão Quân ném vòng trúng đầu Ngộ Không → bị bắt.',
            },
            {
              badge: 'HỒI 50–52 · ĐỘNG KIM ĐÂU',
              bg: 'boi-canh/dong-kim-dau.png',
              caption: 'Trâu xanh dùng chính chiếc vòng đó hút sạch Kim Cô Bổng.',
            },
          ].map((item, idx) => {
            const s = spring({ frame: intro - 12 - idx * 8, fps, config: { damping: 15, stiffness: 120 } });
            return (
              <div
                key={item.badge}
                style={{
                  flex: 1,
                  borderRadius: 24,
                  overflow: 'hidden',
                  border: '3px solid #4D3B2E',
                  background: '#FFFBF2',
                  boxShadow: '0 18px 42px rgba(77, 59, 46, 0.16)',
                  opacity: s,
                  transform: `translateX(${interpolate(s, [0, 1], [idx === 0 ? -50 : 50, 0])}px)`,
                }}
              >
                <div style={{ position: 'relative', height: 380, overflow: 'hidden' }}>
                  <Img src={staticFile(item.bg)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div
                    style={{
                      position: 'absolute',
                      top: 18,
                      left: 18,
                      background: 'rgba(58, 42, 31, 0.92)',
                      color: '#F7DF9D',
                      padding: '9px 18px',
                      borderRadius: 10,
                      fontWeight: 800,
                      fontSize: 22,
                      letterSpacing: 1,
                    }}
                  >
                    {item.badge}
                  </div>
                </div>
                <div style={{ padding: '26px 32px', fontSize: 32, lineHeight: 1.38, color: INK, fontWeight: 700 }}>
                  {item.caption}
                </div>
              </div>
            );
          })}
        </div>
      </StorybookParchmentScene>
    );
  }

  // 5. BACKING TABLE
  if (overlay.type === 'backing-table') {
    const rows = [
      ['Hoàng Mi Đại Vương', 'Phật Di Lặc', 'Túi Nhân Chủng & Chũm chọe'],
      ['Kim Mao Hống', 'Quan Âm Bồ Tát', 'Lục lạc Tử Kim'],
      ['Sư tử chín đầu', 'Thái Ất Cứu Khổ Thiên Tôn', 'Thú cưỡi'],
      ['Thỏ Ngọc (Thiên Trúc)', 'Hằng Nga', 'Thỏ ngọc cung Trăng'],
      ['Chuột Địa Dũng phu nhân', 'Lý Thiên Vương', 'Con gái nuôi'],
    ];
    const ROW_H = 74;
    const HEADER_H = 57;
    const active = overlay.activeRow;
    const cell = (extra: React.CSSProperties): React.CSSProperties => ({
      height: ROW_H,
      display: 'flex',
      alignItems: 'center',
      padding: '0 18px',
      borderBottom: '1.5px solid rgba(77,59,46,0.12)',
      ...extra,
    });
    return (
      <StorybookParchmentScene frame={intro}>
        <Kicker text="TỔNG HỢP NGUYÊN TÁC" frame={intro} />
        <RevealHeading
          frame={intro}
          size={70}
          marginBottom={40}
          parts={[{ t: 'Hồ sơ yêu quái' }, { t: '“có chống lưng”', color: VERMILION, brush: true }]}
        />
        <div
          style={{
            position: 'relative',
            width: '100%',
            background: PAPER,
            border: '3px solid rgba(77, 59, 46, 0.32)',
            borderRadius: 26,
            padding: '24px 40px 18px',
            boxShadow: '0 18px 44px rgba(77, 59, 46, 0.14)',
            fontSize: 31,
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px)`,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.22fr 1.12fr 1.2fr',
              columnGap: 24,
              position: 'relative',
            }}
          >
            {['Yêu quái', 'Chủ nhân / Chống lưng', 'Bảo bối / Quan hệ'].map((h) => (
              <div
                key={h}
                style={{
                  height: HEADER_H,
                  boxSizing: 'border-box',
                  fontWeight: 800,
                  fontSize: 25,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                  color: VERMILION,
                  paddingTop: 8,
                  paddingLeft: 18,
                  borderBottom: '3px solid rgba(77, 59, 46, 0.3)',
                }}
              >
                {h}
              </div>
            ))}
            {active !== undefined && (
              <div
                style={{
                  position: 'absolute',
                  left: -14,
                  right: -14,
                  top: 0,
                  height: ROW_H,
                  borderRadius: 14,
                  background: 'rgba(184, 132, 46, 0.18)',
                  border: '2.5px solid rgba(184, 132, 46, 0.55)',
                  transform: `translateY(${HEADER_H + (active - 1) * ROW_H}px) scaleX(${interpolate(frame, [0, 10], [0.96, 1], clamp)})`,
                  opacity: interpolate(frame, [0, 8], [0, 1], clamp),
                }}
              />
            )}
            {rows.map((r, i) => {
              const shown = active === undefined || i + 1 <= active;
              const s = spring({ frame: intro - 12 - i * 4, fps, config: { damping: 16, stiffness: 140 } });
              const rowOpacity = shown ? s : 0.3 * s;
              const slide = { opacity: rowOpacity, transform: `translateX(${interpolate(s, [0, 1], [-24, 0])}px)` };
              return (
                <React.Fragment key={r[0]}>
                  <div style={cell({ ...slide, fontWeight: 800, color: INK, fontFamily: HEADING_FONT, fontSize: 31, whiteSpace: 'nowrap' })}>
                    {r[0]}
                  </div>
                  <div style={cell({ ...slide, fontWeight: 700, color: '#8F5A18' })}>{r[1]}</div>
                  <div style={cell({ ...slide, fontWeight: 500, color: INK_MUTED })}>{r[2]}</div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  // 6. THREE REASONS
  if (overlay.type === 'three-reasons') {
    const items: CardItem[] = [
      {
        n: '01',
        title: 'Huyền thoại bị thổi phồng',
        desc: 'Lúc đại náo thiên cung, Ngộ Không cũng đã thua 3 lần trước các cao thủ thật.',
      },
      {
        n: '02',
        title: 'Đối thủ đã khác',
        desc: 'Đều là người nhà thần tiên, mang theo bảo bối hạng nặng từ thiên đình & Phật môn.',
      },
      {
        n: '03',
        title: 'Công việc đã khác',
        desc: 'Từ đánh nhau tự do → làm vệ sĩ giữ Đường Tăng và bị trói bởi vòng Kim Cô.',
      },
    ];
    return (
      <StorybookParchmentScene frame={intro}>
        <Kicker text="GIẢI ĐÁP CÂU HỎI" frame={intro} />
        <RevealHeading
          frame={intro}
          size={70}
          marginBottom={56}
          parts={[{ t: 'Ngộ Không không yếu đi —' }, { t: '3 thứ đã thay đổi', color: VERMILION, brush: true }]}
        />
        <CardRow
          items={items}
          introFrame={intro}
          focusFrame={frame}
          isVisible={() => true}
          isFocused={(i) => overlay.activeIndex === i + 1}
          accent={GOLD}
          numberStyle="big"
        />
      </StorybookParchmentScene>
    );
  }

  // 7. NOVEL VS FILM
  if (overlay.type === 'novel-vs-film') {
    const items: CardItem[] = [
      {
        n: 'ĐIỂM 1',
        title: 'Ngọc Hoàng chui gầm bàn?',
        desc: 'Chỉ có trên phim 1986. Trong nguyên tác, Ngọc Hoàng bình tĩnh sai người sang mời Phật.',
      },
      {
        n: 'ĐIỂM 2',
        title: 'Độ “dữ” của Ngộ Không',
        desc: 'Nguyên tác đánh chết sáu tên cướp & cả toán cướp (Hồi 14, 56), phim đã lược bớt.',
      },
      {
        n: 'ĐIỂM 3',
        title: '25 tập vs 100 hồi',
        desc: 'Phim cắt bớt nhiều trận cầu cứu nên khán giả dễ nhớ đoạn oai hùng hơn.',
      },
    ];
    return (
      <StorybookParchmentScene frame={intro}>
        <Kicker text="SO SÁNH" frame={intro} />
        <RevealHeading
          frame={intro}
          size={72}
          marginBottom={56}
          parts={[{ t: 'Nguyên tác 100 hồi' }, { t: 'vs', color: GOLD }, { t: 'Phim 1986' }]}
        />
        <CardRow
          items={items}
          introFrame={intro}
          focusFrame={frame}
          isVisible={() => true}
          isFocused={(i) => overlay.activeIndex === i + 1}
          accent={GOLD}
          numberStyle="chip"
        />
      </StorybookParchmentScene>
    );
  }

  // 8. OUTRO / QUESTION / TEASER
  if (overlay.type === 'outro-card') {
    const content: { tag: string; title: HeadingPart[]; body: string } =
      overlay.mode === 'question'
        ? {
            tag: 'CÂU HỎI BÌNH LUẬN',
            title: [{ t: 'Nếu Bồ Đề Tổ Sư dạy thêm' }, { t: '100 năm nữa...', color: VERMILION, brush: true }],
            body: 'Ngộ Không có còn phải đi cầu cứu — hay vấn đề chưa bao giờ nằm ở sức mạnh?',
          }
        : overlay.mode === 'teaser'
        ? {
            tag: 'VIDEO TIẾP THEO',
            title: [{ t: 'Lục Nhĩ Mi Hầu —' }, { t: 'Ai thật, ai giả?', color: VERMILION, brush: true }],
            body: 'Hai con khỉ giống nhau như đúc. Con bị đánh chết hôm ấy thật ra là con nào?',
          }
        : {
            tag: 'CODER KỂ CHUYỆN',
            title: [{ t: 'Đăng ký kênh &' }, { t: 'bật chuông thông báo!', color: VERMILION, brush: true }],
            body: 'Hẹn gặp lại các bác trong số Tây Du Ký tiếp theo.',
          };
    const words = content.title.reduce((n, p) => n + p.t.split(' ').length, 0);
    const bodyAt = 8 + words * 3 + 6;
    return (
      <StorybookParchmentScene frame={intro}>
        <div style={{ textAlign: 'center', maxWidth: 1480, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Kicker text={content.tag} frame={intro} pill />
          <RevealHeading frame={intro} size={92} start={8} step={3} lineHeight={1.16} parts={content.title} />
          <div
            style={{
              marginTop: 36,
              fontSize: 38,
              color: INK_MUTED,
              lineHeight: 1.45,
              fontWeight: 600,
              maxWidth: 1300,
              opacity: interpolate(intro, [bodyAt, bodyAt + 12], [0, 1], clamp),
              transform: `translateY(${interpolate(intro, [bodyAt, bodyAt + 12], [16, 0], clamp)}px)`,
            }}
          >
            {content.body}
          </div>
        </div>
      </StorybookParchmentScene>
    );
  }

  return null;
};
