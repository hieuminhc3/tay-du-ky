import type {ImpactEvent} from './Choreography';
import {HeavenlyHost} from './HeavenlyHost';
import {StorybookCloud} from './ChapterVisuals';
import React from 'react';
import {interpolate} from 'remotion';
import {flight,openingHits,type OpeningCue} from './Opening';

const fade={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;

export const OpeningFx:React.FC<{cue:OpeningCue;frame:number}>=({cue,frame:f})=>{
  const {segment,beat,length}=cue;
  const army=segment===1 && beat<2;
  const aura=segment===1 && beat===3;
  const flying=segment===2 && beat===1;
  const hits=openingHits(segment,beat);
  if(!army&&!aura&&!flying&&!hits.length)return null;
  const {x,y}=flight(f,length);
  return <>
    <svg width="1920" height="1080" style={{position:'absolute',inset:0,zIndex:9}}>
      {army && <HeavenlyHost frame={f} hit={hits[0].frame}/>}
      {aura && <g transform={`translate(977 566) scale(${interpolate(f,[0,18,45],[.76,1,1.04],fade)})`}>
        <defs><radialGradient id="opening-halo"><stop stopColor="#fff7b4"/><stop offset=".72" stopColor="#ffe197" stopOpacity=".6"/><stop offset="1" stopColor="#ffcb5e" stopOpacity="0"/></radialGradient></defs>
        <circle r="395" fill="url(#opening-halo)"/>
        <circle r="210" fill="none" stroke="#a6682a" strokeWidth="12"/>
        <circle r="210" fill="none" stroke="#fffaaf" strokeWidth="7"/>
        <circle r="226" fill="none" stroke="#fff5ba" strokeWidth="3"/>
        <g transform={`rotate(${f*.35})`}>
          {Array.from({length:36},(_,i)=><path key={i} transform={`rotate(${i*10})`} d={i%3?'M0 -242v-23':'M0 -242v-62'} stroke="#fff5bf" strokeWidth="5" strokeLinecap="round"/>)}
        </g>
      </g>}
      {flying && <g opacity={interpolate(f,[length-5,length-1],[1,0],fade)}>
        {Array.from({length:7},(_,i)=>{
          const past=flight(Math.max(0,f-(i+1)*2.1),length);
          const r=23-i*2.5;
          return <g key={i} transform={`translate(${past.x-116-i*28} ${past.y+30})`} opacity={.9-.11*i}>
            <path d={`M${-r*1.4},4 C${-r*1.6},${-r*.8} ${-r*.4},${-r*1.2} ${r*.2},${-r*.5} C${r*.9},${-r} ${r*1.6},${-r*.2} ${r*1.1},${r*.5} C${r*.5},${r*.9} ${-r*.8},${r*.9} ${-r*1.4},4 Z`} fill="#FBF1D2" stroke="#4D3B2E" strokeWidth={Math.max(2.5,4.5-i*.4)}/>
          </g>;
        })}
        <StorybookCloud x={x} y={y+30} scale={1.0}/>
      </g>}
    </svg>
    <ContactSparks hits={hits} frame={f}/>
  </>;
};

export const ContactSparks:React.FC<{hits:ImpactEvent[];frame:number}>=({hits,frame:f})=><>
    {hits.map(h=>{
      const t=f-h.frame;
      if(t<0||t>=10)return null;
      const strength=h.strong?1:.78;
      return <svg key={h.frame} width="1920" height="1080" style={{position:'absolute',inset:0,zIndex:26}}>
        <g transform={`translate(${h.x} ${h.y}) scale(${strength})`} opacity={1-(t/10)**2}>
          {Array.from({length:11},(_,i)=><path key={i} transform={`rotate(${i*32.73}) translate(0 ${-36-t*(7+i%4*2)})`} d="M-4 0L0 -38 4 0Z" fill="#ffdc72"/>)}
          <path transform={`scale(${interpolate(t,[0,2,9],[.68,1,.08],fade)})`} d="M0 -103 L14 -19 102 0 15 16 0 95 -14 18 -100 0 -14 -13Z" fill="#fffdf3" stroke="#ffc947" strokeWidth="5"/>
        </g>
      </svg>;
    })}
</>;
