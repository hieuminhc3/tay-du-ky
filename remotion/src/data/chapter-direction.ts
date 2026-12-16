import type {ActorPlacement, SceneBeat, SceneDirection, StagePropSpec} from '../types';
import {atWord} from './storyboard-nang-cap';

const clash = ():StagePropSpec => ({type:'weapon-clash', x:960, y:860});

// Work on copies: the same shot definitions feed the full cut and each chapter.
export function directChapter(index:number, source:SceneDirection):SceneDirection {
  if (index < 5) return source;
  const beats:SceneBeat[] = (source.beats ?? [{at:0}]).map((beat,i) => {
    const actors = (beat.actors ?? source.actors).map(a=>({...a}));
    const props = [...(beat.props ?? source.props ?? [])];
    const cameraFocus = {...(beat.cameraFocus ?? source.cameraFocus)};
    const shot:SceneBeat = {...beat, actors, props, cameraFocus};
    const monkey = actors.find(a=>a.slug==='ton-ngo-khong');
    const split = beat.splitScreen === undefined ? source.splitScreen : beat.splitScreen;
    const adjust = (n:number, patch:Partial<ActorPlacement>) => {
      actors[n] = {...actors[n], ...patch};
    };

    if (actors.length >= 4) {
      for (const a of actors) a.scale = Math.min(a.scale ?? .8,.81);
    }
    if (index===18 && i===0) {
      // Introduce the commanders before the two individual encounters.
      adjust(2,{action:'guard',x:1460});
      adjust(1,{x:1020});
      shot.camera='static';
    }
    if (index===23) {
      adjust(0,{x:392});
      adjust(1,{x:862});
      adjust(2,{action:'guard',x:1250});
      adjust(3,{x:1595});
    }
    if (index===11 && i===2) {
      adjust(1,{action:'fly',y:875,toY:680});
      shot.camera='static';
    }
    if (index===35 && i===1) {
      adjust(0,{action:'fly',x:290,y:906,toX:1510,toY:570});
      shot.camera='static';
    }
    if (index===35 && i===3) {
      shot.props=props.map(p=>p.type==='pop-label'?{...p,x:1440,y:145,size:48}:p);
    }
    if (index===45 && i===0) {
      adjust(1,{action:'attack'});
      props.push(clash());
    }
    if (index===46 && i===0) {
      adjust(0,{action:'laugh'});
      adjust(1,{action:'hit',actionDelayFrames:24,vfx:'sweat'});
      props.push({type:'speed-lines',intensity:'mild',color:'crimson'});
    }
    if (index===51 && i!==3) {
      shot.props=props.filter(p=>p.type!=='pop-label');
      adjust(0,{hideProp:true,actionDelayFrames:36});
      if (i===1) {adjust(0,{x:696});adjust(1,{x:1290});}
      if (i===2) {adjust(0,{x:671});adjust(1,{x:1240});}
      shot.camera = i===1?'push-in':i===2?'close-up':i===4?'pull-back':'static';
      Object.assign(cameraFocus, i===1?{x:960,y:733,zoom:1.32}
        :i===2?{x:825,y:740,zoom:1.21}:{x:960,y:710,zoom:1.24});
    }
    if (index===57 && i===0) {
      adjust(3,{action:'guard',y:805});
    }
    if (index===57 && i===1) {
      shot.props=[];
      shot.actors=actors.slice(0,1);
    }
    if (index===61) shot.camera='static';
    if ((index===63 && i===1) || (index===81 && i===1)) props.push(clash());
    if (index===64) Object.assign(cameraFocus,{x:actors[0].x,y:720,zoom:1.48});
    if (index===72 && i===2 && monkey) {
      Object.assign(monkey,{x:1320,toX:942,action:'walk',flipX:true});
      shot.camera='static';
    }
    if (index===80 && split) {
      shot.splitScreen={
        ...split,
        left:{...split.left,actors:split.left.actors.map(a=>({...a,y:1022,scale:.75,action:'cower'}))},
        right:{...split.right,actors:split.right.actors.map(a=>({...a,y:950,scale:.98}))},
      };
    }
    if (index===86 && i===1) {
      // Keep the judge above the twins, outside the line of contact.
      adjust(1,{y:500,scale:.62,zIndex:2});
      shot.props=props.map(p=>p.type==='pop-label'?{...p,y:102,atFrame:27}:p);
    }
    if (props.some(p=>['weapon-clash','kim-cuong-trac','bat-quai-lo','buddha-palm','tam-muoi-fire'].includes(p.type))) {
      delete cameraFocus.shakeAt;
    }
    return shot;
  });

  if (index===5) {
    // Return to the road after the narrator finishes introducing the film.
    const walk=beats[0];
    beats[0]={at:0, actors:[], camera:'static', props:[{type:'source-book'}]};
    beats[1]={...walk, at:.64};
  }
  if (index===57) {
    beats[1].at=atWord(57,'Đường Tăng đã bị ăn thịt',0);
    beats.push({
      at:atWord(57,'cân đẩu',0),background:'tay-thien-linh-son',camera:'static',mood:'golden',
      actors:[{slug:'ton-ngo-khong',x:250,y:864,toX:1560,toY:550,scale:.8,action:'fly',expression:'buon'}],
      props:[{type:'can-dau-van',direction:'right'}],
    });
  }
  if (index===82) {
    const crying=beats[1];
    if (crying.actors) crying.actors[1]={...crying.actors[1],x:1120,scale:1.13};
    beats[1]={at:crying.at,overlay:null,background:'cong-nam-thien-mon',camera:'static',
      actors:[{slug:'ton-ngo-khong',x:960,y:950,scale:.94,action:'guard',hideHeadband:true,expression:'gian'}],
      props:[{type:'heavenly-army',side:'both'}]};
    beats.push({...crying,at:atWord(82,'hơn là những đoạn',.04),overlay:null});
  }
  return {...source,beats};
}
