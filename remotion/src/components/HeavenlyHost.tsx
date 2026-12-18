import React from 'react';
import {interpolate} from 'remotion';
import type {CharacterSlug} from '../types';

const ink = '#462e28';
const gold = '#edbb55';
const light = '#ffe398';
const crimson = '#b23b31';
const jade = '#306464';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Reuse the painted ranks as SVG symbols. The local origin is between the feet.
const Guard: React.FC<{captain: boolean}> = ({captain}) => {
  const plate = captain ? '#a44b36' : '#4f6e80';
  const trim = captain ? gold : '#b9c9cb';
  return <g stroke={ink} strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-30 -105 Q-56 -74 -54 -16 L-18 -12 17 -92Z" fill="#8c3532"/>
    <path d="M-29 -108 Q-36 -104 -37 -84 L-45 -12 Q-45 0 -31 0 H33 Q44 0 43 -13 L33 -100Z" fill={plate}/>
    <path d="M-42 -19 H41 L40 -6 H-42Z" fill="#353f51" stroke="none"/>
    <path d="M-39 -44 L-40 -55 H37 L39 -44Z" fill="#bd4634"/>
    <path d="M-36 -73 L-21 -65 -7 -72 8 -65 22 -72 35 -66 M-16 -42 L-20 -20 M15 -42 L19 -20 M-40 -20 H40" stroke={trim} strokeWidth="3" fill="none"/>
    <path d="M-39 -101 Q-57 -97 -57 -71 Q-36 -66 -22 -85 L-19 -100Z" fill={trim}/>
    <circle cy="-50" r="8" fill={gold}/>
    <circle cx="10" cy="-137" r="50" fill="#f5c6a0"/>
    <path d="M-39 -138 Q-45 -189 6 -193 Q55 -193 61 -149 L-10 -147 L-16 -98 Q-43 -102 -39 -138Z" fill={plate}/>
    <path d="M-31 -106 L-27 -149 M-21 -157 Q-20 -183 5 -191" fill="none" stroke={trim}/>
    <path d="M-43 -157 Q10 -165 60 -156 L63 -145 Q19 -149 -43 -144Z" fill={trim}/>
    <path d="M12 -150 L22 -165 32 -150 22 -139Z" fill={gold}/>
    <path d="M-4 -192 Q-15 -218 -41 -202 Q-28 -233 -3 -218 Q8 -210 12 -192Z" fill={crimson}/>
    <ellipse cx="4" cy="-192" rx="12" ry="6" fill={gold}/>
    <path d="M-3 -136 L13 -131 M48 -136 L35 -132" strokeWidth="5"/>
    {[8,41].map(x => <g key={x}>
      <ellipse cx={x} cy="-121" rx="6.8" ry="9" fill="#38221e" stroke="none"/>
      <circle cx={x+2} cy="-124" r="2.7" fill="#fff4d8" stroke="none"/>
    </g>)}
    {captain && <path d="M-5 -108 Q12 -116 23 -109 Q33 -115 46 -107 Q40 -84 22 -77 Q0 -85 -5 -108Z" fill="#392e29"/>}
    <path d="M63 -5 L75 -224" strokeWidth="8"/>
    <path d="M63 -5 L75 -224" stroke="#be8747" strokeWidth="3"/>
    <path d="M75 -247 L66 -220 L75 -212 L84 -220Z" fill="#e6e9d9"/>
    <path d="M75 -215 Q65 -199 52 -199 Q67 -196 76 -201Z" fill={crimson}/>
    <circle cx="66" cy="-55" r="14" fill="#f5c6a0"/>
  </g>;
};

const Standard: React.FC<{frame: number; small: boolean}> = ({frame,small}) => {
  const swell = Math.sin(frame / 7) * 12;
  const edge = -154 + swell;
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d="M0 4 V-360" strokeWidth="11"/>
    <path d="M0 4 V-360" stroke="#bb8445" strokeWidth="5"/>
    <path d={`M0 -337 Q-63 ${-373+swell} ${edge} -328 L${edge-29} -337 L${edge+3} -299 L${edge-18} -270 L${edge+3} -241 L${edge-24} -207 Q-90 ${-252+swell} 0 -212Z`} fill={small ? jade : crimson}/>
    <path d={`M-9 -326 Q-72 ${-356+swell} ${edge+21} -320 L${edge+19} -237 Q-75 ${-257+swell} -9 -226Z`} stroke={gold} fill="none"/>
    <g transform={`translate(${-73+swell*.3} -283)`} stroke={light} fill="none" strokeLinecap="round">
      <circle r="35" strokeWidth="3"/>
      <path d="M-13 -14 H13 M-20 -3 H20 M1 -14 Q1 10 -18 17 M1 -2 Q6 12 18 17" strokeWidth="7"/>
    </g>
    <circle cy="-351" r="12" fill={gold}/>
  </g>;
};

