import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  random,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import '@fontsource/charm/700.css';
import type { BackgroundSlug } from '../types';
import { BODY_FONT, CALLIGRAPHY_FONT, ensureFontsLoaded } from '../fonts';
import { ChibiRig } from './ChibiRig';
import { PilgrimScroll, ScrollRoller } from './PilgrimScroll';

ensureFontsLoaded();

const INK = '#4D3B2E';
const INK_DEEP = '#2F1D13';
const GOLD = '#B8842E';
const VERMILION = '#B23A2B';

const ramp = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

export type ChapterMotif = 'stone' | 'crack' | 'solo' | 'insight' | 'compare' | 'outro';

export type ChapterCardProps = {
  /** Optional chapter label above title, e.g. "PHẦN 3" */
  kicker?: string;
  title: string;
  subtitle?: string;
  seal: string;
  /** Background scene slug from boi-canh/*.png for illustrated vignette cards */
  background?: BackgroundSlug;
  /** Animated vignette motif inside the upper storybook scroll window */
  motif?: ChapterMotif;
  /** When set, renders the animated Pilgrim Map Scroll instead of a scene vignette */
  stopX?: number;
  /** Medallion emblem on the Pilgrim Map Scroll */
  badge?: 'turtle' | 'pilgrimage';
  sound?: boolean;
};

