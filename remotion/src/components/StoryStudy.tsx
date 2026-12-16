import React from 'react';
import {interpolate} from 'remotion';
import {BODY_FONT, HEADING_FONT} from '../fonts';

const ink = '#312335';
const brass = '#edaf5b';
const bindings = ['#774039','#416065','#344760','#a06348','#62546a','#735039'];
const wood = '#593431';

const Landscape: React.FC = () => (
  <g stroke="none">
    <circle cx="22" cy="-55" r="53" fill="#e8854b"/>
    <path d="M-110 -36 L-65 -75 -14 -14 16 -42 62 -18 110 -63 V110 H-110Z" fill="#ad8061"/>
    <path d="M-110 -2 Q-55 13 -38 45 Q-5 -33 33 -12 Q55 -55 110 -7 V125 H-110Z" fill="#735365"/>
    <path d="M-110 78 Q-38 45 -8 74 Q72 26 110 45 V130 H-110Z" fill="#413447"/>
    <g fill="#37283a" transform="translate(39 3)">
      <path d="M-15 45 L-11 -33 H11 L15 45Z M-3 -76 H3 V-31 H-3Z"/>
      {[0,1,2,3].map(i=><path key={i} transform={`translate(0 ${-39+i*19}) scale(${.8+i*.15})`} d="M-25 3 Q-10 0 0 -12 Q11 0 25 3 Q0 10 -25 3Z"/>)}
    </g>
    <path d="M-86 -93 q10 -4 16 5 q6 -12 19 -10 M-21 -125 q8 -1 13 5 q4 -10 12 -10" fill="none" stroke="#654154" strokeWidth="4"/>
  </g>
);

const Bookcase: React.FC = () => (
  <g transform="translate(1540 -62)" stroke="#281d2b" strokeWidth="7">
    <rect width="490" height="1104" fill="#221d2d"/>
    {[0,1,2,3,4].map(row=><g key={row} transform={`translate(30 ${row*214})`}>
      {Array.from({length:10},(_,i)=>{
        const h=137+((i*31+row*53)%49);
        return <g key={i} transform={`translate(${i*43} ${194-h})`} strokeWidth="4">
          <rect width="42" height={h} rx="5" fill={bindings[(i+row*2)%bindings.length]}/>
          <path d={`M4 14 H37 M4 ${h-14} H37`} stroke="#d39858" opacity=".62"/>
          <rect x="11" y="30" width="20" height="68" fill="#c3a079" stroke="none"/>
          <path d="M17 44 l9 -4 M18 52 l7 -4 M19 63 l6 -4 M17 73 l9 -4" stroke="#60464a" strokeWidth="3"/>
        </g>;
      })}
      <rect x="-26" y="194" width="480" height="22" fill={wood}/>
      <path d="M-22 199 H445" stroke="#a76a48" strokeWidth="4"/>
    </g>)}
    <rect width="32" height="1100" fill={wood}/>
    <path d="M24 0V1100" stroke="#955d4b" strokeWidth="5"/>
    <rect width="482" height="1100" fill="#151933" opacity=".34" stroke="none"/>
  </g>
);

