import React from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {BODY_FONT, HEADING_FONT} from '../fonts';
import {StoryStudy, FilmStrip} from './StoryStudy';
import manifest from '../data/audio-manifest.json';
import {getVoiceEnergy} from '../data/voice';

export const greeting = manifest.segments.find(s => s.index === 4)!;
const navy = '#101d38';
const peach = '#ffd6ad';
const edges = {extrapolateLeft:'clamp', extrapolateRight:'clamp'} as const;
const smooth = {...edges, easing:Easing.out(Easing.cubic)};

// Independent presenter illustration driven by real audio RMS envelope from 4.mp3 (and 5.mp3 during handoff).
const Presenter: React.FC<{frame:number}> = ({frame:f}) => {
  const seg4Energy = f < greeting.durationInFrames ? getVoiceEnergy(greeting.index, f) : null;
  const seg5Energy = f >= greeting.durationInFrames && f < greeting.durationInFrames + 30
    ? getVoiceEnergy(5, f - greeting.durationInFrames)
    : null;
  const energy = seg4Energy ?? seg5Energy;
  const speaking = energy !== null
    ? energy > 0.14
    : (f>=greeting.durationInFrames && f<greeting.durationInFrames+23) || [[1,24],[32,51],[57,88]].some(([a,b])=>f>=a && f<b);
  const mouth = energy !== null
    ? (energy > 0.12 ? 4 + energy * 26 * (0.75 + 0.25 * Math.abs(Math.sin(f * 0.72))) : 0)
    : (speaking ? 7+22*Math.abs(Math.sin(f*.68)) : 0);
  const blink = interpolate(f,[26,28,30,92,94,96],[1,.06,1,1,.06,1],edges);
  const wave = interpolate(f,[0,10,34,48],[0,1,1,0],smooth);
  const nod = Math.sin(f*.22)*(speaking?2.2:.65);
  return <g stroke={navy} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M-265 398 Q-265 203 -103 176 L96 176 Q256 186 274 406Z" fill="#ea5039"/>
    <path d="M-246 383 Q-215 232 -107 205 L-131 338 -135 398Z" fill="#be3133" stroke="none"/>
    <path d="M-137 185 Q-185 106 -92 103 H95 Q182 112 137 191 Q20 295 -137 185Z" fill="#c43632"/>
    <path d="M-60 94 L-57 167 Q-10 216 58 165 V88Z" fill={peach}/>
    <path d="M-58 119 H58 V154 Q-6 179 -58 145Z" fill="#e5a078" stroke="none"/>
    {[-1,1].map(i=><g key={i}>
      <circle cx={i*90} cy="233" r="10" fill="#672631"/>
      <path d={`M${i*90} 233 l${i*5} 92`} stroke="#ffeed8" strokeWidth="10"/>
    </g>)}
    <g transform={`rotate(${nod-3} 0 90) translate(0 ${Math.sin(f*.13)*4})`}>
      {[-1,1].map(i=><ellipse key={i} cx={i*167} cy="-21" rx="32" ry="41" fill="#ffbb94"/>)}
      <path d="M-167 -161 Q-152 -260 0 -251 Q158 -248 170 -146 L164 -4 Q151 132 0 140 Q-142 138 -164 11Z" fill={peach}/>
      <path d="M-150 -63 Q-145 100 26 130 Q-143 140 -158 7Z" fill="#f4b28f" stroke="none"/>
      <path d="M-171 -35 C-232 -212 -129 -301 21 -283 Q85 -278 143 -300 L130 -258 Q210 -210 172 -39 L141 -63 L128 -146 Q61 -141 32 -187 Q-9 -143 -54 -149 L-36 -180 Q-81 -148 -132 -147 L-138 -57Z" fill="#202f50"/>
      <path d="M-157 -177 Q-120 -262 19 -248 L90 -254 Q39 -217 -34 -220 Q-100 -220 -157 -177Z" fill="#36496e" stroke="none"/>
      {[-1,1].map(i=><g key={i} transform={`translate(${i*78} -38)`}>
        <path d={i===1?'M-20 -61 Q5 -80 32 -65':'M-32 -65 Q-8 -80 20 -61'} fill="none"/>
        <ellipse cy="57" rx="35" ry="13" fill="#f39482" opacity=".62" stroke="none"/>
        <rect x="-63" y="-44" width="126" height="94" rx="31" fill="#fffbee" fillOpacity=".55" strokeWidth="12"/>
        <path d="M-43 -16 L-28 -28 M-32 -10 L-11 -28" stroke="white" strokeWidth="6"/>
        <g transform={`scale(1 ${blink})`}>
          <ellipse cy="6" rx="14" ry="22" fill={navy} stroke="none"/>
          <circle cx="4" r="5" fill="white" stroke="none"/>
        </g>
      </g>)}
      <path d="M-15 -38 Q0 -48 15 -38 M-141 -44 L-166 -57 M141 -44 L166 -57" fill="none" strokeWidth="11"/>
      <path d="M-5 5 L-10 20 L3 22" fill="none" stroke="#cc8666" strokeWidth="6"/>
      <path d={`M-44 54 Q0 84 44 54 Q0 ${87+mouth*1.7} -44 54Z`} fill="#8b3639" strokeWidth="8"/>
    </g>
    <path transform="translate(155 265)" d="M-14 -11 L-27 0 L-14 11 M5 -17 L-5 17 M14 -11 L27 0 L14 11" stroke="#ffefd7" strokeWidth="6" fill="none"/>
    <g transform={`translate(-154 ${535-wave*237}) rotate(${-50+wave*(30+7*Math.sin(f*.46))}) scale(.83)`}>
      <rect x="-59" y="-210" width="120" height="281" rx="60" fill="#ef5339"/>
      <rect x="-59" y="-218" width="119" height="49" rx="15" fill="#c93731"/>
      <path d="M-42 -220 Q-77 -260 -72 -307 Q-63 -331 -47 -298 L-48 -353 Q-41 -382 -23 -357 L-14 -300 L-12 -373 Q1 -399 14 -366 L17 -305 L27 -351 Q43 -368 50 -344 L47 -278 Q88 -318 95 -284 Q80 -240 44 -220Z" fill={peach}/>
      <path d="M44 -274 Q12 -271 7 -250" fill="none" stroke="#d98c68" strokeWidth="6"/>
    </g>
  </g>;
};