/** Warm antique parchment storybook canvas matching boi-canh/*.png & Overlays.tsx */
const StorybookCanvas: React.FC = () => {
  const f = useCurrentFrame();
  const drift = f * 0.4;
  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 34%, #FBF3DF 0%, #F1E1BE 56%, #DEC18E 100%)',
      }}
    >
      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="chapter-paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" />
            <feColorMatrix values="0 0 0 0 0.32  0 0 0 0 0.22  0 0 0 0 0.14  0 0 0 0.065 0" />
          </filter>
          <linearGradient id="chapter-wash-mtn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9C7B52" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#9C7B52" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle warm paper grain */}
        <rect width="1920" height="1080" filter="url(#chapter-paper-grain)" />

        {/* Soft ink-wash distant mountain silhouettes in lower background */}
        <path
          d="M0,925 C150,845 270,805 390,855 C490,895 570,760 700,775 C830,790 920,890 1055,895 C1190,900 1280,785 1420,800 C1560,815 1660,895 1785,870 C1860,855 1900,835 1920,842 L1920,1080 L0,1080 Z"
          fill="url(#chapter-wash-mtn)"
          transform={`translate(${-drift * 0.35}, 0)`}
        />
        <path
          d="M0,1005 C190,940 310,925 450,965 C580,1000 700,910 860,920 C1010,930 1120,1005 1290,995 C1440,985 1560,925 1720,945 C1820,958 1880,975 1920,972 L1920,1080 L0,1080 Z"
          fill="#8E6C47"
          opacity="0.1"
          transform={`translate(${drift * 0.22}, 0)`}
        />

        {/* Gently drifting storybook swirled clouds flanking the title */}
        {[
          { x: 180, y: 740, s: 0.72, dir: 1 },
          { x: 1735, y: 720, s: 0.68, dir: -1 },
          { x: 145, y: 240, s: 0.52, dir: 1 },
          { x: 1775, y: 270, s: 0.5, dir: -1 },
        ].map((c, idx) => (
          <g
            key={idx}
            transform={`translate(${c.x + drift * c.dir * 0.7}, ${c.y}) scale(${c.s})`}
            opacity="0.26"
            stroke={INK}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M-118,12 C-136,-8 -114,-34 -84,-26 C-74,-62 -24,-66 0,-38 C26,-70 82,-54 78,-18 C112,-26 136,2 110,22 C86,38 -86,38 -118,12 Z"
              fill="#FFF8E6"
            />
            <path d="M-66,-2 C-66,-20 -42,-24 -36,-8 M16,-14 C36,-20 48,-4 34,8" fill="none" strokeWidth="3.5" />
          </g>
        ))}

        {/* Floating warm gold dust motes */}
        {Array.from({ length: 24 }, (_, i) => {
          const p = (random(i + 17) + f * (0.002 + random(i + 91) * 0.0025)) % 1;
          const x = 90 + 1740 * random(i + 53) + 18 * Math.sin(i + f * 0.05);
          const y = 1010 - 940 * p;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2 + random(i + 300) * 3.5}
              fill={i % 3 === 0 ? '#E8B84E' : '#FFF7D6'}
              opacity={Math.sin(Math.PI * p) * 0.55}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Classical storybook double-line woodblock frame with Chinese corner fretwork */
const StorybookFrame: React.FC = () => (
  <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x="34" y="30" width="1852" height="1020" rx="14" stroke={INK} strokeWidth="3" opacity="0.48" />
      <rect x="46" y="42" width="1828" height="996" rx="10" stroke={GOLD} strokeWidth="2.2" opacity="0.72" />
      {/* Top & bottom center diamond ornaments */}
      {[1, -1].map((sy) => (
        <g key={sy} transform={`translate(960 540) scale(1 ${sy})`}>
          <path d="M-22 -504 L0 -517 L22 -504 L0 -491 Z" fill="#F5E5C0" stroke={INK} strokeWidth="2.5" />
          <path d="M-9 -504 L0 -510 L9 -504 L0 -498 Z" fill={VERMILION} stroke="none" />
        </g>
      ))}
      {/* Four corners with classical Chinese fretwork brackets */}
      {[
        [62, 58, 1, 1],
        [1858, 58, -1, 1],
        [62, 1022, 1, -1],
        [1858, 1022, -1, -1],
      ].map(([cx, cy, sx, sy], idx) => (
        <g key={idx} transform={`translate(${cx}, ${cy}) scale(${sx}, ${sy})`} opacity="0.72">
          <path d="M0,56 V0 H56 M14,40 V14 H40 M28,28 H14" stroke={INK} strokeWidth="3" />
          <circle cx="8" cy="8" r="3" fill={GOLD} stroke="none" />
        </g>
      ))}
    </g>
  </svg>
);

/** Illustrated Storybook Scene Window using real boi-canh/*.png + 2D ink-cel motif animation */
const SceneVignetteScroll: React.FC<{
  background: BackgroundSlug;
  motif: ChapterMotif;
}> = ({ background, motif }) => {
  const f = useCurrentFrame();
  const ease = (a: number, b: number) =>
    interpolate(f, [a, b], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    });

  // Unroll smoothly from center outward like a storybook scroll painting
  const open = ease(0, 15);
  const left = 960 - 790 * open;
  const right = 960 + 790 * open;
  const bgScale = interpolate(f, [0, 95], [1.03, 1.09], { extrapolateRight: 'clamp' });

  // Fairy stone birth animation (for Hoa Quả Sơn / Phần 3)
  const crack = ramp(f, 12, 30);
  const burst = Math.exp(-(((f - 34) / 4.2) ** 2));
  const emerge = ramp(f, 33, 46);

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          clipPath: `inset(88px ${1920 - right}px 560px ${left}px)`,
          background: '#D9B57A',
        }}
      >
        {/* Real boi-canh/*.png scene illustration with gentle Ken Burns drift */}
        <div
          style={{
            position: 'absolute',
            left: 170,
            top: 88,
            width: 1580,
            height: 432,
            overflow: 'hidden',
          }}
        >
          <Img
            src={staticFile(`boi-canh/${background}.png`)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: motif === 'outro' ? '50% 62%' : '50% 48%',
              transform: `scale(${bgScale})`,
              transformOrigin: '50% 55%',
            }}
          />

          {/* Subtle sunlit storybook atmospheric polish */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(255,244,210,0.06) 40%, rgba(77,46,24,0.34) 100%)',
            }}
          />

          {/* Motif 1: Hoa Quả Sơn Fairy Stone cracking open & Baby Wukong emerging */}
          {motif === 'stone' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <svg width="1580" height="432" viewBox="0 0 1580 432" style={{ position: 'absolute', inset: 0 }}>
                <defs>
                  <radialGradient id="stoneSunburst">
                    <stop offset="0%" stopColor="#FFFCE0" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#FFE182" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#F5AE36" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {/* Warm sunlit radiance behind the fairy stone */}
                <circle cx="790" cy="240" r={160 + burst * 180} fill="url(#stoneSunburst)" opacity={0.45 + burst * 0.55 + emerge * 0.3} />

                {/* 2D Storybook Ink-Cel Fairy Stone (splits apart cleanly when Wukong pops out) */}
                <g transform="translate(790, 358)" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round">
                  {/* Stone pedestal shadow */}
                  <ellipse cx="0" cy="10" rx="108" ry="18" fill="#4D3B2E" opacity="0.28" stroke="none" />
                  {/* Left half of stone — solid cel-shaded rock resting cleanly beside baby Wukong */}
                  <g transform={`translate(${-emerge * 84}, ${emerge * 6}) rotate(${-emerge * 22})`}>
                    <path d="M-86,10 L-78,-74 L-44,-148 L-4,-176 L8,-112 L-16,-56 L4,10 Z" fill="#C2AB84" />
                    <path d="M-78,-74 L-44,-148 L-4,-176 L-28,-88 L-68,-12 Z" fill="#DEC89E" stroke="none" opacity="0.78" />
                  </g>
                  {/* Right half of stone */}
                  <g transform={`translate(${emerge * 84}, ${emerge * 6}) rotate(${emerge * 22})`}>
                    <path d="M4,10 L-16,-56 L8,-112 L-4,-176 L46,-142 L78,-68 L84,10 Z" fill="#A68D66" />
                    <path d="M24,-128 L78,-68 L84,10 L30,10 Z" fill="#8C734E" stroke="none" opacity="0.62" />
                  </g>
                  {/* Glowing golden crack zigzag before burst */}
                  <path
                    d="M-4,-174 L10,-116 L-18,-58 L6,8 M-2,-112 L-38,-88 M-14,-56 L34,-36"
                    fill="none"
                    stroke="#FFF9C4"
                    strokeWidth={4 + burst * 7}
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset={1 - crack}
                    opacity={crack * (1 - emerge)}
                  />
                </g>

                {/* Falling peach blossoms matching nui-hoa-qua.png */}
                {Array.from({ length: 16 }, (_, i) => {
                  const t = (random(i + 7) + f * 0.008) % 1;
                  const px = 140 + random(i + 41) * 1300 + 48 * Math.sin(i + t * 5);
                  const py = -10 + t * 440;
                  return (
                    <path
                      key={i}
                      d="M0,0 Q-8,-10 1,-14 Q10,-8 0,0"
                      transform={`translate(${px} ${py}) rotate(${i * 35 + f * 3.5}) scale(${0.55 + random(i + 80) * 0.55})`}
                      fill="#F7A7B0"
                      stroke={INK}
                      strokeWidth="1.4"
                      opacity={Math.sin(t * Math.PI) * 0.9}
                    />
                  );
                })}
              </svg>

              {/* Baby Chibi Wukong emerging joyfully from the Fairy Stone (no headband, no staff!) */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: emerge,
                  transformOrigin: '790px 358px',
                  transform: `scale(${0.62 + 0.38 * emerge})`,
                }}
              >
                <ChibiRig
                  slug="ton-ngo-khong"
                  x={790}
                  y={374}
                  scale={0.44}
                  hideProp
                  hideHeadband
                  expression={f < 50 ? 'ngac-nhien' : 'vui'}
                  mouth={f < 50 ? 'ngac-nhien' : 'cuoi'}
                  vfx={f >= 46 ? 'sparkle' : 'none'}
                  action="bounce"
                  beatFrame={Math.max(0, f - 33)}
                />
              </div>
            </div>
          )}

          {/* Motif 2: Phần 4 — Huyền thoại có một vết nứt (Wukong at South Heavenly Gate) */}
          {motif === 'crack' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <ChibiRig slug="ton-ngo-khong" x={640} y={396} scale={0.44} hideHeadband expression="gian" action="guard" beatFrame={f} />
              <ChibiRig slug="nhi-lang-than" x={950} y={396} scale={0.44} flipX expression="gian" action="guard" beatFrame={f} />
            </div>
          )}

          {/* Motif 3: Phần 6 — Những trận thắng một mình */}
          {motif === 'solo' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <ChibiRig slug="ton-ngo-khong" x={660} y={398} scale={0.44} expression="gian" action="guard" beatFrame={f} />
              <ChibiRig slug="bach-cot-tinh" x={950} y={398} scale={0.42} flipX expression="ngac-nhien" action="idle" beatFrame={f} />
            </div>
          )}

          {/* Motif 4: Phần 7 — Trả lời câu hỏi (Sacred golden lotus rays at Linh Sơn) */}
          {motif === 'insight' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <ChibiRig slug="ton-ngo-khong" x={790} y={396} scale={0.44} expression="binh-thuong" action="idle" vfx="lotus-halo" beatFrame={f} />
            </div>
          )}

          {/* Motif 5: Phần 8 — Nguyên tác 100 hồi vs Phim 1986 */}
          {motif === 'compare' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              <ChibiRig slug="ngoc-hoang" x={790} y={396} scale={0.46} expression="binh-thuong" action="talk" beatFrame={f} />
            </div>
          )}

          {/* Motif 6: Phần 9 — Lời kết (4 thầy trò bước đi bên nhau, tốc độ khớp nhịp bước) */}
          {motif === 'outro' && (
            <div style={{ position: 'absolute', inset: 0 }}>
              {(['duong-tang', 'ton-ngo-khong', 'tru-bat-gioi', 'sa-tang'] as const).map((slug, idx) => (
                <ChibiRig
                  key={slug}
                  slug={slug}
                  x={430 + idx * 178 + f * 2.1}
                  y={396}
                  scale={0.4}
                  expression="vui"
                  mouth={slug === 'ton-ngo-khong' ? 'cuoi' : 'none'}
                  action="walk"
                  beatFrame={f + idx * 5}
                />
              ))}
            </div>
          )}
        </div>

        {/* Classical silk-mount inner borders on top & bottom of window */}
        <div
          style={{
            position: 'absolute',
            left: 170,
            top: 88,
            width: 1580,
            height: 432,
            boxShadow: 'inset 0 0 36px 10px rgba(72, 42, 20, 0.3)',
            borderBlock: `6px double ${INK}`,
            boxSizing: 'border-box',
            pointerEvents: 'none',
          }}
        />
      </AbsoluteFill>
      {/* Left & right wooden scroll rollers framing the vignette */}
      <ScrollRoller x={left} top={62} height={484} />
      <ScrollRoller x={right} top={62} height={484} />
    </AbsoluteFill>
  );
};

