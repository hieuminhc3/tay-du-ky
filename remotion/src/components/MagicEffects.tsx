import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { StagePropSpec } from '../types';
import { BODY_FONT, HEADING_FONT } from '../fonts';

/**
 * VFX cho các khoảnh khắc phép thuật lớn: biến hình, gậy Như Ý, bàn tay Phật,
 * lò Bát Quái, sét Lôi tướng, chữ trên cột trời, nhãn chữ bật lên.
 * Vẽ theo phong cách tranh truyện cổ tích 2D đồng bộ bối cảnh (nét nâu mực #4D3B2E,
 * đổ bóng mảng cel-shading ấm, mây xoắn cổ điển).
 */

const INK = '#4D3B2E';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Svg: React.FC<{ children: React.ReactNode; z?: number }> = ({ children, z = 24 }) => (
  <svg
    width="1920"
    height="1080"
    viewBox="0 0 1920 1080"
    style={{ position: 'absolute', inset: 0, zIndex: z, overflow: 'visible' }}
  >
    {children}
  </svg>
);

/** Mây biến hóa kiểu tranh cổ tích có xoắn mây và lớp bóng kem ấm */
const Puff: React.FC<{ x: number; y: number; f: number; size?: number }> = ({ x, y, f, size = 1 }) => {
  if (f < 0 || f > 24) return null;
  const p = f / 24;
  const sc = interpolate(p, [0, 0.28, 1], [0.25, 1.12, 1.42]) * size;
  const op = interpolate(p, [0, 0.14, 0.68, 1], [0, 1, 0.85, 0]);
  return (
    <g transform={`translate(${x}, ${y}) scale(${sc})`} opacity={op} strokeLinejoin="round" strokeLinecap="round">
      {/* Main scalloped cloud silhouette */}
      <path
        d="M-64,18 C-86,16 -92,-16 -64,-24 C-66,-56 -26,-70 -2,-50 C20,-74 68,-58 64,-22 C94,-16 88,22 58,28 C44,48 6,48 -8,36 C-26,48 -56,42 -64,18 Z"
        fill="#FBF3DF"
        stroke={INK}
        strokeWidth="5"
      />
      {/* Warm underside cel shadow */}
      <path
        d="M-58,18 C-40,36 -18,34 -6,26 C10,38 38,38 52,22 C66,18 76,6 70,-4 C58,10 38,14 14,12 C-8,18 -38,14 -58,18 Z"
        fill="#E7D3AE"
        opacity="0.72"
      />
      {/* Auspicious cloud spirals */}
      <path d="M-36,-6 C-36,-22 -18,-26 -14,-12 C-12,-4 -22,-2 -24,-8" fill="none" stroke={INK} strokeWidth="3.5" opacity="0.6" />
      <path d="M22,-14 C36,-16 44,-2 32,6 C24,10 18,2 24,-4" fill="none" stroke={INK} strokeWidth="3.5" opacity="0.6" />
      {/* Tiny sparkle stars */}
      <path d="M-76,-42 L-72,-34 L-64,-30 L-72,-26 L-76,-18 L-80,-26 L-88,-30 L-80,-34 Z" fill="#FFE28A" opacity={1 - p} />
      <path d="M74,-44 L77,-38 L83,-35 L77,-32 L74,-26 L71,-32 L65,-35 L71,-38 Z" fill="#FFE28A" opacity={1 - p} />
    </g>
  );
};

// --- Detailed 2D storybook chibi transformation forms (matching boi-canh ink + cel style) ---

/** Chim sẻ / Chim ưng phong cách tranh truyện cel-shading */
const Bird: React.FC<{ color: string; size: number; flap: number; hawk?: boolean }> = ({ color, size, flap, hawk }) => {
  const belly = hawk ? '#EAD5B0' : '#F4DFB8';
  const darkWing = hawk ? '#4A311E' : '#8E5B32';
  const wingY = -28 - flap * 26;
  return (
    <g transform={`scale(${size})`} strokeLinejoin="round" strokeLinecap="round">
      {/* Far wing */}
      <path
        d={`M-4,-6 C-26,${wingY - 12} -64,${wingY - 16} -86,${wingY + 4} C-64,${wingY + 24} -30,${wingY + 18} -6,4 Z`}
        fill={darkWing}
        stroke={INK}
        strokeWidth="4"
      />
      {/* Tail fan */}
      <path
        d={hawk ? 'M-38,4 L-82,-6 L-74,8 L-84,22 L-40,18 Z' : 'M-34,4 L-68,-2 L-62,10 L-70,20 L-36,16 Z'}
        fill={darkWing}
        stroke={INK}
        strokeWidth="4"
      />
      <path d="M-42,10 L-72,10" stroke={INK} strokeWidth="2.5" opacity="0.55" />
      {/* Sculpted plump body */}
      <path
        d="M-40,8 C-40,-18 -14,-28 16,-22 C36,-18 46,-2 42,14 C36,30 6,34 -18,28 C-34,24 -40,18 -40,8 Z"
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
      />
      {/* Warm cream belly cel-patch */}
      <path
        d="M-24,18 C-8,28 24,28 36,14 C24,18 -4,18 -24,10 Z"
        fill={belly}
      />
      {/* Head + crest */}
      <path
        d={
          hawk
            ? 'M18,-18 C22,-40 48,-40 54,-20 C58,-8 50,6 34,6 C20,6 14,-4 18,-18 Z'
            : 'M20,-16 C22,-36 46,-36 52,-18 C56,-6 48,6 34,6 C22,6 18,-4 20,-16 Z'
        }
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
      />
      {hawk && (
        <path d="M22,-30 L10,-38 L24,-24 L14,-28 L26,-18" fill={darkWing} stroke={INK} strokeWidth="3.5" />
      )}
      {/* Cheek & expressive eye */}
      {!hawk && <ellipse cx="36" cy="-6" rx="7" ry="4.5" fill="#F29B8E" opacity="0.65" />}
      <circle cx="40" cy="-16" r="6" fill="#2A1B10" />
      <circle cx="42" cy="-18" r="2.2" fill="#FFFDF5" />
      {hawk ? (
        <path d="M28,-25 L48,-20" stroke={INK} strokeWidth="5.5" />
      ) : (
        <path d="M33,-24 Q40,-28 46,-24" fill="none" stroke={INK} strokeWidth="3" />
      )}
      {/* Curved beak */}
      <path
        d={hawk ? 'M52,-16 Q72,-16 74,-2 Q62,-4 52,-4 Z' : 'M50,-14 L66,-10 L50,-4 Z'}
        fill="#F2B94B"
        stroke={INK}
        strokeWidth="3.8"
      />
      {/* Tucked talons */}
      <path d="M-4,28 L-10,38 M4,28 L0,39" stroke="#C98A32" strokeWidth="4" />
      {/* Near wing with feather scallops */}
      <path
        d={`M-12,0 C-28,${wingY + 6} -68,${wingY + 4} -96,${wingY + 26} C-80,${wingY + 34} -66,${wingY + 34} -58,${wingY + 40} C-42,${wingY + 38} -26,${wingY + 30} -10,12 Z`}
        fill={color}
        stroke={INK}
        strokeWidth="4.5"
      />
      <path
        d={`M-26,${wingY + 18} L-62,${wingY + 24} M-22,${wingY + 24} L-48,${wingY + 32}`}
        stroke={darkWing}
        strokeWidth="3"
        opacity="0.7"
      />
    </g>
  );
};