const guardSymbols = (
  <>
    <defs>
      <g id="host-guard"><Guard captain={false}/></g>
      <g id="host-captain"><Guard captain/></g>
    </defs>
  </>
);

const cloudBank = (
  <>
    <path d="M-1060 699 V526 H-322 Q-258 519 -279 553 Q-293 571 -346 573 Q-310 604 -360 619 L-560 654Z"/>
    <path d="M-1070 566 H-564 Q-507 576 -486 636 Q-435 629 -413 671 Q-384 700 -430 714 Q-455 724 -513 714 Q-560 738 -685 736 L-1070 748Z"/>
    <path d="M-1010 719 Q-942 687 -885 716 Q-810 687 -762 710 Q-672 680 -604 707 Q-521 680 -457 696 Q-407 716 -361 699 Q-397 737 -526 728 Q-611 760 -770 741 L-1010 755Z" fill="#ffebc6"/>
    <path d="M-605 717 Q-550 693 -523 711 Q-502 729 -555 721 M-840 720 Q-802 701 -775 714" fill="none"/>
  </>
);

// Each wing looks inward. Irregular spacing keeps the leading row clear of the duel.
const ranks = [
  {start: 311, count: 10, step: 71, foot: 536, scale: .49, opacity: .56},
  {start: 367, count: 7, step: 101, foot: 604, scale: .71, opacity: .77},
  {start: 514, count: 4, step: 138, foot: 687, scale: .98, opacity: .95},
].map((row, r) => ({
  opacity: row.opacity,
  members: Array.from({length: row.count}, (_, i) => ({
    transform: `translate(${-row.start - i * row.step} ${row.foot + i * (r + 2)}) scale(${row.scale})`,
    href: r === 2 && i === 0 ? '#host-captain' : '#host-guard',
  })),
}));

export const HeavenlyHost: React.FC<{frame: number; hit: number; side?:'left'|'right'|'both'}> = ({frame, hit, side:wing='both'}) => (
  <g>
    {guardSymbols}
    {(wing==='both'?[-1,1]:[wing==='left'?-1:1]).map(side => <g key={side} transform={`translate(960 0) scale(${-side} 1)`}>
      {[349,571,820].map((offset,i) => (
        <g key={i} transform={`translate(${-offset} 541) scale(${[.69,.93,1.11][i]})`}>
          <Standard frame={frame+i*8+side} small={i===0}/>
        </g>
      ))}
      {/* Warm cloud banks anchor the floating ranks above the stone parapet. */}
      <g transform={`translate(${8*Math.sin(frame/19)} 0)`} stroke="#96613c" strokeWidth="3" fill="#ecd1a0">
        {cloudBank}
      </g>
      {ranks.map((row,r) => <g key={r} opacity={row.opacity}>
        {row.members.map(({transform, href},i) => {
          const t = frame-hit-i*1.4-r*1.5-(side===1?0:3);
          const recoil = interpolate(t,[0,5,11,24],[0,1,.65,0],clamp);
          const bob = 1.7*Math.sin(frame*.15+i*1.2+r);
          return <g key={i} transform={transform}>
            <ellipse rx="62" ry="10" fill="#50332a" opacity=".28"/>
            <use href={href}
              transform={`rotate(${-recoil*8}) scale(1 ${1+bob*.005-recoil*.04})`}/>
          </g>;
        })}
      </g>)}
    </g>)}
  </g>
);

const layerStyle: React.CSSProperties = {position:'absolute', inset:0, overflow:'visible'};

interface AccessoryConfig {
  kind: 'commander' | 'giant' | 'lotus' | 'cape-only';
  capeColor: string;
  trimColor: string;
  plateColor?: string;
}

const CHARACTER_ACCESSORIES: Partial<Record<CharacterSlug, AccessoryConfig>> = {
  'ly-thien-vuong': { kind: 'commander', capeColor: jade, trimColor: gold, plateColor: '#b06a26' },
  'cu-linh-than': { kind: 'giant', capeColor: crimson, trimColor: gold, plateColor: '#486780' },
  'na-tra': { kind: 'lotus', capeColor: '#d94a41', trimColor: '#ff9576' },
  'nhi-lang-than': { kind: 'cape-only', capeColor: '#365872', trimColor: gold },
  'vuong-linh-quan': { kind: 'cape-only', capeColor: '#8e2d26', trimColor: gold },
};

