import React from 'react';
import { Easing, interpolate } from 'remotion';
import type { StagePropSpec } from '../types';

/**
 * VFX cho các khoảnh khắc phép thuật lớn: biến hình, gậy Như Ý, bàn tay Phật,
 * lò Bát Quái, sét Lôi tướng, chữ trên cột trời, nhãn chữ bật lên.
 * Tất cả vẽ bằng SVG trong toạ độ sân khấu 1920x1080.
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

const Puff: React.FC<{ x: number; y: number; f: number; size?: number }> = ({ x, y, f, size = 1 }) => {
  if (f < 0 || f > 22) return null;
  const p = f / 22;
  const sc = interpolate(p, [0, 0.3, 1], [0.3, 1.1, 1.35]) * size;
  const op = interpolate(p, [0, 0.15, 0.7, 1], [0, 1, 0.8, 0]);
  return (
    <g transform={`translate(${x}, ${y}) scale(${sc})`} opacity={op}>
      <circle cx="-40" cy="6" r="40" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
      <circle cx="42" cy="10" r="36" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
      <circle cx="0" cy="-30" r="46" fill="#FBF7EE" stroke={INK} strokeWidth="4" />
      <circle cx="0" cy="10" r="48" fill="#FBF7EE" />
    </g>
  );
};

// --- Simple chibi animal silhouettes (ink outline, flat colors) ---
const Bird: React.FC<{ color: string; size: number; flap: number; hawk?: boolean }> = ({ color, size, flap, hawk }) => (
  <g transform={`scale(${size})`}>
    <path
      d={`M-10,0 C-30,${-30 - flap * 25} -70,${-35 - flap * 30} -95,${-10 - flap * 35} C-65,-2 -35,8 -10,8 Z`}
      fill={color}
      stroke={INK}
      strokeWidth="4"
    />
    <ellipse cx="0" cy="4" rx="42" ry="26" fill={color} stroke={INK} strokeWidth="4" />
    <circle cx="34" cy="-12" r="20" fill={color} stroke={INK} strokeWidth="4" />
    <circle cx="40" cy="-16" r="4" fill={INK} />
    <path d={hawk ? 'M52,-14 L72,-6 L56,0 Z' : 'M52,-12 L66,-8 L52,-4 Z'} fill="#F2B33D" stroke={INK} strokeWidth="3" />
    <path d="M-40,8 L-66,20 L-60,4 Z" fill={color} stroke={INK} strokeWidth="3.5" />
    {hawk && <path d="M20,-30 L30,-22" stroke={INK} strokeWidth="5" strokeLinecap="round" />}
  </g>
);

const Fish: React.FC<{ color: string; size: number; wag: number }> = ({ color, size, wag }) => (
  <g transform={`scale(${size})`}>
    <path d={`M-40,0 L${-78},${-26 + wag * 10} L${-72},0 L${-78},${26 + wag * 10} Z`} fill={color} stroke={INK} strokeWidth="4" />
    <ellipse cx="0" cy="0" rx="50" ry="28" fill={color} stroke={INK} strokeWidth="4" />
    <circle cx="28" cy="-6" r="5" fill={INK} />
    <path d="M-6,-26 C4,-44 18,-40 20,-24" fill={color} stroke={INK} strokeWidth="3.5" />
  </g>
);

const Kingfisher: React.FC<{ size: number; flap: number }> = ({ size, flap }) => (
  <g transform={`scale(${size})`}>
    <path
      d={`M-10,0 C-30,${-26 - flap * 22} -64,${-30 - flap * 26} -88,${-8 - flap * 30} C-60,-2 -34,8 -10,8 Z`}
      fill="#2F8FC9"
      stroke={INK}
      strokeWidth="4"
    />
    <ellipse cx="0" cy="4" rx="38" ry="24" fill="#E8833A" stroke={INK} strokeWidth="4" />
    <circle cx="30" cy="-12" r="19" fill="#2F8FC9" stroke={INK} strokeWidth="4" />
    <circle cx="36" cy="-15" r="4" fill={INK} />
    <path d="M46,-14 L92,-6 L46,-2 Z" fill="#3A3A3A" stroke={INK} strokeWidth="3" />
  </g>
);

const Tree: React.FC = () => (
  <g>
    <rect x="-14" y="0" width="28" height="70" fill="#8A5A34" stroke={INK} strokeWidth="4" />
    <circle cx="0" cy="-30" r="58" fill="#5DAA4E" stroke={INK} strokeWidth="4" />
    <circle cx="-38" cy="0" r="34" fill="#5DAA4E" stroke={INK} strokeWidth="4" />
    <circle cx="38" cy="0" r="34" fill="#5DAA4E" stroke={INK} strokeWidth="4" />
  </g>
);

const Rock: React.FC = () => (
  <g>
    <path d="M-80,60 L-60,-20 L-10,-60 L50,-40 L84,20 L70,60 Z" fill="#9C9384" stroke={INK} strokeWidth="5" />
    <path d="M-30,-10 L0,10 M20,-20 L30,20" stroke={INK} strokeWidth="3.5" />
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
      fontFamily="'Be Vietnam Pro', 'Nunito', 'Arial Rounded MT Bold', sans-serif"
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
      const items = [<Tree key="t" />, <Rock key="r" />, <Bird key="b" color="#C98B4A" size={1.3} flap={Math.sin(f / 3)} />];
      const idx = Math.min(2, Math.floor(f / 26));
      const lf = f - idx * 26;
      const pop = interpolate(lf, [0, 6, 10], [0.2, 1.18, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
      return (
        <Svg>
          <g transform={`translate(${cx}, ${cy}) scale(${pop})`}>{items[idx]}</g>
          {[0, 1, 2].map((k) => (
            <Puff key={k} x={cx} y={cy} f={f - k * 26} size={1.3} />
          ))}
          <Label text={['Biến!', 'Biến!', 'Biến!'][idx]} x={cx + 170} y={cy - 150} size={56} op={lf < 18 ? 1 : 0} sc={pop} />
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
    return (
      <Svg>
        {isFish && (
          <g opacity={0.55 * appear}>
            <path d={`M0,${cy + 70} Q480,${cy + 40 + Math.sin(f / 9) * 12} 960,${cy + 70} T1920,${cy + 70} L1920,1080 L0,1080 Z`} fill="#5AA9D6" />
          </g>
        )}
        <Puff x={cx - 300} y={cy + 160} f={f} size={1.2} />
        <Puff x={cx + 300} y={cy + 160} f={f - 4} size={1.2} />
        {/* speed lines */}
        <g opacity={0.6 * appear} stroke="#FFF6DA" strokeWidth="6" strokeLinecap="round">
          {[0, 1, 2].map((k) => (
            <line
              key={k}
              x1={hunter.x - hunterDir * (70 + k * 30)}
              y1={hunter.y - 20 + k * 20}
              x2={hunter.x - hunterDir * (150 + k * 40)}
              y2={hunter.y - 20 + k * 20}
            />
          ))}
        </g>
        <g opacity={appear} transform={`translate(${prey.x}, ${isFish ? Math.max(prey.y, cy + 100) : prey.y}) scale(${preyDir}, 1)`}>
          {isFish ? <Fish color="#E8A33A" size={1.7} wag={Math.sin(f / 2.5)} /> : <Bird color="#B98450" size={1.4} flap={flap} />}
        </g>
        <g opacity={appear} transform={`translate(${hunter.x}, ${hunter.y}) scale(${hunterDir}, 1)`}>
          {isFish ? <Kingfisher size={1.8} flap={flap} /> : <Bird color="#6B4A2E" size={2.1} flap={-flap} hawk />}
        </g>
        <Label text={isFish ? 'Ngộ Không (cá)' : 'Ngộ Không (chim sẻ)'} x={prey.x} y={(isFish ? Math.max(prey.y, cy + 100) : prey.y) - 120} size={44} op={appear} />
        <Label text={isFish ? 'Nhị Lang (chim bói cá)' : 'Nhị Lang (chim ưng)'} x={hunter.x} y={hunter.y - 160} size={44} op={appear} color="#FFB59A" />
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // GẬY NHƯ Ý: cột vàng sừng sững phát sáng, rung, rồi thu nhỏ vào tay
  // ---------------------------------------------------------------------
  if (prop.type === 'nhu-y-bong') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const S = Math.max(20, prop.shrinkAt ?? 40);
    const rise = interpolate(f, [0, 14], [0.55, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
    const shrink = rise * interpolate(f, [S, S + 30], [1, 0.16], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const shake = f < S ? Math.sin(f * 2.3) * interpolate(f, [0, S], [3, 12], clamp) : 0;
    const glow = 0.5 + Math.sin(f / 4) * 0.25 + (f > S - 10 && f < S + 32 ? 0.4 : 0);
    const h = 900 * shrink;
    const w = 70 * Math.max(0.45, shrink);
    const fadeOut = interpolate(f, [S + 30, S + 50], [1, 0], clamp);
    return (
      <Svg z={9}>
        <g transform={`translate(${prop.x + shake}, ${prop.y})`} opacity={fadeOut}>
          <ellipse cx="0" cy={-h / 2} rx={w * 2.4} ry={h * 0.6} fill="#FFE07A" opacity={glow * 0.35} />
          <rect x={-w / 2} y={-h} width={w} height={h} rx={w * 0.2} fill="#E8B23A" stroke={INK} strokeWidth="6" />
          <rect x={-w / 2} y={-h} width={w} height={h * 0.08} fill="#C8452E" stroke={INK} strokeWidth="5" />
          <rect x={-w / 2} y={-h * 0.08} width={w} height={h * 0.08} fill="#C8452E" stroke={INK} strokeWidth="5" />
          <rect x={-w * 0.18} y={-h * 0.9} width={w * 0.14} height={h * 0.8} fill="#FFF1B8" opacity="0.7" />
        </g>
        {f > S + 26 &&
          [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
            const a = (k / 8) * Math.PI * 2;
            const r = interpolate(f, [S + 26, S + 44], [10, 150], clamp);
            return (
              <circle
                key={k}
                cx={prop.x + Math.cos(a) * r}
                cy={prop.y - 120 + Math.sin(a) * r}
                r={7}
                fill="#FFF3A8"
                opacity={interpolate(f, [S + 26, S + 50], [1, 0], clamp)}
              />
            );
          })}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // BÀN TAY PHẬT: bóng tay phủ màn hình, úp xuống, bụi nổ
  // ---------------------------------------------------------------------
  if (prop.type === 'buddha-palm') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < -30) return null;
    const x = prop.x ?? 960;
    const descend = interpolate(f, [-30, 0], [-700, 760], { ...clamp, easing: Easing.in(Easing.cubic) });
    const settle = f > 0 ? Math.sin(f * 1.6) * interpolate(f, [0, 14], [18, 0], clamp) : 0;
    const dustP = interpolate(f, [0, 40], [0, 1], clamp);
    return (
      <Svg z={26}>
        <defs>
          <radialGradient id="palmGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FFE9A8" />
            <stop offset="100%" stopColor="#E8B65A" />
          </radialGradient>
        </defs>
        <g transform={`translate(${x}, ${descend + settle})`}>
          {/* palm */}
          <path d="M-420,240 C-440,60 -380,-120 -300,-160 L300,-160 C380,-120 440,60 420,240 Z" fill="url(#palmGlow)" stroke={INK} strokeWidth="9" />
          {/* five fingers pointing down-ish into ground */}
          {[-300, -150, 0, 150, 300].map((fx, i) => (
            <rect
              key={i}
              x={fx - 62}
              y={-900 + (i === 2 ? -40 : i % 4 === 0 ? 80 : 0)}
              width="124"
              height="780"
              rx="62"
              fill="url(#palmGlow)"
              stroke={INK}
              strokeWidth="9"
            />
          ))}
          <path d="M-300,120 C-120,170 120,170 300,120" stroke="#C9923F" strokeWidth="8" fill="none" />
        </g>
        {f >= 0 && (
          <g opacity={1 - dustP}>
            {[-1, 1].map((side) =>
              [0, 1, 2].map((k) => (
                <circle
                  key={`${side}-${k}`}
                  cx={x + side * (380 + dustP * (260 + k * 90))}
                  cy={1000 - k * 40 - dustP * 60}
                  r={60 + k * 20 + dustP * 60}
                  fill="#E8DCC2"
                  stroke={INK}
                  strokeWidth="4"
                />
              ))
            )}
          </g>
        )}
        {f >= 0 && f < 5 && <rect width="1920" height="1080" fill="#FFF8E6" opacity={1 - f / 5} />}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // LÒ BÁT QUÁI: lò bát giác, lửa, bộ đếm ngày, nắp nổ tung
  // ---------------------------------------------------------------------
  if (prop.type === 'bat-quai-lo') {
    const burstAt = prop.burstAt ?? 9999;
    const f = frame;
    const b = f - burstAt;
    const trem = b < 0 ? Math.sin(f * 1.7) * interpolate(f, [burstAt - 60, burstAt], [0, 10], clamp) : 0;
    const lidY = b < 0 ? 0 : -b * 38 + b * b * 0.9;
    const lidRot = b < 0 ? 0 : b * 14;
    const day = Math.round(interpolate(f, [0, Math.max(10, Math.min(burstAt - 10, dur - 10))], [1, 49], clamp));
    const flame = (k: number) => Math.sin(f / 3 + k) * 10;
    const { x, y } = prop;
    return (
      <Svg z={9}>
        <g transform={`translate(${x + trem}, ${y})`}>
          {/* glow */}
          <ellipse cx="0" cy="-150" rx="320" ry="240" fill="#FF8A2A" opacity={0.25 + Math.sin(f / 5) * 0.08 + (b >= 0 && b < 20 ? 0.5 : 0)} />
          {/* legs */}
          {[-130, 0, 130].map((lx, i) => (
            <rect key={i} x={lx - 22} y={-20} width="44" height="70" fill="#5B4636" stroke={INK} strokeWidth="6" />
          ))}
          {/* body: octagon */}
          <path d="M-190,-20 L-230,-120 L-190,-230 L190,-230 L230,-120 L190,-20 Z" fill="#7E5E3E" stroke={INK} strokeWidth="8" />
          <path d="M-150,-140 L150,-140" stroke="#C9923F" strokeWidth="6" />
          {/* bagua trigram marks */}
          {[-110, -40, 40, 110].map((tx, i) => (
            <g key={i} transform={`translate(${tx}, -95)`} stroke="#F2C66A" strokeWidth="7" strokeLinecap="round">
              <line x1="-18" y1="-14" x2="18" y2="-14" />
              {i % 2 ? (
                <>
                  <line x1="-18" y1="0" x2="-4" y2="0" />
                  <line x1="4" y1="0" x2="18" y2="0" />
                </>
              ) : (
                <line x1="-18" y1="0" x2="18" y2="0" />
              )}
              <line x1="-18" y1="14" x2="18" y2="14" />
            </g>
          ))}
          {/* fire window */}
          <ellipse cx="0" cy="-185" rx="70" ry="22" fill="#FFB347" />
          {/* flames under */}
          {[-150, -75, 0, 75, 150].map((fx, k) => (
            <path
              key={k}
              d={`M${fx - 34},40 C${fx - 40},0 ${fx - 10},${-20 + flame(k)} ${fx},${-40 + flame(k)} C${fx + 10},${-20 + flame(k)} ${fx + 40},0 ${fx + 34},40 Z`}
              fill="#FF6A1F"
              stroke={INK}
              strokeWidth="4"
            />
          ))}
          {/* lid */}
          <g transform={`translate(0, ${-230 + lidY}) rotate(${lidRot})`}>
            <path d="M-170,0 C-140,-90 140,-90 170,0 Z" fill="#6A4D33" stroke={INK} strokeWidth="8" />
            <circle cx="0" cy="-80" r="22" fill="#E8B23A" stroke={INK} strokeWidth="6" />
          </g>
          {/* burst bricks & flames */}
          {b >= 0 &&
            b < 40 &&
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
              const a = -Math.PI / 2 + ((k - 4.5) / 9) * Math.PI * 1.1;
              const r = b * (16 + (k % 3) * 6);
              return (
                <rect
                  key={k}
                  x={Math.cos(a) * r - 18}
                  y={-230 + Math.sin(a) * r + b * b * 0.5 - 12}
                  width="36"
                  height="24"
                  fill={k % 2 ? '#7E5E3E' : '#FF8A2A'}
                  stroke={INK}
                  strokeWidth="4"
                  transform={`rotate(${b * 20 * (k % 2 ? 1 : -1)}, ${Math.cos(a) * r}, ${-230 + Math.sin(a) * r})`}
                  opacity={interpolate(b, [25, 40], [1, 0], clamp)}
                />
              );
            })}
        </g>
        {prop.dayCounter && b < 0 && <Label text={`Ngày ${day}/49`} x={x} y={y - 360} size={60} />}
        {b >= 0 && b < 6 && <rect width="1920" height="1080" fill="#FFF3D6" opacity={1 - b / 6} />}
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // SÉT LÔI TƯỚNG: tia sét đánh xuống luân phiên quanh một điểm
  // ---------------------------------------------------------------------
  if (prop.type === 'lightning-ring') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const every = prop.every ?? 14;
    const k = Math.floor(f / every);
    const lf = f % every;
    if (lf > 7) return null;
    const seed = (k * 7919) % 360;
    const ang = (seed / 360) * Math.PI * 2;
    const bx = prop.x + Math.cos(ang) * 260;
    const by = prop.y + Math.sin(ang) * 60;
    const pts: string[] = [];
    let px = bx + 60;
    for (let i = 0; i <= 8; i++) {
      const yy = (by * i) / 8;
      px += ((i * 37 + k * 13) % 50) - 25;
      pts.push(`${px},${yy}`);
    }
    const op = interpolate(lf, [0, 1, 7], [0.4, 1, 0], clamp);
    return (
      <Svg z={25}>
        <rect width="1920" height="1080" fill="#DDE8FF" opacity={op * 0.35} />
        <polyline points={pts.join(' ')} fill="none" stroke="#6E8CFF" strokeWidth="48" opacity={op * 0.55} strokeLinejoin="round" />
        <polyline points={pts.join(' ')} fill="none" stroke="#2A1B10" strokeWidth="22" opacity={op} strokeLinejoin="round" />
        <polyline points={pts.join(' ')} fill="none" stroke="#FFF7C2" strokeWidth="14" opacity={op} strokeLinejoin="round" />
        <ellipse cx={bx} cy={by} rx={90} ry={24} fill="#FFFFFF" opacity={op * 0.8} />
      </Svg>
    );
  }

  // ---------------------------------------------------------------------
  // CỘT TRỜI: chữ viết dần; nếu revealFingers thì camera "kéo ra" thấy là năm ngón tay
  // ---------------------------------------------------------------------
  if (prop.type === 'pillar-writing') {
    const f = frame - (prop.atFrame ?? 0);
    if (f < 0) return null;
    const lines = (prop.text ?? 'Tề Thiên|Đại Thánh|đến đây|chơi').split('|');
    const total = lines.reduce((n, l) => n + l.length, 0);
    let budget = Math.floor(interpolate(f, [0, 66], [0, total], clamp));
    const x = prop.x ?? 960;
    const y0 = 230;
    const reveal = prop.revealFingers ? interpolate(f, [78, 96], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.5)) }) : 0;
    let penX = x;
    let penY = y0;
    const rendered = lines.map((line, i) => {
      const n = Math.max(0, Math.min(line.length, budget));
      budget -= line.length;
      if (n > 0) {
        penX = x + (n - line.length / 2) * 17;
        penY = y0 + i * 52;
      }
      return (
        <text
          key={i}
          x={x}
          y={y0 + i * 52}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="38"
          fontWeight={900}
          fill="#2A1B10"
          fontFamily="'Be Vietnam Pro', sans-serif"
        >
          {line.slice(0, n)}
        </text>
      );
    });
    return (
      <Svg z={9}>
        {rendered}
        {f < 68 && (
          <g transform={`translate(${penX + 10}, ${penY - 6}) rotate(28)`}>
            <rect x="-6" y="-78" width="12" height="78" fill="#8A5A34" stroke={INK} strokeWidth="3" />
            <path d="M-7,0 L7,0 L0,22 Z" fill="#2A1B10" />
          </g>
        )}
        {reveal > 0 && <Label text="...là năm ngón tay Phật!" x={960} y={110} size={66} sc={reveal} />}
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

  return null;
};