const Study:React.FC<{frame:number}> = ({frame}) => (
  <StoryStudy frame={frame} bookOpacity={interpolate(frame,[greeting.durationInFrames,greeting.durationInFrames+4],[1,0],edges)}>
    <g transform="translate(960 491) scale(.88)" opacity={interpolate(frame,[greeting.durationInFrames+23,greeting.durationInFrames+33],[1,0],edges)}><Presenter frame={frame}/></g>
  </StoryStudy>
);

export const NarratorIntro: React.FC = () => {
  const f=useCurrentFrame();
  return <AbsoluteFill style={{overflow:'hidden',background:navy}}>
    <Audio src={staticFile(greeting.audioFile)}/>
    <Study frame={f}/>
  </AbsoluteFill>;
};

export const StudyLight:React.FC<{opacity:number}> = ({opacity}) => (
  <AbsoluteFill style={{background:'radial-gradient(ellipse at 70% 40%, #fffacd, #ffdfa2 56%, #edac69)',opacity}}/>
);

const SourceBook:React.FC = () => (
  <g>
      {[2,1,0].map(i=><g key={i} transform={`translate(${-i*22} ${i*9})`}>
        <rect x="-283" y="-368" width="566" height="736" rx="13" fill="#f2dfb6" stroke="#3e281d" strokeWidth="9"/>
        <rect x="-281" y="-383" width="565" height="729" rx="10" fill="#253956" stroke="#3e281d" strokeWidth="8"/>
      </g>)}
      <rect x="-245" y="-346" width="491" height="649" fill="none" stroke="#dbb374" strokeWidth="4"/>
      {[-280,-140,0,140,245].map(y=><path key={y} d={`M-288 ${y} h74`} stroke="#f3d192" strokeWidth="12"/>)}
      <text textAnchor="middle" x="9" y="-106" fontFamily={HEADING_FONT} fontWeight="800" fontSize="79" fill="#fff0cb">Tây Du Ký</text>
      <path d="M-151 -52 H167" stroke="#edba67" strokeWidth="4"/>
      <text textAnchor="middle" x="9" y="38" fontFamily={BODY_FONT} fontWeight="700" fontSize="48" fill="#f5d28a">Ngô Thừa Ân</text>
      <rect x="-101" y="118" width="219" height="80" rx="8" fill="#ae392b"/>
      <text textAnchor="middle" x="9" y="174" fontFamily={BODY_FONT} fontWeight="800" fontSize="42" fill="#fff0cb">100 HỒI</text>
  </g>
);

// Keep the same camera and candle phase across the cut between voice tracks 4 and 5.
export const StudySources: React.FC<{frame:number;duration:number}> = ({frame:f,duration}) => {
  const lift=interpolate(f,[0,31],[0,1],smooth);
  const focus=interpolate(f,[1,21],[0,1],edges);
  const share=interpolate(f,[120,149],[0,1],{...edges,easing:Easing.inOut(Easing.cubic)});
  const film=interpolate(f,[131,155],[0,1],smooth);
  const drift=interpolate(f,[31,120],[0,1],edges);
  const leave=interpolate(f,[duration-16,duration],[0,1],{...edges,easing:Easing.in(Easing.quad)});
  const bookX=960-367*share;
  const bookY=824-276*lift-14*drift;
  const width=.68+.32*lift+.04*drift-.1*share;
  const height=.15+.85*lift+.04*drift-.1*share;
  return <AbsoluteFill style={{background:navy,overflow:'hidden'}}>
    <AbsoluteFill style={{filter:`blur(${focus*10}px)`,opacity:1-focus*.48}}>
      <Study frame={greeting.durationInFrames+f}/>
    </AbsoluteFill>
    <svg width="1920" height="1080" style={{position:'absolute',inset:0,transformOrigin:'70% 40%',transform:`scale(${1+leave*.36})`}}>
      <defs>
        <radialGradient id="source-halo">
          <stop stopColor="#ffce70" stopOpacity=".76"/>
          <stop offset="1" stopColor="#ffaf32" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx={bookX} cy={bookY} rx="585" ry="589" fill="url(#source-halo)" opacity={interpolate(f,[0,8,28],[0,.64,.4],edges)}/>
      <g transform={`translate(${bookX} ${bookY}) rotate(${-4*lift}) scale(${width} ${height})`} opacity={Math.min(1,f/4)}>
        <SourceBook/>
      </g>
      {film>0 && <g transform={`translate(${1340+116*(1-film)} ${540+98*(1-film)}) rotate(${14-10*film}) scale(${film*1.06} 1.06)`} opacity={film}>
        <FilmStrip/>
      </g>}
    </svg>
    <StudyLight opacity={leave}/>
  </AbsoluteFill>;
};