const MoonWindow:React.FC = () => (
  <g transform="translate(856 184)">
    <defs>
      <clipPath id="study-window"><circle r="347"/></clipPath>
      <linearGradient id="study-night" x2="0" y2="1">
        <stop stopColor="#151935"/><stop offset="1" stopColor="#516990"/>
      </linearGradient>
    </defs>
    <circle cy="14" r="396" fill="#301f31" opacity=".28"/>
    <circle r="387" fill="#55383c" stroke={ink} strokeWidth="13"/>
    <circle r="375" fill="none" stroke="#c28755" strokeWidth="4"/>
    <circle r="348" fill="url(#study-night)" stroke="#211c30" strokeWidth="14"/>
    <g clipPath="url(#study-window)">
      {Array.from({length:55},(_,i)=><circle key={i} cx={i*137%684-342} cy={i*i*19%414-190} r={1+i%3} fill="#fff4d0" opacity={.4+i%3*.2}/>)}
      <circle cx="-145" cy="-34" r="196" fill="url(#moonlight)"/>
      <path d="M-106 -129 A103 103 0 1 0 -47 27 A92 92 0 0 1 -106 -129" fill="#fff3d2"/>
      <path d="M-360 180 L-280 77 -177 168 -60 95 20 125 176 17 254 68 336 -10 388 337 H-360Z" fill="#343c62"/>
      <path d="M-360 229 L-290 136 -178 215 69 262 180 151 222 181 347 112 V357 H-360Z" fill="#242b4b"/>
      <g stroke="#282137" strokeWidth="16" fill="none" strokeLinecap="round">
        <path d="M-342 -122 Q-289 -75 -282 21 Q-266 166 -148 317 M-282 21 Q-313 95 -347 133 M146 -340 Q128 -173 248 -85 Q120 16 163 176 Q231 115 339 132 M248 -85 Q310 -38 363 -90"/>
        <path d="M-290 116 L-244 116 -244 71 -188 71 M245 119 V62 H308 V9 H350" strokeWidth="9"/>
      </g>
    </g>
  </g>
);

const Wall:React.FC = () => (
  <>
    <rect width="1920" height="1080" fill="url(#study-wall)"/>
    <path d="M0 882 H1920 V1080 H0Z" fill="#3a2833"/>
    <path d="M0 852 H1920 V885 H0Z" stroke={ink} strokeWidth="7" fill="#563b39"/>
    <path d="M0 0H148V866H0Z M1430 0 H1484 V863 H1430Z" fill="#482c33" stroke={ink} strokeWidth="8"/>
    <path d="M124 0V855 M1439 0V858" stroke="#aa6d47" strokeWidth="5"/>
    <MoonWindow/>
    <g transform="translate(313 347)" stroke={ink}>
      <path d="M-117 -224 L0 -307 117 -224" fill="none" strokeWidth="6"/>
      <rect x="-119" y="-225" width="238" height="478" fill="#8f5543" strokeWidth="6"/>
      <rect x="-102" y="-180" width="204" height="390" fill="#dfbc86" stroke="none"/>
      <g transform="scale(.91)"><Landscape/></g>
      <rect x="54" y="148" width="28" height="39" fill="#a13e35" stroke="none"/>
      {[-227,250].map(y=><rect key={y} x="-146" y={y} width="292" height="22" rx="7" fill="#784832" strokeWidth="6"/>)}
    </g>
    <Bookcase/>
    <rect width="1920" height="1080" fill="url(#study-shade)"/>
    <ellipse cx="1348" cy="610" rx="655" ry="704" fill="url(#study-lamp)" opacity=".66"/>
    <g stroke={ink} strokeWidth="12" fill={wood}>
      <path d="M692 816 L680 486 Q647 478 673 449 Q960 402 1247 449 Q1273 478 1240 486 L1228 816 H1180 L1192 497 Q960 462 728 497 L740 816Z"/>
      <path d="M778 786 L766 488 M1142 786 L1154 488" strokeWidth="28"/>
      <path d="M696 464 Q960 422 1224 464" stroke="#bd804e" strokeWidth="6" fill="none"/>
    </g>
  </>
);

