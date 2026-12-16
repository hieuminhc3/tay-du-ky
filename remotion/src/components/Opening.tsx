import React from 'react';
import {Easing, interpolate} from 'remotion';
import type {CharacterSlug, SceneDirection} from '../types';
import type {ImpactEvent, SfxEvent} from './Choreography';

export type OpeningCue = {segment: number; beat: number; length: number};
const ease = {extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.inOut(Easing.quad)} as const;
const ramp = (f:number,a:number,b:number) => interpolate(f,[a,b],[0,1],ease);
export const flight = (f:number,n:number) => ({
  x: interpolate(f,[0,n-1],[-135,640],{...ease,easing:Easing.out(Easing.quad)}),
  y: interpolate(f,[0,n*.42,n-1],[710,485,935],ease),
});
const counter = 88;

// Contact coordinates in stage space, before camera transform.
export function openingHits(segment:number,beat:number):ImpactEvent[] {
  if(segment===1 && beat===0) return [{frame:16,x:1046,y:864,strong:true}];
  if(segment===1 && beat===1) return [{frame:16,x:1204,y:859,strong:false}];
  if(segment===2 && beat===6) return [
    {frame:16,x:1046,y:872,strong:false},
    {frame:counter,x:765,y:835,strong:true},
  ];
  return [];
}

export function openingAudio(segment:number,direction:SceneDirection,dur:number){
  const events:SfxEvent[]=[];
  const add=(frame:number,sound:string,volume:number,lengthFrames=35)=>{
    events.push({frame,sound,volume,lengthFrames:Math.min(lengthFrames,dur-frame)});
  };
  (direction.beats??[{at:0,props:direction.props}]).forEach((beat,i)=>{
    const start=Math.floor(beat.at*dur);
    for(const impact of openingHits(segment,i)){
      const f=start+impact.frame;
      add(f-7,'swish',.31,9);
      add(f,'clash',impact.strong?.33:.22);
      add(f,'hit',.26,11);
    }
    for(const p of beat.props??[]) if(p.type==='pop-label') add(start+(p.atFrame??0),'pop',.24,6);
    if(segment===1){
      if(i<2) add(start,'drum',.32,27);
      if(i===2) add(start+36,'whoosh',.28,17);
      if(i===3) add(start,'sparkle',.24,44);
    }
    if(segment===2){
      if(i===1) add(start,'cloud-fly',.3,39);
      if(i>=2 && i<=5) add(start,'swish',.12,9);
    }
  });
  if(segment===4) add(6,'boing',.17,18);
  return events;
}

export function openingCamera({segment,beat,length}:OpeningCue,f:number){
  if(segment===1 && beat===1) return {zoom:1.04,x:0,y:0};
  if(segment===2){
    if(beat===0) return {zoom:1.13,x:78-156*ramp(f,3,length-4),y:0};
    if(beat===1) return {zoom:1,x:0,y:0};
    if(beat<6) return {zoom:beat===5?1.28:1.08,x:0,y:0};
  }
  if(segment===3){
    // Crop around Wukong's eyes instead of simply zooming at his feet.
    if(f<46) return {zoom:1.06,x:0,y:0};
    const zoom=2.22+.14*ramp(f,46,78);
    return {zoom,x:788-735*zoom,y:500-774*zoom,origin:true};
  }
  return null;
}

type Pose={bodyScaleY:number;bodyRotate:number;jumpY:number;handRotate:number;lungeX:number;flash:number};
export function directPose(c:OpeningCue,slug:CharacterSlug,f:number,m:Pose){
  const key=(frames:number[],values:number[])=>interpolate(f,frames,values,ease);
  // Leave enough space between the two heads during the hold.
  if(slug==='ton-ngo-khong' && ((c.segment===1 && c.beat<2)||(c.segment===2 && c.beat===6))){
    m.lungeX *= .54;
    m.handRotate -= key([10,16,22,38],[0,6,6,0]);
  }
  if(c.segment===1){
    if(slug==='na-tra'){
      m.bodyRotate=-62+Math.sin(f*.16)*1.6;
      m.bodyScaleY=.91;
      m.lungeX=136;
      m.jumpY=-36;
    }
    if(slug==='cu-linh-than'||slug==='ly-thien-vuong'){
      const p=key([0,18,25,39,57],[0,0,1,1,.42]);
      m.lungeX=-p*129;
      m.bodyRotate=-p*29;
      m.handRotate=-p*36;
      m.bodyScaleY=1-.1*p;
      m.flash=key([15,16,21],[0,.55,0]);
      m.jumpY=key([18,22,26],[0,-50,0]);
    }
    if(slug==='ngoc-hoang'){
      const p=key([6,18,46,64],[0,1,1,.18]);
      m.bodyRotate+=p*6;
      m.handRotate+=p*67;
    }
    if(slug==='vuong-linh-quan'){
      m.lungeX=key([24,34,63],[0,-42,940]);
      m.bodyRotate=key([2,15,25,40],[0,-13,0,18]);
      m.jumpY=key([32,53,70],[0,-295,-390]);
    }
  }
  if(c.segment===2){
    if(c.beat===1){
      const {x,y}=flight(f,c.length);
      m.lungeX=x-280;
      m.jumpY=(y-650)/.74;
      m.bodyRotate=key([0,10,16,26],[8,16,-12,0]);
    }
    if(c.beat>=2 && c.beat<=5 && slug==='ton-ngo-khong'){
      const bow=ramp(f,0,6);
      m.bodyRotate=1+bow*[9,16,7,12][c.beat-2];
      m.bodyScaleY=1-.046*bow+(c.beat===5?.022*Math.sin(f*.85):0);
    }
    if(c.beat===6){
      if(slug==='gau-den'){
        const t=[0,15,19,27,43,67,80,counter,92,108,120];
        m.lungeX=key(t,[0,0,0,-32,0,43,9,67,67,36,32]);
        m.bodyRotate=key(t,[0,0,0,-9,0,6,-12,15,15,6,4]);
        m.handRotate=key(t,[3,0,0,-11,2,12,-40,47,47,9,6]);
        m.jumpY=key([80,85,88],[0,-29,0]);
      }else if(f>=44){
        const t=[44,67,80,88,91,99,111,120];
        m.lungeX=key(t,[0,-54,-54,-54,-54,-230,-202,-202]);
        m.bodyRotate=key(t,[2,-6,1,3,3,-25,-13,-12]);
        m.handRotate=key(t,[8,17,5,2,2,-42,-23,-21]);
        m.jumpY=key([91,95,100],[0,-62,0]);
        m.flash=key([87,88,93],[0,.6,0]);
        m.bodyScaleY=key([88,99,111],[1,.89,.96]);
      }
    }
  }

  return m;
}