export const GeneralDress: React.FC<{
  slug: CharacterSlug;
  frame: number;
  layer: 'cape' | 'armor' | 'crown';
  /** Optional beatFrame when a real strike/shockwave occurs, triggering a wind gust */
  windImpulseAt?: number;
}> = ({ slug, frame, layer, windImpulseAt }) => {
  const cfg = CHARACTER_ACCESSORIES[slug];
  if (!cfg) return null;
  const commander = cfg.kind === 'commander';
  const giant = cfg.kind === 'giant';
  const lotus = cfg.kind === 'lotus';
  const capeOnly = cfg.kind === 'cape-only';
  if (capeOnly && layer !== 'cape') return null;

  const gust =
    windImpulseAt !== undefined
      ? interpolate(frame - windImpulseAt, [0, 8, 26], [0, 72, 0], clamp)
      : 0;
  const wind = 18 * Math.sin(frame * 0.14) + gust;
  const color = cfg.capeColor;
  const plate = cfg.plateColor ?? '#b06a26';
  return <svg width="984" height="1100" style={layerStyle} stroke={ink} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
    {layer==='cape' && (lotus ? <g>
      <path d={`M263 589 Q-3 600 125 789 Q187 887 ${42-wind*.24} 868 Q207 947 200 805 Q86 654 270 671Z`} fill="#d94a41"/>
      <path d="M216 619 Q72 651 121 748" stroke="#ff9576" fill="none"/>
    </g> : <g>
      <path d={`M310 580 Q207 517 160 676 Q122 825 ${52-wind} 886 Q83 961 309 928Z`} fill={color}/>
      <path d={`M${80-wind} 878 Q154 930 286 902 M215 664 Q184 791 ${127-wind*.44} 838`} stroke={cfg.trimColor} fill="none"/>
      <path d="M223 705 L210 911 268 909Z" fill="#271523" opacity=".23" stroke="none"/>
    </g>)}
    {layer==='armor' && (lotus ?
      <g transform="translate(430 683)" strokeWidth="6" fill="#f9cd61">
        <path d="M0 35 Q-42 34 -62 -7 Q-30 -10 -18 4 Q-19 -15 0 -45 Q19 -15 18 4 Q30 -10 62 -7 Q42 34 0 35Z"/>
        <path d="M0 23 Q-20 -2 0 -24 Q20 -2 0 23Z" fill="#cb4c3a" stroke="none"/>
      </g> : <>
        <path d="M302 567 Q181 531 147 679 Q213 719 318 650Z" fill={gold}/>
        <path d="M287 587 Q203 566 165 670 Q228 685 300 640Z" fill={plate}/>
        <path d="M173 651 Q209 595 264 617 Q249 662 221 642" stroke={light} fill="none"/>
        <path d="M277 673 L248 730 M317 667 L300 732 M277 831 L254 908 M512 830 L528 908" stroke={gold} fill="none"/>
        <path d="M243 913 H550 M250 743 H539" stroke={light} strokeWidth="9"/>
        <path d="M427 746 L461 778 427 811 393 778Z" fill={gold}/>
        <circle cx="427" cy="778" r="15" fill={color} strokeWidth="5"/>
      </>)}
    {layer==='crown' && giant && <>
      <path d={`M455 79 Q369 ${-38+wind*.24} 254 81 Q202 132 125 103 Q166 219 311 147 Q384 82 455 102Z`} fill={crimson}/>
      <path d="M160 137 Q234 159 308 103 Q362 60 409 85" stroke="#ee7c4c" fill="none"/>
      <path d="M263 246 Q331 169 456 156 Q552 159 635 242" stroke="#8a4e24" strokeWidth="11" fill="none"/>
      <path d="M302 248 Q401 227 627 246 M338 199 Q411 192 445 224" stroke={light} fill="none"/>
      <path d="M452 157 L476 141 526 210 492 266 446 224Z" fill={gold}/>
      <path d="M481 177 L504 213 487 238 465 214Z" fill={crimson}/>
      <path d="M230 321 Q249 274 315 278 L312 459 Q281 483 239 457Z" fill={plate}/>
      <circle cx="272" cy="370" r="32" fill={gold}/>
      <circle cx="272" cy="370" r="14" fill={crimson} strokeWidth="5"/>
    </>}
    {layer==='crown' && commander && <>
      <path d="M310 202 Q165 157 180 65 Q219 111 307 120 L370 176Z" fill={gold}/>
      <path d="M218 117 L316 175 M307 216 Q435 182 617 214" stroke={light} fill="none"/>
      <path d="M415 178 L457 120 500 177 457 237Z" fill={gold}/>
      <path d="M437 176 L457 146 477 176 457 204Z" fill={jade}/>
      <path d="M354 210 Q307 183 340 164 Q368 151 367 181 M548 205 Q591 178 564 163 Q540 150 535 176" stroke="#995226" fill="none"/>
    </>}
  </svg>;
};