/** Calligraphic title, chapter kicker, carved vermilion seal, and subtitle in storybook parchment style */
const Lettering: React.FC<ChapterCardProps> = ({ kicker, title, subtitle, seal }) => {
  const f = useCurrentFrame();
  const enter = interpolate(f, [6, 17], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const stamp = interpolate(f, [13, 19], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.back(1.4)),
  });
  const subIn = ramp(f, 18, 29);

  const lines = title.split('\n');
  const maxChars = Math.max(...lines.map((l) => l.length));
  const size = Math.min(lines.length > 1 ? 82 : 108, Math.max(58, 2240 / Math.max(14, maxChars)));

  return (
    <AbsoluteFill
      style={{
        top: 560,
        height: 455,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      {/* Kicker rule: — PHẦN X — */}
      {kicker && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            marginBottom: 14,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 10}px)`,
          }}
        >
          <span style={{ width: 88 * enter, height: 2.5, background: `linear-gradient(90deg, transparent, ${GOLD})` }} />
          <span
            style={{
              fontFamily: BODY_FONT,
              fontWeight: 800,
              fontSize: 27,
              letterSpacing: 7,
              color: VERMILION,
              textTransform: 'uppercase',
            }}
          >
            {kicker}
          </span>
          <span style={{ width: 88 * enter, height: 2.5, background: `linear-gradient(90deg, ${GOLD}, transparent)` }} />
        </div>
      )}

      {/* Main calligraphic title + vertical carved cinnabar seal */}
      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            fontFamily: CALLIGRAPHY_FONT,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.18,
            whiteSpace: 'pre',
            textAlign: 'center',
            opacity: enter,
            transform: `scale(${1.06 - 0.06 * enter}) translateY(${(1 - enter) * 14}px)`,
            color: INK_DEEP,
            textShadow: '0 2px 0 rgba(255, 248, 230, 0.9), 0 6px 18px rgba(77, 48, 24, 0.16)',
            maxWidth: 1440,
            padding: '0 16px',
          }}
        >
          {title}
        </div>

        {/* Carved Red Seal (Triện đỏ) */}
        <div
          style={{
            position: 'absolute',
            left: 'calc(100% + 34px)',
            top: '50%',
            opacity: Math.min(1, stamp),
            transform: `translateY(-50%) scale(${1.42 - 0.42 * stamp}) rotate(-2deg)`,
            fontFamily: "'Noto Serif SC', 'SimSun', Georgia, serif",
            fontWeight: 700,
            fontSize: seal.length > 2 ? 42 : 46,
            lineHeight: seal.length > 2 ? '48px' : '54px',
            width: 72,
            color: '#FFF4DE',
            padding: '12px 0',
            textAlign: 'center',
            background:
              'radial-gradient(rgba(96, 20, 14, 0.45) 1px, transparent 1.6px) 0 0 / 7px 9px, #B43426',
            border: '3px solid #8E2318',
            outline: '2px solid #F6D29E',
            outlineOffset: -6,
            borderRadius: 6,
            boxShadow: '0 6px 16px rgba(96, 28, 18, 0.28)',
          }}
        >
          {[...seal].map((c, i) => (
            <div key={i}>{c}</div>
          ))}
        </div>
      </div>

      {/* Subtitle flanked by tapered gold-brown rules */}
      {subtitle && (
        <div
          style={{
            marginTop: 22,
            fontFamily: BODY_FONT,
            fontWeight: 600,
            fontSize: 31,
            color: '#5C412D',
            opacity: subIn,
            transform: `translateY(${(1 - subIn) * 8}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ width: 108, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD})` }} />
          {subtitle}
          <span style={{ width: 108, height: 2, background: `linear-gradient(90deg, ${GOLD}, transparent)` }} />
        </div>
      )}
    </AbsoluteFill>
  );
};

export const mountainProps: ChapterCardProps = {
  kicker: 'PHẦN 3',
  title: 'Hòn Đá Trên Hoa Quả Sơn',
  subtitle: 'Mỹ Hầu Vương',
  seal: '花果山',
  background: 'nui-hoa-qua',
  motif: 'stone',
  sound: true,
};

export const scrollProps: ChapterCardProps = {
  kicker: 'PHẦN 5',
  title: 'Thông Thiên Hà',
  subtitle: 'Linh Cảm Đại Vương · rùa trắng',
  seal: '通天河',
  stopX: 490,
  badge: 'turtle',
  sound: true,
};

export const ChapterTemplate: React.FC<ChapterCardProps> = (props) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const dur = Math.max(48, durationInFrames);

  const fadeIn = ramp(f, 0, 8);
  const fadeOut = 1 - ramp(f, dur - 12, dur - 1);
  const sparkleFrame = props.stopX === undefined ? Math.min(34, dur - 28) : Math.min(50, dur - 26);

  return (
    <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
      <Sequence name="Nền giấy dó và mây cổ tích">
        <StorybookCanvas />
      </Sequence>

      {props.stopX === undefined ? (
        <Sequence name="Khung tranh bối cảnh">
          <SceneVignetteScroll
            background={props.background ?? 'nui-hoa-qua'}
            motif={props.motif ?? 'stone'}
          />
        </Sequence>
      ) : (
        <Sequence name="Cuộn bản đồ hành trình">
          <PilgrimScroll stopX={props.stopX} badge={props.badge ?? 'pilgrimage'} />
        </Sequence>
      )}

      <Sequence name="Khung mộc bản">
        <StorybookFrame />
      </Sequence>

      <Sequence name="Tiêu đề thư pháp và triện đỏ">
        <Lettering {...props} />
      </Sequence>

      {props.sound && (
        <>
          <Sequence name="Mở cuộn tranh" durationInFrames={Math.min(30, dur)}>
            <Audio src={staticFile('am-thanh/sfx/swish.wav')} volume={0.2} />
          </Sequence>
          <Sequence name="Đóng triện đỏ" from={13} durationInFrames={Math.min(36, Math.max(1, dur - 13))}>
            <Audio src={staticFile('am-thanh/sfx/drum.wav')} volume={0.22} />
          </Sequence>
          {sparkleFrame > 0 && dur - sparkleFrame > 10 && (
            <Sequence name="Điểm sáng" from={sparkleFrame} durationInFrames={Math.min(40, dur - sparkleFrame)}>
              <Audio src={staticFile('am-thanh/sfx/sparkle.wav')} volume={0.18} />
            </Sequence>
          )}
        </>
      )}
    </AbsoluteFill>
  );
};