export const seat=(f:number)=>ramp(f,10,25);
const svgStyle:React.CSSProperties={position:'absolute',inset:0,overflow:'visible'};
export const GestureDetails:React.FC<{
  seated:boolean;
  clasped:boolean;
  claspOpacity?:number;
  pointing?:boolean;
  frame:number;
  slug:CharacterSlug;
}>=({seated,clasped,claspOpacity=1,pointing=false,frame:f,slug})=>{
  const ink='#4d3024', skin='#ffe3d7';
  if(slug==='ngoc-hoang' && pointing){
    const p=ramp(f,7,16)*(1-ramp(f,47,63));
    if(p<=0.01) return null;
    return <svg width="984" height="1100" style={svgStyle}>
      <g transform={`translate(646 774) scale(${p})`} stroke={ink} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
        {/* Imperial crimson & gold cuff tucked neatly behind the floating chibi palm */}
        <path d="M-46,-42 L48,-36 C58,-14 58,18 48,40 L-44,46 C-56,16 -56,-14 -46,-42 Z" fill="#B83B2A"/>
        <path d="M26,-37 L48,-35 C58,-14 58,16 48,39 L26,41 C34,16 34,-14 26,-37 Z" fill="#EBBF52"/>
        {/* Clean chibi pointing hand extending rightward */}
        <path d="M54,-24 H136 C154,-24 154,-2 136,-2 H102 C114,4 112,26 88,28 H54 C46,12 46,-10 54,-24 Z" fill={skin}/>
      </g>
    </svg>;
  }
  if(slug!=='ton-ngo-khong')return null;
  if(clasped && claspOpacity>0.01) return <svg width="984" height="1100" style={{...svgStyle, opacity:claspOpacity}}>
    <g transform={`translate(555 712) scale(${0.85+0.15*claspOpacity})`} stroke={ink} strokeWidth="7.5" strokeLinejoin="round">
      {/* Subtle sleeve cuffs framing respectful clasped palms */}
      <path d="M-28,22 L-4,80 L48,80 L68,22 Z" fill="#C94534"/>
      <path d="M-18,32 H56" stroke="#F0C254" strokeWidth="6"/>
      <ellipse cx="38" cy="2" rx="34" ry="64" transform="rotate(-14 38 2)" fill="#F5D3C4"/>
      <ellipse cx="4" cy="0" rx="34" ry="66" transform="rotate(14 4 0)" fill={skin}/>
      <path d="M18,-36 Q24,-6 18,28" fill="none" stroke={ink} strokeWidth="5" opacity="0.65"/>
    </g>
  </svg>;
  if(!seated) return null;
  const s=seat(f);
  return <svg width="984" height="1100" style={svgStyle}>
    <g transform={`translate(402 982) scale(${s})`} stroke={ink} strokeWidth="9" strokeLinejoin="round">
      <path d="M-148 -43 Q-214 -223 -99 -229 Q-34 -230 42 -131 Q139 -259 210 -194 Q272 -137 191 -51 L60 14 H-70 Z" fill="#b0392a"/>
      <path d="M-154 -118 Q-85 -118 141 -37 L90 14 Q-213 -2 -154 -118Z" fill="#efbf54"/>
      <path d="M220 -110 Q181 -133 13 -52 L-71 -17 Q-42 22 38 8 Q243 -9 220 -110Z" fill="#efbf54"/>
      <path d="M-96 -52 Q-181 -43 -161 -9 Q-117 15 -49 -3Z M121 -45 Q206 -40 184 -4 Q148 8 87 4Z" fill="#664331"/>
      {[-1,1].map(i=><circle key={i} cx={i*129} cy="-141" r="49" fill={skin}/>)}
    </g>
  </svg>;
};

export const SingleTear:React.FC<{f:number}>=({f})=>{
  const p=ramp(f,50,80);
  return <svg width="984" height="1100" style={svgStyle}>
    <g opacity={ramp(f,49,57)*(1-ramp(f,74,81))} transform={`translate(435 ${425+185*p*p}) scale(${.5+.5*ramp(f,48,59)})`}>
      <path d="M0 0 Q-46 64 0 65 Q46 64 0 0Z" fill="#a6dbef" stroke="#533932" strokeWidth="5"/>
      <ellipse cx="-8" cy="42" rx="5" ry="9" fill="white"/>
    </g>
  </svg>;
};