/** Cá chép vàng phong cách tranh dân gian / storybook */
const Fish: React.FC<{ color: string; size: number; wag: number }> = ({ color, size, wag }) => (
  <g transform={`scale(${size})`} strokeLinejoin="round" strokeLinecap="round">
    {/* Flowing double-lobed tail */}
    <path
      d={`M-40,0 C-56,-14 -72,-32 -86,${-28 + wag * 12} C-74,-8 -74,8 -86,${28 + wag * 12} C-72,32 -56,14 -40,0 Z`}
      fill="#F4C768"
      stroke={INK}
      strokeWidth="4"
    />
    <path d={`M-46,0 L-76,${-12 + wag * 6} M-46,0 L-76,${12 + wag * 6}`} stroke={INK} strokeWidth="2.4" opacity="0.5" />
    {/* Dorsal fin */}
    <path d="M-20,-24 C-6,-46 18,-44 26,-24 Z" fill="#F4C768" stroke={INK} strokeWidth="3.8" />
    {/* Pelvic fin */}
    <path d="M-6,24 C-14,40 6,42 14,24 Z" fill="#F4C768" stroke={INK} strokeWidth="3.5" />
    {/* Body */}
    <path
      d="M-46,0 C-40,-26 -6,-32 24,-24 C46,-18 54,-6 54,0 C54,10 42,24 18,28 C-10,32 -40,24 -46,0 Z"
      fill={color}
      stroke={INK}
      strokeWidth="4.5"
    />
    {/* Warm cream belly */}
    <path d="M-32,12 C-8,26 26,24 44,10 C22,16 -8,16 -32,12 Z" fill="#FCE5B3" />
    {/* Subtle scale arcs */}
    <g fill="none" stroke="#B66B1F" strokeWidth="2.8" opacity="0.65">
      <path d="M-16,-10 Q-8,-2 -16,6" />
      <path d="M-2,-12 Q6,-4 -2,4" />
      <path d="M12,-10 Q20,-2 12,6" />
      <path d="M-8,2 Q0,10 -8,16" />
      <path d="M6,2 Q14,10 6,16" />
    </g>
    {/* Gill curve & pectoral fin */}
    <path d="M22,-16 C16,-4 16,8 22,18" fill="none" stroke={INK} strokeWidth="3.5" />
    <path d="M12,10 C-2,14 -8,26 8,28 C16,28 20,18 12,10 Z" fill="#F6CA6E" stroke={INK} strokeWidth="3.5" />
    {/* Expressive chibi eye + whisker */}
    <circle cx="34" cy="-6" r="6" fill="#2A1B10" />
    <circle cx="36" cy="-8" r="2.2" fill="#FFFDF5" />
    <path d="M48,6 Q58,12 54,18" fill="none" stroke={INK} strokeWidth="3" />
    {/* Water bubbles */}
    <circle cx="64" cy="-14" r="4.5" fill="#E3F5FB" stroke={INK} strokeWidth="2" opacity="0.85" />
    <circle cx="72" cy="-24" r="3" fill="#E3F5FB" stroke={INK} strokeWidth="1.8" opacity="0.7" />
  </g>
);

/** Chim bói cá lam ngọc + cam đất sắc nét */
const Kingfisher: React.FC<{ size: number; flap: number }> = ({ size, flap }) => {
  const wy = -24 - flap * 24;
  return (
    <g transform={`scale(${size})`} strokeLinejoin="round" strokeLinecap="round">
      {/* Far wing */}
      <path
        d={`M-6,-4 C-26,${wy - 10} -62,${wy - 14} -82,${wy + 6} C-58,${wy + 20} -28,${wy + 16} -6,4 Z`}
        fill="#1E6A96"
        stroke={INK}
        strokeWidth="4"
      />
      {/* Short teal tail */}
      <path d="M-34,4 L-62,-2 L-58,16 L-34,14 Z" fill="#1E6A96" stroke={INK} strokeWidth="4" />
      {/* Body: ochre belly + azure back */}
      <path
        d="M-36,6 C-34,-16 -8,-26 16,-20 C34,-16 42,0 38,14 C32,28 4,32 -18,26 C-32,22 -36,16 -36,6 Z"
        fill="#E4883E"
        stroke={INK}
        strokeWidth="4.5"
      />
      <path d="M-34,2 C-28,-18 -4,-24 20,-18 C10,-6 -12,-2 -34,2 Z" fill="#2D8CC2" stroke={INK} strokeWidth="3.5" />
      {/* Head with turquoise crest + white cheek patch */}
      <path
        d="M16,-16 C18,-36 44,-36 48,-18 C52,-6 44,6 30,6 C18,6 14,-4 16,-16 Z"
        fill="#2D8CC2"
        stroke={INK}
        strokeWidth="4.5"
      />
      <path d="M20,-28 L10,-32 L18,-22" fill="#2D8CC2" stroke={INK} strokeWidth="3.2" />
      <ellipse cx="26" cy="-4" rx="9" ry="6" fill="#FBF3E2" />
      {/* Fierce diving eye */}
      <circle cx="36" cy="-14" r="5.5" fill="#2A1B10" />
      <circle cx="38" cy="-16" r="2" fill="#FFFDF5" />
      <path d="M28,-22 L44,-18" stroke={INK} strokeWidth="4.5" />
      {/* Long spear-like kingfisher beak */}
      <path d="M46,-15 L96,-7 L46,-1 Z" fill="#463D3A" stroke={INK} strokeWidth="3.8" />
      <path d="M50,-11 L86,-7" stroke="#8C7E76" strokeWidth="2" />
      {/* Near wing */}
      <path
        d={`M-10,0 C-26,${wy + 4} -64,${wy + 2} -88,${wy + 22} C-68,${wy + 34} -36,${wy + 30} -8,10 Z`}
        fill="#3CA3D8"
        stroke={INK}
        strokeWidth="4.5"
      />
      <path d={`M-24,${wy + 16} L-58,${wy + 20}`} stroke="#1A5C82" strokeWidth="3" />
    </g>
  );
};