const Candle:React.FC<{f:number}> = ({f}) => {
  const flutter=Math.sin(f*.42)*.055+Math.sin(f*.21)*.08;
  return <g transform="translate(1350 824)" stroke="#442533" strokeLinejoin="round" strokeWidth="6">
    <ellipse cx="26" cy="4" rx="119" ry="14" fill="#411f25" opacity=".5" stroke="none"/>
    <path d="M-80 0 Q-66 -23 -35 -30 L-17 -82 V-124 H17 V-82 L35 -30 Q66 -23 80 0Z" fill="url(#study-brass)"/>
    <ellipse cy="-80" rx="32" ry="28" fill="url(#study-brass)"/>
    <path d="M-76 -160 H76 Q52 -115 0 -118 Q-52 -115 -76 -160Z" fill="url(#study-brass)"/>
    <rect x="-82" y="-168" width="164" height="14" rx="6" fill="#efb862"/>
    <rect x="-30" y="-295" width="60" height="129" rx="7" fill="#c53d29"/>
    <path d="M-30 -281 Q-18 -270 -13 -255 Q-7 -233 -1 -257 Q2 -282 15 -269 Q30 -258 30 -286 V-294 H-30Z" stroke="none" fill="#ff9060"/>
    <path d="M0 -294 L-2 -315" strokeWidth="7"/>
    <circle cy="-329" r={242+flutter*105} fill="url(#study-lamp)" stroke="none"/>
    <g transform={`translate(0 -305) skewX(${flutter*66}) scale(1 ${1+flutter})`} stroke="none">
      <path d="M0 -93 Q8 -64 20 -44 Q36 -5 0 1 Q-28 -4 -21 -34Z" fill="#ff9f38"/>
      <path d="M3 -67 Q27 -3 0 0 Q-27 -4 3 -67" fill="#fffbd0"/>
    </g>
  </g>;
};

const Desk:React.FC<{f:number;bookOpacity:number}> = ({f,bookOpacity}) => (
  <g stroke="#362130" strokeLinejoin="round" strokeWidth="8">
    <path d="M258 918 H1662 V1080 H1588 V981 H332 V1080 H258Z" fill={wood}/>
    <path d="M320 927 L320 1036 Q396 1036 403 984 H1517 Q1524 1036 1600 1036 V927Z" fill="#724035"/>
    <path d="M300 769 H1620 L1734 906 H186Z" fill="url(#study-desk)"/>
    <path d="M186 906 H1734 V950 H186Z" fill="#754134"/>
    <path d="M193 914 H1727 M206 935 H1718" stroke="#c08951" strokeWidth="4"/>
    <path d="M347 787 H1207 M253 853 H1619 M748 880 H1657 M488 809 H907" stroke="#4c2826" strokeWidth="3" opacity=".34"/>
    <ellipse cx="1330" cy="808" rx="352" ry="104" fill="url(#study-lamp)" stroke="none" opacity=".59"/>
    <Candle f={f}/>
    <g transform="translate(380 821)" strokeWidth="5">
      {['#445675','#974634','#425b5c'].map((c,i)=><g key={i} transform={`translate(${i===1?16:0} ${-i*45})`}>
        <rect x="-95" y="-43" width="230" height="45" rx="6" fill={c}/>
        <rect x="-83" y="-33" width="191" height="25" fill="#e7bb84" strokeWidth="3"/>
        <path d="M-76 -20 H102" stroke="#ac764d" strokeWidth="3"/>
      </g>)}
    </g>
    <g transform="translate(608 817)" strokeWidth="6">
      <ellipse cy="3" rx="94" ry="13" fill="#512834" opacity=".6" stroke="none"/>
      {[-25,-10,9,22].map((a,i)=><g key={a} transform={`rotate(${a})`}>
        <path d={`M0 -64 V${-214-i*12}`} strokeWidth="14"/>
        <path d={`M0 -64 V${-208-i*12}`} stroke="#c38b51" strokeWidth="6"/>
      </g>)}
      <path d="M-50 -112 H50 L40 -81 C107 10 -110 10 -40 -81Z" fill="#448080"/>
      <path d="M-48 -94 H48 M-52 -48 Q0 -29 52 -48" stroke="#cebc87" fill="none"/>
    </g>
    <g transform="translate(958 827)" strokeWidth="5" opacity={bookOpacity}>
      <path d="M-199 55 L-153 -34 H165 L210 55 V72 H-199Z" fill="#26304d"/>
      <path d="M-191 55 H198 V67 H-191Z" fill="#e1bc83"/>
      <path d="M-199 52 L-153 -43 H165 L210 52Z" fill="#304772"/>
      <path d="M-160 38 L-133 -28 H141 L176 38Z" fill="none" stroke="#c7a068" strokeWidth="3"/>
      <ellipse rx="60" ry="24" fill="none" stroke={brass} strokeWidth="4"/>
      <path d="M-36 5 Q0 -27 36 4 L0 0Z" fill={brass} stroke="none"/>
      <path d="M60 58 L70 104 88 93 103 101 91 58Z" fill="#cb4230" strokeWidth="3"/>
    </g>
    <g transform="translate(960 976)">
      <rect x="-267" y="-45" width="534" height="98" rx="13" fill="#382637"/>
      <rect x="-253" y="-33" width="506" height="74" rx="8" fill="none" stroke={brass} strokeWidth="3"/>
      <text textAnchor="middle" y="20" fontFamily={HEADING_FONT} fontWeight="800" fontSize="51" stroke="none" fill="#ffe0a3">Coder Kể Chuyện</text>
    </g>
  </g>
);