/** Cây đào / tùng Hoa Quả Sơn phong cách tranh truyện cel-shading */
const Tree: React.FC = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    {/* Ground shadow */}
    <ellipse cx="0" cy="82" rx="68" ry="14" fill="#4D3B2E" opacity="0.24" />
    {/* Gnarled woody trunk & roots */}
    <path
      d="M-28,80 C-18,66 -16,32 -16,0 L-44,-18 L-34,-26 L-12,-14 L-8,-30 L12,-30 L14,-12 L38,-24 L46,-14 L16,4 C16,34 20,66 32,80 Z"
      fill="#9A643B"
      stroke={INK}
      strokeWidth="5"
    />
    <path d="M-8,76 C-6,46 -6,18 -4,-10 M6,74 C8,46 8,24 10,8" stroke="#6E4223" strokeWidth="3.5" fill="none" opacity="0.7" />
    {/* Layered scalloped foliage canopies */}
    <path
      d="M-76,-6 C-92,-24 -76,-54 -48,-52 C-42,-82 -6,-96 22,-78 C54,-90 88,-66 78,-34 C96,-14 78,16 50,14 C36,28 -2,26 -14,16 C-34,28 -68,18 -76,-6 Z"
      fill="#7FA048"
      stroke={INK}
      strokeWidth="5.5"
    />
    {/* Shadow under-canopy */}
    <path
      d="M-66,-2 C-52,16 -24,18 -10,8 C6,20 38,20 52,6 C68,6 76,-6 74,-18 C56,-6 32,-6 10,-12 C-16,-2 -44,-4 -66,-2 Z"
      fill="#5E7B33"
      opacity="0.78"
    />
    {/* Warm sunlit crown highlight */}
    <path
      d="M-38,-56 C-26,-76 6,-82 26,-68 C46,-72 64,-56 62,-40 C42,-52 18,-56 -6,-48 C-22,-56 -32,-52 -38,-56 Z"
      fill="#A5BD5B"
      opacity="0.85"
    />
    {/* Two tiny immortal peaches / blossoms for charm */}
    <circle cx="-38" cy="-22" r="8" fill="#F6A2A8" stroke={INK} strokeWidth="2.8" />
    <circle cx="34" cy="-34" r="7.5" fill="#F6A2A8" stroke={INK} strokeWidth="2.8" />
    <circle cx="12" cy="-58" r="6" fill="#FBD1C8" stroke={INK} strokeWidth="2.5" />
  </g>
);

/** Tảng đá rêu cổ tích đồng bộ tảng đá trong boi-canh/nui-hoa-qua.png */
const Rock: React.FC = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="0" cy="72" rx="94" ry="16" fill="#4D3B2E" opacity="0.24" />
    {/* Main sculpted boulder */}
    <path
      d="M-88,68 L-76,-10 L-44,-54 L8,-70 L56,-46 L86,8 L78,68 Z"
      fill="#B89B74"
      stroke={INK}
      strokeWidth="5.5"
    />
    {/* Left sunlit facet */}
    <path d="M-76,-10 L-44,-54 L8,-70 L-6,-18 L-40,18 L-88,68 Z" fill="#D5BA90" opacity="0.78" />
    {/* Right shaded facet */}
    <path d="M8,-70 L56,-46 L86,8 L78,68 L18,68 L28,12 L-6,-18 Z" fill="#8C7150" opacity="0.65" />
    {/* Facet contour lines */}
    <path d="M8,-70 L-6,-18 L28,12 L18,68 M-6,-18 L-46,16" fill="none" stroke={INK} strokeWidth="4" />
    {/* Moss tufts & grass at base */}
    <path
      d="M-44,-54 C-28,-66 -2,-68 18,-56 C10,-44 -6,-40 -22,-44 C-34,-40 -42,-44 -44,-54 Z"
      fill="#859E45"
      stroke={INK}
      strokeWidth="3.8"
    />
    <path d="M-92,68 Q-84,48 -72,68 M66,68 Q78,44 90,68" fill="#859E45" stroke={INK} strokeWidth="3.5" />
  </g>
);

const Label: React.FC<{ text: string; x: number; y: number; size?: number; color?: string; op?: number; sc?: number }> = ({
  text,
  x,
  y,
  size = 64,
  color = '#FFE38A',
  op = 1,
  sc = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${sc})`} opacity={op}>
    <text
      textAnchor="middle"
      dominantBaseline="middle"
      fontFamily={BODY_FONT}
      fontWeight={900}
      fontSize={size}
      fill={color}
      stroke="#2A1B10"
      strokeWidth={size * 0.16}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  </g>
);

export const MagicProp: React.FC<{ prop: StagePropSpec; frame: number; dur: number }> = ({ prop, frame, dur }) => {
  // ---------------------------------------------------------------------
  // BIẾN HÌNH: hai con vật đuổi nhau, hoặc montage ba thứ biến ra liên tiếp
  // ---------------------------------------------------------------------
  if (prop.type === 'transform-chase') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const cx = prop.x ?? 960;
    const cy = prop.y ?? 520;

    if (prop.mode === 'montage') {
      // 3 biến hoá, mỗi cái 26 frame: cây -> đá -> chim
      const items = [
        <Tree key="t" />,
        <Rock key="r" />,
        <Bird key="b" color="#C98B4A" size={1.35} flap={Math.sin(f / 3)} />,
      ];
      const idx = Math.min(2, Math.floor(f / 26));
      const lf = f - idx * 26;
      const pop = interpolate(lf, [0, 6, 10], [0.2, 1.18, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
      return (
        <Svg>
          <g transform={`translate(${cx}, ${cy}) scale(${pop})`}>{items[idx]}</g>
          {[0, 1, 2].map((k) => (
            <Puff key={k} x={cx} y={cy} f={f - k * 26} size={1.35} />
          ))}
          <Label text={['Biến!', 'Biến!', 'Biến!'][idx]} x={cx + 175} y={cy - 155} size={56} op={lf < 18 ? 1 : 0} sc={pop} />
        </Svg>
      );
    }

    // Đuổi nhau theo hình số 8 phía trên sân khấu
    const appear = interpolate(f, [0, 10], [0, 1], clamp);
    const tt = f / 34;
    const path = (phase: number) => ({
      x: cx + Math.sin(tt * Math.PI * 2 * 0.5 + phase) * 520,
      y: cy + Math.sin(tt * Math.PI * 2 + phase * 2) * 120,
    });
    const prey = path(0);
    const hunter = path(-0.55);
    const preyDir = Math.cos(tt * Math.PI + 0) >= 0 ? 1 : -1;
    const hunterDir = Math.cos(tt * Math.PI - 0.55) >= 0 ? 1 : -1;
    const flap = Math.sin(f / 2.2);
    const isFish = prop.mode === 'fish-kingfisher';
    const preyY = isFish ? Math.max(prey.y, cy + 105) : prey.y;
    return (
      <Svg>
        {isFish && (
          <g opacity={0.62 * appear}>
            <path
              d={`M0,${cy + 74} Q240,${cy + 48 + Math.sin(f / 9) * 10} 480,${cy + 74} T960,${cy + 74} T1440,${cy + 74} T1920,${cy + 74} L1920,1080 L0,1080 Z`}
              fill="#6BA8C4"
              stroke={INK}
              strokeWidth="4"
            />
            <path
              d={`M0,${cy + 98} Q320,${cy + 78 - Math.sin(f / 7) * 8} 640,${cy + 98} T1280,${cy + 98} T1920,${cy + 98}`}
              fill="none"
              stroke="#E8F6FA"
              strokeWidth="4"
              opacity="0.65"
            />
          </g>
        )}
        <Puff x={cx - 300} y={cy + 160} f={f} size={1.25} />
        <Puff x={cx + 300} y={cy + 160} f={f - 4} size={1.25} />
        {/* Stylized wind speed streaks */}
        <g opacity={0.65 * appear} stroke="#FFF6DA" strokeWidth="5.5" strokeLinecap="round">
          {[0, 1, 2].map((k) => (
            <line
              key={k}
              x1={hunter.x - hunterDir * (78 + k * 32)}
              y1={hunter.y - 22 + k * 22}
              x2={hunter.x - hunterDir * (162 + k * 42)}
              y2={hunter.y - 22 + k * 22}
            />
          ))}
        </g>
        <g opacity={appear} transform={`translate(${prey.x}, ${preyY}) scale(${preyDir}, 1)`}>
          {isFish ? <Fish color="#E89D38" size={1.65} wag={Math.sin(f / 2.5)} /> : <Bird color="#C2884E" size={1.4} flap={flap} />}
        </g>
        <g opacity={appear} transform={`translate(${hunter.x}, ${hunter.y}) scale(${hunterDir}, 1)`}>
          {isFish ? <Kingfisher size={1.75} flap={flap} /> : <Bird color="#755033" size={2.0} flap={-flap} hawk />}
        </g>
        <Label text={isFish ? 'Ngộ Không (cá)' : 'Ngộ Không (chim sẻ)'} x={prey.x} y={preyY - 118} size={42} op={appear} />
        <Label text={isFish ? 'Nhị Lang (chim bói cá)' : 'Nhị Lang (chim ưng)'} x={hunter.x} y={hunter.y - 155} size={42} op={appear} color="#FFB59A" />
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // GẬY NHƯ Ý: Định Hải Thần Châm chạm khắc rồng vàng, phát hào quang, thu nhỏ
  // ---------------------------------------------------------------------
  if (prop.type === 'nhu-y-bong') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const S = Math.max(20, prop.shrinkAt ?? 40);
    const rise = interpolate(f, [0, 14], [0.55, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
    const shrink = rise * interpolate(f, [S, S + 30], [1, 0.16], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const shake = f < S ? Math.sin(f * 2.3) * interpolate(f, [0, S], [3, 11], clamp) : 0;
    const glow = 0.55 + Math.sin(f / 4) * 0.22 + (f > S - 10 && f < S + 32 ? 0.35 : 0);
    const h = 900 * shrink;
    const w = 78 * Math.max(0.45, shrink);
    const capH = Math.max(18, h * 0.11);
    const fadeOut = interpolate(f, [S + 30, S + 50], [1, 0], clamp);
    return (
      <Svg z={9}>
        <defs>
          <linearGradient id="nhu-y-shaft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8C281E" />
            <stop offset="28%" stopColor="#C94531" />
            <stop offset="58%" stopColor="#DE5C3E" />
            <stop offset="100%" stopColor="#721F17" />
          </linearGradient>
          <linearGradient id="nhu-y-gold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#B87E25" />
            <stop offset="34%" stopColor="#FCE085" />
            <stop offset="70%" stopColor="#E4A838" />
            <stop offset="100%" stopColor="#9A641A" />
          </linearGradient>
          <radialGradient id="nhu-y-aura">
            <stop offset="0%" stopColor="#FFF7C8" stopOpacity="0.8" />
            <stop offset="55%" stopColor="#FFCA5A" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFAE34" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${prop.x + shake}, ${prop.y})`} opacity={fadeOut} strokeLinejoin="round">
          {/* Sacred vertical beam glow */}
          <ellipse cx="0" cy={-h / 2} rx={w * 3.1} ry={h * 0.62} fill="url(#nhu-y-aura)" opacity={glow} />
          {/* Pedestal ripple at base */}
          <ellipse cx="0" cy="4" rx={w * 1.45} ry={16 * Math.max(0.4, shrink)} fill="#FFE79E" opacity={glow * 0.55} />
          {/* Crimson iron shaft */}
          <rect x={-w / 2} y={-h} width={w} height={h} rx={w * 0.16} fill="url(#nhu-y-shaft)" stroke={INK} strokeWidth="6" />
          {/* Specular highlight line */}
          <rect x={-w * 0.22} y={-h + capH} width={w * 0.14} height={Math.max(0, h - capH * 2)} fill="#FFAA84" opacity="0.38" />
          {/* Top ornate golden hoop cap */}
          <rect x={-w * 0.56} y={-h} width={w * 1.12} height={capH} rx={w * 0.12} fill="url(#nhu-y-gold)" stroke={INK} strokeWidth="6" />
          <line x1={-w * 0.52} y1={-h + capH * 0.34} x2={w * 0.52} y2={-h + capH * 0.34} stroke={INK} strokeWidth="3.5" />
          <line x1={-w * 0.52} y1={-h + capH * 0.68} x2={w * 0.52} y2={-h + capH * 0.68} stroke={INK} strokeWidth="3.5" />
          {/* Bottom ornate golden hoop cap */}
          <rect x={-w * 0.56} y={-capH} width={w * 1.12} height={capH} rx={w * 0.12} fill="url(#nhu-y-gold)" stroke={INK} strokeWidth="6" />
          <line x1={-w * 0.52} y1={-capH * 0.34} x2={w * 0.52} y2={-capH * 0.34} stroke={INK} strokeWidth="3.5" />
          <line x1={-w * 0.52} y1={-capH * 0.68} x2={w * 0.52} y2={-capH * 0.68} stroke={INK} strokeWidth="3.5" />
          {/* Engraved cloud-scroll band at center */}
          {h > 220 && (
            <g transform={`translate(0, ${-h / 2})`}>
              <rect x={-w * 0.53} y={-24} width={w * 1.06} height="48" rx="6" fill="url(#nhu-y-gold)" stroke={INK} strokeWidth="4.5" />
              <path d={`M${-w * 0.32},0 Q${-w * 0.12},-14 0,0 Q${w * 0.12},14 ${w * 0.32},0`} fill="none" stroke={INK} strokeWidth="3.5" />
            </g>
          )}
        </g>
        {f > S + 22 &&
          Array.from({ length: 10 }, (_, k) => {
            const a = (k / 10) * Math.PI * 2 + f * 0.06;
            const r = interpolate(f, [S + 22, S + 44], [14, 170], clamp);
            return (
              <path
                key={k}
                d="M0,-10 L2.5,-2.5 L10,0 L2.5,2.5 L0,10 L-2.5,2.5 L-10,0 L-2.5,-2.5 Z"
                transform={`translate(${prop.x + Math.cos(a) * r}, ${prop.y - 120 + Math.sin(a) * r})`}
                fill="#FFF3A8"
                stroke={INK}
                strokeWidth="1.5"
                opacity={interpolate(f, [S + 22, S + 48], [1, 0], clamp)}
              />
            );
          })}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // BÀN TAY PHẬT: Bàn tay vàng điêu khắc cổ tích đồng bộ boi-canh/ban-tay-phat.png
  // ---------------------------------------------------------------------
  if (prop.type === 'buddha-palm') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < -30) return null;
    const x = prop.x ?? 960;
    const descend = interpolate(f, [-30, 0], [-740, 620], { ...clamp, easing: Easing.in(Easing.cubic) });
    const settle = f > 0 ? Math.sin(f * 1.6) * interpolate(f, [0, 14], [16, 0], clamp) : 0;
    const dustP = interpolate(f, [0, 40], [0, 1], clamp);
    const groundShadow = interpolate(f, [-30, 0], [0.15, 0.52], clamp);

    // Natural sculpted proportions matching ban-tay-phat.png fingers (thumb, index, middle, ring, pinky)
    const fingers = [
      { cx: -328, w: 112, h: 490, topY: -470, rot: -9 },
      { cx: -168, w: 118, h: 660, topY: -660, rot: -3.5 },
      { cx: 0, w: 126, h: 740, topY: -750, rot: 0 },
      { cx: 168, w: 118, h: 660, topY: -660, rot: 3.5 },
      { cx: 320, w: 104, h: 520, topY: -500, rot: 8.5 },
    ];

    return (
      <Svg z={26}>
        <defs>
          <linearGradient id="palmBase" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#F5C76A" />
            <stop offset="55%" stopColor="#E6AE4C" />
            <stop offset="100%" stopColor="#C4832E" />
          </linearGradient>
          <radialGradient id="palmAura" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#FFF3BA" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F0B542" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Looming ground shadow under the descending hand */}
        <ellipse cx={x} cy={978} rx={480 + groundShadow * 280} ry={46 + groundShadow * 28} fill="#3B2314" opacity={groundShadow} />

        {/* Sacred golden rays behind hand */}
        <ellipse cx={x} cy={descend - 180} rx="680" ry="520" fill="url(#palmAura)" />

        <g transform={`translate(${x}, ${descend + settle})`} strokeLinejoin="round" strokeLinecap="round">
          {/* Five organically tapered fingers with knuckle creases and cel-shading */}
          {fingers.map((fg, i) => (
            <g key={i} transform={`translate(${fg.cx}, 0) rotate(${fg.rot})`}>
              {/* Base finger shape */}
              <path
                d={`M${-fg.w * 0.52},60 L${-fg.w * 0.48},${fg.topY + 60} C${-fg.w * 0.44},${fg.topY - 8} ${fg.w * 0.44},${fg.topY - 8} ${fg.w * 0.48},${fg.topY + 60} L${fg.w * 0.52},60 Z`}
                fill="url(#palmBase)"
                stroke={INK}
                strokeWidth="9"
              />
              {/* Right side warm cel shadow */}
              <path
                d={`M${fg.w * 0.16},${fg.topY + 12} C${fg.w * 0.38},${fg.topY + 26} ${fg.w * 0.44},${fg.topY + 58} ${fg.w * 0.46},56 L${fg.w * 0.16},56 Z`}
                fill="#BD7A28"
                opacity="0.58"
              />
              {/* Left sunlit rim */}
              <path
                d={`M${-fg.w * 0.34},${fg.topY + 46} L${-fg.w * 0.34},20`}
                stroke="#FCE29C"
                strokeWidth="9"
                opacity="0.65"
              />
              {/* Sculpted knuckle creases (2 per finger, like ban-tay-phat.png) */}
              <path
                d={`M${-fg.w * 0.3},${fg.topY + fg.h * 0.34} Q0,${fg.topY + fg.h * 0.32} ${fg.w * 0.3},${fg.topY + fg.h * 0.34}`}
                fill="none"
                stroke={INK}
                strokeWidth="6.5"
              />
              <path
                d={`M${-fg.w * 0.32},${fg.topY + fg.h * 0.62} Q0,${fg.topY + fg.h * 0.6} ${fg.w * 0.32},${fg.topY + fg.h * 0.62}`}
                fill="none"
                stroke={INK}
                strokeWidth="6.5"
              />
            </g>
          ))}

          {/* Sculpted palm heel with rounded contour & cel-shaded folds */}
          <path
            d="M-392,28 C-424,148 -350,290 -210,330 L210,330 C350,290 424,148 392,28 C332,-18 220,-34 0,-34 C-220,-34 -332,-18 -392,28 Z"
            fill="url(#palmBase)"
            stroke={INK}
            strokeWidth="10"
          />
          {/* Palm cel-shadow */}
          <path
            d="M-360,210 C-260,305 -120,322 180,322 C310,290 385,180 382,68 C332,188 210,264 -20,270 C-210,272 -310,248 -360,210 Z"
            fill="#B87424"
            opacity="0.52"
          />
          {/* Palm life-line & sacred lotus emblem */}
          <path d="M-265,98 Q0,152 265,98" fill="none" stroke="#9B5F1C" strokeWidth="7" />
          <path d="M-190,185 Q0,222 190,185" fill="none" stroke="#9B5F1C" strokeWidth="6" opacity="0.8" />
          <circle cx="0" cy="148" r="56" fill="none" stroke="#FCE39E" strokeWidth="5" opacity="0.65" />
          <path d="M0,104 C16,126 16,170 0,192 C-16,170 -16,126 0,104 Z M-44,148 C-22,132 22,132 44,148 C22,164 -22,164 -44,148 Z" fill="#FFF2BA" opacity="0.48" />
        </g>

        {/* Billowing swirled storybook clouds erupting sideways on impact */}
        {f >= 0 && (
          <g opacity={1 - dustP * 0.92} strokeLinejoin="round" strokeLinecap="round">
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${x + side * (360 + dustP * 290)}, ${960 - dustP * 36}) scale(${side * (0.85 + dustP * 0.45)}, ${0.85 + dustP * 0.35})`}>
                <path
                  d="M-40,50 C-70,50 -84,10 -56,-14 C-50,-56 12,-76 48,-46 C94,-64 148,-24 134,26 C158,52 126,76 80,68 C40,84 -12,76 -40,50 Z"
                  fill="#F7E8C5"
                  stroke={INK}
                  strokeWidth="6"
                />
                <path d="M10,16 C12,-6 40,-10 44,10 C46,20 34,26 26,18" fill="none" stroke={INK} strokeWidth="4.5" opacity="0.65" />
                <path d="M74,24 C90,16 106,30 94,42" fill="none" stroke={INK} strokeWidth="4" opacity="0.6" />
              </g>
            ))}
          </g>
        )}
        {f >= 0 && f < 5 && <rect width="1920" height="1080" fill="#FFF8E6" opacity={1 - f / 5} />}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // LÒ BÁT QUÁI: Lò luyện đan đồng cổ đồng bộ boi-canh/cung-dau-suat.png
  // ---------------------------------------------------------------------
  if (prop.type === 'bat-quai-lo') {
    const burstAt = prop.burstAt ?? 9999;
    const f = frame;
    const b = f - burstAt;
    const trem = b < 0 ? Math.sin(f * 1.7) * interpolate(f, [burstAt - 60, burstAt], [0, 10], clamp) : 0;
    const lidY = b < 0 ? 0 : -b * 38 + b * b * 0.9;
    const lidRot = b < 0 ? 0 : b * 14;
    const day = Math.round(interpolate(f, [0, Math.max(10, Math.min(burstAt - 10, dur - 10))], [1, 49], clamp));
    const flame = (k: number) => Math.sin(f / 3 + k * 1.3) * 12;
    const { x, y } = prop;
    return (
      <Svg z={9}>
        <defs>
          <radialGradient id="loGlow">
            <stop offset="0%" stopColor="#FFDE78" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#FF7A21" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#C93B14" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bronzeBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6D633A" />
            <stop offset="32%" stopColor="#8F824B" />
            <stop offset="72%" stopColor="#6B6037" />
            <stop offset="100%" stopColor="#4B4226" />
          </linearGradient>
        </defs>
        <g transform={`translate(${x + trem}, ${y})`} strokeLinejoin="round" strokeLinecap="round">
          {/* Warm ambient furnace aura */}
          <ellipse cx="0" cy="-160" rx="350" ry="260" fill="url(#loGlow)" opacity={0.42 + Math.sin(f / 5) * 0.08 + (b >= 0 && b < 20 ? 0.5 : 0)} />

          {/* Hexagonal stone plinth (matching cung-dau-suat.png) */}
          <path d="M-246,42 L-198,8 H198 L246,42 L208,82 H-208 Z" fill="#C9AD86" stroke={INK} strokeWidth="7" />
          <path d="M-246,42 L-208,82 H208 L246,42 L246,62 L208,100 H-208 L-246,62 Z" fill="#9E825E" stroke={INK} strokeWidth="7" />

          {/* Fire basin & multi-layered Samadhi flames underneath */}
          <ellipse cx="0" cy="40" rx="146" ry="22" fill="#7D4927" stroke={INK} strokeWidth="6" />
          {[-90, -34, 18, 76].map((fx, k) => (
            <g key={k} transform={`translate(${fx}, 38)`}>
              <path
                d={`M-38,0 C-48,-32 -16,-62 0,${-88 + flame(k)} C18,-60 48,-30 38,0 Z`}
                fill="#EE5A24"
                stroke={INK}
                strokeWidth="4.5"
              />
              <path
                d={`M-22,0 C-26,-20 -8,-40 0,${-56 + flame(k) * 0.7} C10,-38 26,-20 22,0 Z`}
                fill="#FFD152"
              />
            </g>
          ))}

          {/* Curved cloud-scroll tripod legs */}
          {[-140, 140].map((lx, idx) => (
            <g key={idx} transform={`translate(${lx}, 0) scale(${idx === 0 ? 1 : -1}, 1)`}>
              <path
                d="M-12,-46 C-52,-42 -66,-6 -48,34 C-38,52 -10,54 4,42 C-12,32 -14,12 10,-16 Z"
                fill="url(#bronzeBody)"
                stroke={INK}
                strokeWidth="7"
              />
              <path d="M-30,-16 C-42,-4 -40,14 -24,18" fill="none" stroke="#D9B152" strokeWidth="4.5" />
            </g>
          ))}

          {/* Curved ornate dragon-scroll side handles */}
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side}, 1)`}>
              <path
                d="M-200,-184 C-258,-216 -278,-146 -254,-92 C-240,-58 -204,-52 -184,-76 C-214,-74 -226,-102 -224,-132 C-222,-160 -204,-162 -192,-154"
                fill="url(#bronzeBody)"
                stroke={INK}
                strokeWidth="7"
              />
              <path d="M-244,-130 C-248,-154 -232,-168 -216,-156" fill="none" stroke="#E5B957" strokeWidth="4" />
            </g>
          ))}

          {/* Rounded cast-bronze cauldron belly */}
          <path
            d="M-178,-228 C-224,-164 -224,-78 -164,-22 C-110,16 110,16 164,-22 C224,-78 224,-164 178,-228 Z"
            fill="url(#bronzeBody)"
            stroke={INK}
            strokeWidth="8"
          />
          {/* Gold decorative rim bands */}
          <path d="M-192,-196 Q0,-178 192,-196" fill="none" stroke="#E5B957" strokeWidth="10" />
          <path d="M-192,-196 Q0,-178 192,-196" fill="none" stroke={INK} strokeWidth="3.5" />
          <path d="M-182,-54 Q0,-34 182,-54" fill="none" stroke="#E5B957" strokeWidth="10" />
          <path d="M-182,-54 Q0,-34 182,-54" fill="none" stroke={INK} strokeWidth="3.5" />

          {/* Glowing furnace air vents */}
          {[-88, 0, 88].map((vx) => (
            <rect key={vx} x={vx - 26} y="-222" width="52" height="16" rx="7" fill="#FFB845" stroke={INK} strokeWidth="4" />
          ))}

          {/* Embossed golden Bagua trigram plaques */}
          {[-118, 0, 118].map((tx, i) => (
            <g key={i} transform={`translate(${tx}, -118)`}>
              <rect x="-42" y="-42" width="84" height="84" rx="10" fill="#5A502E" stroke="#E5B957" strokeWidth="4" />
              <g stroke="#F5CA62" strokeWidth="9" strokeLinecap="round">
                <line x1="-24" y1="-22" x2="24" y2="-22" />
                {i === 1 ? (
                  <line x1="-24" y1="0" x2="24" y2="0" />
                ) : (
                  <>
                    <line x1="-24" y1="0" x2="-5" y2="0" />
                    <line x1="5" y1="0" x2="24" y2="0" />
                  </>
                )}
                {i === 2 ? (
                  <>
                    <line x1="-24" y1="22" x2="-5" y2="22" />
                    <line x1="5" y1="22" x2="24" y2="22" />
                  </>
                ) : (
                  <line x1="-24" y1="22" x2="24" y2="22" />
                )}
              </g>
            </g>
          ))}

          {/* Domed lid with cloud-curled rim & lotus finial */}
          <g transform={`translate(0, ${-228 + lidY}) rotate(${lidRot})`}>
            <path
              d="M-184,0 C-170,-16 -156,-12 -144,-22 C-112,-96 112,-96 144,-22 C156,-12 170,-16 184,0 C140,14 -140,14 -184,0 Z"
              fill="url(#bronzeBody)"
              stroke={INK}
              strokeWidth="8"
            />
            <path d="M-150,-16 Q0,0 150,-16" fill="none" stroke="#E5B957" strokeWidth="6" />
            {/* Central medallion on lid */}
            <circle cx="0" cy="-42" r="26" fill="#5A502E" stroke="#E5B957" strokeWidth="5" />
            <path d="M-18,-42 H18 M0,-60 V-24" stroke="#E5B957" strokeWidth="4.5" />
            {/* Lotus bud knob */}
            <path d="M-20,-78 C-26,-108 0,-128 0,-128 C0,-128 26,-108 20,-78 Z" fill="#E5B957" stroke={INK} strokeWidth="6.5" />
          </g>

          {/* Bursting smoke, glowing sparks & lid shockwave when Wukong kicks it open */}
          {b >= 0 && b < 42 && (
            <g>
              <Puff x={0} y={-260 - b * 5} f={b} size={1.8} />
              {Array.from({ length: 12 }, (_, k) => {
                const a = -Math.PI / 2 + ((k - 5.5) / 11) * Math.PI * 1.15;
                const r = b * (16 + (k % 3) * 6);
                const px = Math.cos(a) * r;
                const py = -230 + Math.sin(a) * r + b * b * 0.45;
                return (
                  <g key={k} transform={`translate(${px}, ${py}) rotate(${b * 18 * (k % 2 ? 1 : -1)})`} opacity={interpolate(b, [24, 42], [1, 0], clamp)}>
                    {k % 2 === 0 ? (
                      <polygon points="-16,-8 12,-14 18,10 -10,12" fill="#8C7E48" stroke={INK} strokeWidth="3.5" />
                    ) : (
                      <path d="M0,-16 C10,-6 10,8 0,16 C-10,8 -10,-6 0,-16 Z" fill="#FF9830" stroke={INK} strokeWidth="2.5" />
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </g>
        {prop.dayCounter && b < 0 && <Label text={`Ngày ${day}/49`} x={x} y={y - 385} size={60} />}
        {b >= 0 && b < 6 && <rect width="1920" height="1080" fill="#FFF3D6" opacity={1 - b / 6} />}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // SÉT LÔI TƯỚNG: Tia sét phân nhánh sắc nét + vòng điện giật mặt đất
  // ---------------------------------------------------------------------
  if (prop.type === 'lightning-ring') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const every = prop.every ?? 14;
    const k = Math.floor(f / every);
    const lf = f % every;
    if (lf > 8) return null;
    const seed = (k * 7919) % 360;
    const ang = (seed / 360) * Math.PI * 2;
    const bx = prop.x + Math.cos(ang) * 255;
    const by = prop.y + Math.sin(ang) * 55;
    const pts: Array<[number, number]> = [];
    let px = bx + ((k % 2 === 0 ? 1 : -1) * 55);
    for (let i = 0; i <= 8; i++) {
      const yy = (by * i) / 8;
      if (i > 0 && i < 8) {
        px += (((i * 43 + k * 19) % 64) - 32);
      } else if (i === 8) {
        px = bx;
      }
      pts.push([px, yy]);
    }
    const mainD = pts.map(([x0, y0], i) => `${i === 0 ? 'M' : 'L'}${x0},${y0}`).join(' ');
    // Forked secondary branches
    const branch1Start = pts[3];
    const branch1D = `M${branch1Start[0]},${branch1Start[1]} L${branch1Start[0] - 68},${branch1Start[1] + 95} L${branch1Start[0] - 42},${branch1Start[1] + 150} L${branch1Start[0] - 96},${branch1Start[1] + 220}`;
    const branch2Start = pts[5];
    const branch2D = `M${branch2Start[0]},${branch2Start[1]} L${branch2Start[0] + 74},${branch2Start[1] + 72} L${branch2Start[0] + 52},${branch2Start[1] + 128} L${branch2Start[0] + 102},${branch2Start[1] + 178}`;
    const op = interpolate(lf, [0, 1, 8], [0.45, 1, 0], clamp);
    return (
      <Svg z={25}>
        <rect width="1920" height="1080" fill="#DDE8FF" opacity={op * 0.24} />
        {/* Outer electric glow */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={op}>
          <path d={mainD} stroke="#6E9CFF" strokeWidth="42" opacity="0.45" />
          <path d={branch1D} stroke="#6E9CFF" strokeWidth="22" opacity="0.4" />
          <path d={branch2D} stroke="#6E9CFF" strokeWidth="20" opacity="0.4" />
          {/* Crisp ink edge */}
          <path d={mainD} stroke={INK} strokeWidth="22" />
          <path d={branch1D} stroke={INK} strokeWidth="12" />
          <path d={branch2D} stroke={INK} strokeWidth="11" />
          {/* Bright golden-white lightning core */}
          <path d={mainD} stroke="#FFF8C8" strokeWidth="12" />
          <path d={branch1D} stroke="#FFF8C8" strokeWidth="6" />
          <path d={branch2D} stroke="#FFF8C8" strokeWidth="5.5" />
        </g>
        {/* Ground impact scorch & crackling star */}
        <g transform={`translate(${bx}, ${by})`} opacity={op}>
          <ellipse rx={105 + lf * 10} ry={26 + lf * 3} fill="none" stroke="#85B6FF" strokeWidth="6" opacity="0.7" />
          <ellipse rx="72" ry="18" fill="#FFFBE0" stroke={INK} strokeWidth="4" />
          {[-1, 1].map((s) => (
            <path
              key={s}
              d={`M${s * 40},-4 L${s * 95},${-24 - lf * 4} L${s * 76},-2 L${s * 124},${-10 - lf * 3}`}
              fill="none"
              stroke="#FFE784"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}
        </g>
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // CỘT TRỜI: Thư pháp nét mực viết trên ngón tay Phật + bút lông cổ điển
  // ---------------------------------------------------------------------
  if (prop.type === 'pillar-writing') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const lines = (prop.text ?? 'Tề Thiên|Đại Thánh|đến đây|chơi').split('|');
    const total = lines.reduce((n, l) => n + l.length, 0);
    let budget = Math.floor(interpolate(f, [0, 66], [0, total], clamp));
    const x = prop.x ?? 960;
    const y0 = 215;
    const reveal = prop.revealFingers ? interpolate(f, [78, 96], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.5)) }) : 0;
    let penX = x;
    let penY = y0;
    const rendered = lines.map((line, i) => {
      const n = Math.max(0, Math.min(line.length, budget));
      budget -= line.length;
      if (n > 0) {
        penX = x + (n - line.length / 2) * 16;
        penY = y0 + i * 50;
      }
      return (
        <text
          key={i}
          x={x}
          y={y0 + i * 50}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="36"
          fontWeight={800}
          fontStyle="italic"
          fill="#2D1B10"
          stroke="#F5D799"
          strokeWidth="4"
          paintOrder="stroke"
          fontFamily={HEADING_FONT}
        >
          {line.slice(0, n)}
        </text>
      );
    });
    return (
      <Svg z={9}>
        {rendered}
        {/* Traditional bamboo calligraphy brush (bút lông) */}
        {f < 68 && (
          <g transform={`translate(${penX + 12}, ${penY - 4}) rotate(30)`} strokeLinejoin="round" strokeLinecap="round">
            {/* Bamboo shaft with joint rings */}
            <rect x="-7" y="-118" width="14" height="92" rx="5" fill="#B57B42" stroke={INK} strokeWidth="3.5" />
            <line x1="-7" y1="-88" x2="7" y2="-88" stroke={INK} strokeWidth="3" />
            <line x1="-7" y1="-56" x2="7" y2="-56" stroke={INK} strokeWidth="3" />
            {/* Gold cap & hanging loop */}
            <rect x="-8" y="-124" width="16" height="10" rx="3" fill="#E8B952" stroke={INK} strokeWidth="3" />
            {/* Ferrule */}
            <path d="M-8,-28 L8,-28 L10,-14 L-10,-14 Z" fill="#F2E2BC" stroke={INK} strokeWidth="3" />
            {/* Ink-dipped tapered brush tuft */}
            <path d="M-9,-14 C-11,-2 -5,12 0,24 C5,12 11,-2 9,-14 Z" fill="#2A1B10" stroke={INK} strokeWidth="2.5" />
          </g>
        )}
        {reveal > 0 && <Label text="...là năm ngón tay Phật!" x={960} y={108} size={66} sc={reveal} />}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // NHÃN CHỮ BẬT LÊN
  // ---------------------------------------------------------------------
  if (prop.type === 'pop-label') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const sc = interpolate(f, [0, 6, 10], [0.2, 1.2, 1], { ...clamp, easing: Easing.out(Easing.quad) });
    const out = interpolate(f, [dur - (prop.atFrame ?? 0) - 8, dur - (prop.atFrame ?? 0)], [1, 0], clamp);
    const color = prop.accent === 'red' ? '#FF8F7A' : prop.accent === 'blue' ? '#9FD3FF' : '#FFE38A';
    return (
      <Svg z={28}>
        <Label text={prop.text} x={prop.x} y={prop.y} size={prop.size ?? 72} color={color} sc={sc} op={out} />
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // ĐƯỜNG TỐC ĐỘ VIỀN KHUNG (Manga/Storybook Radial Speed Lines)
  // ---------------------------------------------------------------------
  if (prop.type === 'speed-lines') {
    const intense = prop.intensity === 'intense';
    const count = intense ? 42 : 28;
    const step = Math.floor(frame / 3);
    const strokeCol =
      prop.color === 'crimson' ? '#F27457' : prop.color === 'gold' ? '#FFE28A' : '#FFF4D8';
    const baseOp = intense ? 0.56 : 0.34;
    return (
      <Svg z={27}>
        <g transform="translate(960, 540)" opacity={baseOp}>
          {Array.from({ length: count }, (_, i) => {
            const ang = (i / count) * Math.PI * 2 + ((step * 7 + i * 13) % 11) * 0.008;
            const innerR = (intense ? 560 : 640) + ((i * 37 + step * 53) % 140);
            const outerR = 1180;
            const x1 = Math.cos(ang) * innerR;
            const y1 = Math.sin(ang) * innerR * 0.72;
            const x2 = Math.cos(ang) * outerR;
            const y2 = Math.sin(ang) * outerR * 0.72;
            const thick = (intense ? 9 : 6) + (i % 3) * 3;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 4 === 0 ? INK : strokeCol}
                strokeWidth={thick}
                strokeLinecap="round"
                opacity={i % 4 === 0 ? 0.38 : 0.78}
              />
            );
          })}
        </g>
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // SÓNG XUNG KÍCH (Expanding Storybook Ink + Gold Impact Shockwave)
  // ---------------------------------------------------------------------
  if (prop.type === 'shockwave') {
    const startF = prop.atFrame ?? 0;
    const raw = frame - startF;
    if (raw < 0) return null;
    const every = prop.every ?? Number.MAX_SAFE_INTEGER;
    const lf = every >= 1e9 ? raw : raw % every;
    if (lf > 18) return null;
    const p = lf / 18;
    const r = interpolate(p, [0, 1], [28, 225], { ...clamp, easing: Easing.out(Easing.cubic) });
    const op = interpolate(p, [0, 0.15, 1], [0.95, 0.9, 0], clamp);
    const coreCol =
      prop.color === 'crimson' ? '#FF7D5C' : prop.color === 'blue' ? '#8EC8FF' : '#FFE48A';
    return (
      <Svg z={26}>
        <g transform={`translate(${prop.x}, ${prop.y})`} opacity={op}>
          <circle r={r} fill="none" stroke={INK} strokeWidth={13 * (1 - p * 0.65)} opacity="0.55" />
          <circle r={r} fill="none" stroke={coreCol} strokeWidth={7 * (1 - p * 0.6)} />
          <circle r={r * 0.68} fill="none" stroke="#FFFDF4" strokeWidth={4 * (1 - p * 0.5)} strokeDasharray="24 18" />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const ang = (k / 6) * Math.PI * 2 + 0.35;
            const sr = r * 1.06;
            return (
              <path
                key={k}
                d="M-4,0 L0,-18 L4,0 L0,10 Z"
                transform={`translate(${Math.cos(ang) * sr}, ${Math.sin(ang) * sr}) rotate(${(ang * 180) / Math.PI + 90}) scale(${1 - p * 0.5})`}
                fill={coreCol}
                stroke={INK}
                strokeWidth="2"
              />
            );
          })}
        </g>
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // ĐẤU PHÉP NƯỚC XA TRÌ (#63.b1 — Ba đạo sĩ Hổ/Lộc/Dương Lực)
  // ---------------------------------------------------------------------
  if (prop.type === 'daoist-duel') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const cx = prop.x ?? 1180;
    const cy = prop.y ?? 520;
    const phase = f < 95 ? 0 : f < 190 ? 1 : 2;
    const lf = f - phase * 95;
    const pop = interpolate(lf, [0, 8, 14], [0.25, 1.15, 1], { ...clamp, easing: Easing.out(Easing.back(1.8)) });
    const captions = ['ĐẤU PHÉP!', 'CHẶT ĐẦU · MỌC ĐẦU KHÁC!', 'CẢ BA THUA SẠCH!'];
    return (
      <Svg z={26}>
        {/* Swirling yellow Daoist talismans fluttering during magic duel */}
        {phase < 2 &&
          [0, 1, 2, 3].map((i) => {
            const a = f * 0.06 + i * 1.57;
            const tx = cx + Math.cos(a) * (170 + (i % 2) * 55);
            const ty = cy + Math.sin(a * 1.4) * 52;
            const rot = Math.sin(f * 0.14 + i) * 18;
            return (
              <g key={i} transform={`translate(${tx}, ${ty}) rotate(${rot})`} strokeLinejoin="round">
                <rect x="-18" y="-36" width="36" height="72" rx="4" fill="#F8DC78" stroke={INK} strokeWidth="3.5" />
                <path d="M0,-22 V20 M-9,-10 H9 M-7,6 Q0,14 7,6" fill="none" stroke="#C43326" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            );
          })}
        <Puff x={cx - 190} y={cy + 90} f={f - 10} size={1.25} />
        <Puff x={cx + 60} y={cy + 90} f={f - 95} size={1.3} />
        <Puff x={cx + 260} y={cy + 90} f={f - 190} size={1.35} />
        <Label
          text={captions[phase]}
          x={960}
          y={175}
          size={phase === 1 ? 58 : 70}
          color={phase === 2 ? '#FF9880' : '#FFE38A'}
          sc={pop}
          op={interpolate(lf, [0, 6, 78, 92], [0, 1, 1, 0], clamp)}
        />
      </Svg>
    );
  }

  return null;
};