export const StoryStudy: React.FC<React.PropsWithChildren<{frame:number;bookOpacity:number}>> = ({frame:f,bookOpacity,children}) => {
  const push=interpolate(f,[3,48,94,128],[1,1.058,1.058,1.085],{
    extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:t=>t*t*(3-2*t),
  });
  return <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{position:'absolute',inset:0}}>
    <defs>
      <linearGradient id="study-wall" x2="1" y2=".1"><stop stopColor="#474661"/><stop offset=".52" stopColor="#bb886b"/><stop offset="1" stopColor="#654051"/></linearGradient>
      <linearGradient id="study-desk"><stop stopColor="#67414b"/><stop offset=".45" stopColor="#aa6251"/><stop offset=".8" stopColor="#d8864e"/><stop offset="1" stopColor="#804734"/></linearGradient>
      <linearGradient id="study-brass"><stop stopColor="#825134"/><stop offset=".4" stopColor="#ffce70"/><stop offset="1" stopColor="#a25a29"/></linearGradient>
      <radialGradient id="moonlight"><stop stopColor="#ffeabe" stopOpacity=".44"/><stop offset="1" stopColor="#ffeabe" stopOpacity="0"/></radialGradient>
      <radialGradient id="study-lamp"><stop stopColor="#fff097"/><stop offset=".38" stopColor="#ffb04f" stopOpacity=".82"/><stop offset="1" stopColor="#ff8c31" stopOpacity="0"/></radialGradient>
      <radialGradient id="study-shade" r=".72"><stop offset=".36" stopColor="#10142c" stopOpacity="0"/><stop offset="1" stopColor="#10142c" stopOpacity=".65"/></radialGradient>
    </defs>
    <g transform={`translate(960 940) scale(${push}) translate(-960 -940)`}>
      <Wall/>
      {children}
      <Desk f={f} bookOpacity={bookOpacity}/>
      {Array.from({length:36},(_,i)=><circle key={i} cx={320+(i*421)%1240+Math.sin(f*.018+i)*19}
        cy={832-(i*193+f*(.3+i%3*.15))%820} r={1+i%3} fill="#ffe6a4" opacity={.23+.2*Math.sin(f*.07+i)}/>)}
    </g>
    <rect width="1920" height="1080" fill="url(#study-shade)" opacity=".63"/>
  </svg>;
};

export const FilmStrip:React.FC = () => <g>
  <rect x="-240" y="-334" width="480" height="668" rx="8" fill="#201e29" stroke="#b4865b" strokeWidth="6"/>
  {[-1,1].map(side=>Array.from({length:16},(_,i)=>
    <rect key={side*i+side} x={side*214-10} y={i*40-310} width="20" height="18" rx="3" fill="#ffdb90"/>))}
  <rect x="-188" y="-289" width="376" height="451" fill="#e9c58b"/>
  <g transform="translate(0 -60) scale(1.7)"><Landscape/></g>
  <text y="267" textAnchor="middle" fontFamily={BODY_FONT} fill="#ffe4af" fontSize="59" fontWeight="800">Phim 1986</text>
</g>;
