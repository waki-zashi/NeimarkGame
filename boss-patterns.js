'use strict';

const roofBossCombat=(()=>{
  const State=Object.freeze({IDLE:'IDLE',TELEGRAPH:'TELEGRAPH',ATTACK:'ATTACK',COOLDOWN:'COOLDOWN'});
  const field={left:35,right:925,top:142,bottom:502};
  const palette={scan:'#ff6959',spiral:'#6ef6ee',ping:'#ef9dff',blocks:'#ffd17c',core:'#ff8475',...roofBossFeatures.palette};
  const tau=Math.PI*2;
  const limit=(v,min,max)=>Math.max(min,Math.min(v,max));
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const polar=(origin,a,r)=>({x:origin.x+Math.cos(a)*r,y:origin.y+Math.sin(a)*r});
  const dot=(point,r,kind)=>({...point,r,kind,shape:'dot'});
  const box=(x,y,w,h,kind)=>({x,y,w,h,kind,shape:'box'});
  const ring=(point,r,thickness,kind)=>({...point,r,thickness,kind,shape:'ring'});
  const order=['scan','eye','blocks','vortex','ping','spiral','pincer','burrow','core'];
  function nextPattern(combat,boss){
    const cycle=combat.next++;
    if(difficulty!==difficultyModes.hard)return order[cycle%order.length];
    if(boss.hp<=boss.max/2&&!combat.enraged){
      combat.enraged=true;
      combat.deck=['armor','spiral','eye','core'];
    }
    if(!combat.deck&&cycle<order.length)return order[cycle];
    if(!combat.deck?.length){
      combat.deck=[...order];
      for(let i=combat.deck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [combat.deck[i],combat.deck[j]]=[combat.deck[j],combat.deck[i]];
      }
      if(combat.deck[0]===boss.move)combat.deck.push(combat.deck.shift());
    }
    return combat.deck.shift();
  }
  function sawGap(wave){
    return {start:[2,4,2][wave],rows:wave===1&&difficulty===difficultyModes.easy?3:2};
  }
  const scanOffsets=[0,.54,1.08], scanHold=.36;
  const spiralOffsets=[0,.34,.72], spiralSpeed=[242,264,248];
  const coreTimes=[0,.49,.98,1.51];
  const impact={scan:4,spiral:3,ping:5,blocks:4,core:7,vortex:5,eye:5,web:3,cassette:5,armor:6,burrow:9,pincer:7};
  const patterns={
    scan:{name:'Сканирование крыши',prep:1.12,active:1.48,rest:.68,
      cue:'robot-rush',beats:scanOffsets,setup:({target})=>{
        return {lanes:target.x<480?[2,0,1]:[0,2,1]};
      },shapes:scanShapes},
    spiral:{name:'Фаервол-водоворот',prep:1.05,active:3.25,rest:.72,quietAfter:.43,
      cue:'robot-ring',beats:spiralOffsets.slice(0,2),setup:({target,origin})=>({heading:angle(origin,target)}),shapes:spiralShapes},
    ping:{name:'Ротор ядра',prep:1.26,active:3.9,rest:.84,cue:'robot-pulse',
      beats:[0,1.3,2.6],setup:({target})=>({heading:angle({x:480,y:320},target)}),shapes:rotorShapes},
    blocks:{name:'Рельсовые пилы',prep:1.12,active:4.7,rest:.78,cue:'robot-cross',
      beats:[0,1.2,2.4],setup:({target})=>({side:target.x>480?1:-1}),shapes:sawShapes},
    core:{name:'Перегрев ядра',prep:1.25,active:3.33,rest:1.12,quietAfter:1.6,
      cue:'robot-slam',beats:coreTimes,setup:({target,origin})=>({heading:angle(origin,target)}),shapes:coreShapes},
    vortex:{name:'Вихрь отрывных лап',prep:1.55,rest:1.04,cue:'robot-vortex',beats:[0],setup:()=>({})},
    ...roofBossFeatures.patterns
  };

  function scanStrip(lane){
    const width=(field.right-field.left)/3;
    const inset=difficulty===difficultyModes.hard?4:10;
    return box(field.left+lane*width+inset,field.top,width-2*inset,field.bottom-field.top,'scan');
  }
  function scanShapes(run,t){
    return run.lanes.flatMap((lane,i)=>t>=scanOffsets[i]&&t<scanOffsets[i]+scanHold?[scanStrip(lane)]:[]);
  }
  function spiralShapes(run,t){
    const shapes=[];
    for(let i=0;i<(run.enraged?3:2);i++){
      const age=t-spiralOffsets[i];
      if(age<0)continue;
      const r=36+age*spiralSpeed[i],sign=i%2===0?1:-1;
      const rotation=run.heading+sign*(age*1.03+.63*i);
      // Three consecutive slots are empty on both sides of each 18-port ring.
      for(let slot=0;slot<18;slot++){
        if(slot%9<3)continue;
        const position=polar(run.origin,rotation+slot*tau/18,r);
        if(inField(position,12))shapes.push({...dot(position,10,'spiral'),stream:i,angle:rotation+slot*tau/18});
      }
    }
    return shapes;
  }
  const hub={x:480,y:320};
  function rotorShapes(run,t){
    const shapes=[];
    const turn=t*(difficulty===difficultyModes.easy?.83:1.12)-.13*Math.sin(t*3);
    for(let i=0;i<4;i++){
      const a=run.heading+turn+i*tau/4;
      const start=polar(hub,a,36),end=polar(hub,a,510);
      shapes.push({...start,b:end,shape:'cable',kind:'ping',r:7});
      shapes.push(dot(polar(hub,a,145+66*Math.sin(t*3+i)),18,'ping'));
    }
    shapes.push(dot(hub,36,'ping'));
    return shapes;
  }
  function sawShapes(run,t){
    const shapes=[];
    for(let wave=0;wave<3;wave++){
      const age=t-wave*1.2;
      if(age<0||age>2.3)continue;
      const x=480+run.side*(age*420-483);
      const gap=sawGap(wave);
      for(let row=0;row<8;row++){
        if(row>=gap.start&&row<gap.start+gap.rows)continue;
        shapes.push(dot({x,y:159+row*47},24,'blocks'));
      }
    }
    return shapes;
  }

  // Pre-render the steel teeth, inner bearings and pulsing lens on a pixel grid.
  const cutters=new Map();
  function drawCutter(c,s,t){
    const phase=Math.floor(t*24)%8;
    const key=s.kind+phase;
    if(!cutters.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=32;
      const g=tile.getContext('2d'),light=palette[s.kind];
      for(let y=0;y<32;y++)for(let x=0;x<32;x++){
        const dx=x-15.5,dy=y-15.5,r=Math.hypot(dx,dy);
        const a=Math.atan2(dy,dx)+phase*tau/80;
        const tooth=(a*10/tau+6)%1;
        if(r>16)continue;
        let color=light+'65';
        if(r<12+tooth*4)color=tooth>.76?'#fff5dc':light;
        if(r<11)color='#221d38';
        if(r<9)color=Math.cos(a*5)>.15?'#8390ae':'#464561';
        if(r<6)color='#151326';
        if(r<4)color=light;
        if(r<2)color='#fffce7';
        g.fillStyle=color;g.fillRect(x,y,1,1);
      }
      cutters.set(key,tile);
    }
    c.drawImage(cutters.get(key),Math.round(s.x-s.r),Math.round(s.y-s.r),s.r*2,s.r*2);
  }

  function coreShapes(run,t){
    const shapes=[];
    for(const start of [coreTimes[0],coreTimes[2]]){
      const age=t-start;
      if(age>=0&&age<1.24)shapes.push(ring(run.origin,28+age*262,14,'core'));
    }
    for(const [i,start] of [coreTimes[1],coreTimes[3]].entries()){
      const age=t-start;
      if(age<0)continue;
      for(let ray=-3;ray<=3;ray++){
        const heading=run.heading+i*.24+ray*.22;
        const position=polar(run.origin,heading,42+age*299);
        if(inField(position,14))shapes.push({...dot(position,12,'core'),angle:heading});
      }
    }
    return shapes;
  }
  function inField(p,margin=0){
    return p.x>=field.left-margin&&p.x<=field.right+margin&&p.y>=field.top-margin&&p.y<=field.bottom+margin;
  }
  function overlaps(shape,p){
    if(!inField(p))return false;
    if(shape.shape==='box')return p.x>=shape.x&&p.x<=shape.x+shape.w&&p.y>=shape.y&&p.y<=shape.y+shape.h;
    if(shape.shape==='cable'){
      const dx=shape.b.x-shape.x,dy=shape.b.y-shape.y;
      const t=limit(((p.x-shape.x)*dx+(p.y-shape.y)*dy)/(dx*dx+dy*dy||1),0,1);
      return Math.hypot(p.x-shape.x-t*dx,p.y-shape.y-t*dy)<=shape.r;
    }
    if(shape.ry)return Math.hypot((p.x-shape.x)/shape.r,(p.y-shape.y)/shape.ry)<=1;
    const distance=Math.hypot(p.x-shape.x,p.y-shape.y);
    return shape.shape==='ring'?Math.abs(distance-shape.r)<=shape.thickness/2:distance<=shape.r;
  }

  function create(){return {state:State.IDLE,age:0,next:0,run:null,hazards:[]};}
  function change(combat,state){
    combat.state=state;
    combat.age=0;
    combat.hazards=[];
  }
  function update(boss,dt,api){
    const combat=boss.roofCombat??=create();
    if(difficulty===difficultyModes.hard)dt*=1.22;
    const before=combat.age;
    combat.age+=dt;
    if(combat.state===State.IDLE){
      if(combat.age<.22||Math.hypot(boss.x-api.player.x,boss.y-api.player.y)>460){
        api.walk(boss,dt);
        return;
      }
      const cycle=combat.next,key=nextPattern(combat,boss),base=patterns[key];
      const spec={...base,prep:base.prep*difficulty.warning,rest:base.rest*difficulty.bossRecovery};
      const origin={x:boss.x,y:boss.y},target={x:api.player.x,y:api.player.y};
      const timing=difficulty===difficultyModes.hard&&boss.hp<=boss.max/2?.88:1;
      if(key==='spiral'&&combat.enraged)spec.beats=spiralOffsets;
      if(key==='core'||key==='burrow')spec.rest=Math.max(spec.rest,1.2*(difficulty===difficultyModes.hard?1.22:1));
      combat.run={key,spec,origin,target,timing,enraged:combat.enraged,...spec.setup({origin,target,cycle})};
      boss.move=key;
      boss.phase='warn';boss.time=spec.prep*timing;
      api.cue('robot-warn',.38);
      change(combat,State.TELEGRAPH);
      if(key==='eye')placeEyeMount(boss);
      return;
    }
    const run=combat.run,{spec}=run,t=combat.age/run.timing,previous=before/run.timing;
    if(combat.state===State.TELEGRAPH){
      boss.time=Math.max(0,(spec.prep-t)*run.timing);
      if(run.key==='burrow'){
        const progress=limit(t/spec.prep,0,1);
        const ease=progress*progress*(3-2*progress);
        boss.x=run.origin.x+(api.breach.x-run.origin.x)*ease;
        boss.y=run.origin.y+(api.breach.y-run.origin.y)*ease;
      }
      if(run.key==='eye')placeEyeMount(boss);
      if(t<spec.prep)return;
      change(combat,State.ATTACK);
      boss.phase=run.key==='vortex'?'vortex':'pattern';
      if(run.key==='burrow')boss.submerged=true;
      if(run.key==='eye')placeEyeMount(boss);
      if(run.key==='vortex')api.launchClaws(boss);
      api.cue(spec.cue,.57);
      api.impact(impact[run.key]);
      return;
    }
    if(combat.state===State.ATTACK){
      if(run.key==='vortex'){
        if(!api.tickClaws(boss,dt/run.timing))return;
      }else if(t<spec.active){
        if(run.key==='eye'&&t>.37&&t<2.33){
          const dx=api.player.x-run.target.x,dy=api.player.y-run.target.y;
          const follow=Math.min(1,dt*125/(Math.hypot(dx,dy)||1));
          run.target.x+=dx*follow;run.target.y+=dy*follow;
        }
        roofBossFeatures.track(run,t,api.player);
        const mode=roofBossFeatures.mode(run,t);
        if(boss.submerged&&!mode.submerged){
          const exit=run.spots.at(-1);
          boss.x=exit.x;boss.y=exit.y;
        }
        boss.submerged=mode.submerged;boss.armorExposed=mode.exposed;
        if(run.key==='eye')placeEyeMount(boss);
        combat.hazards=spec.shapes(run,t);
        if(spec.beats.some(beat=>beat>0&&previous<beat&&beat<=t)){
          api.cue(spec.cue,.43);
          api.impact(impact[run.key]);
        }
        if(combat.hazards.length||t<(spec.quietAfter??spec.active)){
          const contact=combat.hazards.find(shape=>overlaps(shape,api.player));
          if(contact)api.hurt(contact);
          return;
        }
      }
      boss.submerged=false;
      boss.armorExposed=run.key==='core'||run.key==='burrow';
      boss.phase='rest';boss.time=spec.rest;
      change(combat,State.COOLDOWN);
      if(run.key==='core')api.cue('robot-servo',.39);
      return;
    }
    if(combat.age>=spec.rest){
      boss.armorExposed=false;
      boss.phase='hunt';boss.animationAge=0;
      change(combat,State.IDLE);
    }
  }

  function clipField(c){
    c.beginPath();c.rect(field.left,field.top,field.right-field.left,field.bottom-field.top);c.clip();
  }
  function circle(c,x,y,r){
    c.beginPath();c.arc(x,y,r,0,tau);
  }
  function strokeRing(c,p,r,color,width=2){
    circle(c,p.x,p.y,r);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function blockGlyph(c,x,y,r,color){
    c.fillStyle=color;
    c.fillRect(Math.round(x-r),Math.round(y-r*.55),r*2,r*1.1);
    c.fillRect(Math.round(x-r*.55),Math.round(y-r),r*1.1,r*2);
    c.fillStyle='#fff3cc';c.fillRect(Math.round(x-3),Math.round(y-3),6,6);
  }
  function drawShape(c,s,t){
    if(s.shape==='dot'&&(s.kind==='blocks'||s.kind==='ping')){
      drawCutter(c,s,t);
      return;
    }
    // The eye and plates are visible mechanical sprites with their own silhouettes.
    if(s.kind==='eye'||s.kind==='armor')return;
    const color=s.kind==='spiral'&&s.stream===1?'#83a8ff':palette[s.kind];
    if(s.shape==='cable'){
      c.save();c.lineCap='round';c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.b.x,s.b.y);
      if(s.kind==='pincer'){
        c.strokeStyle=color+'39';c.lineWidth=s.r*2;c.stroke();
        c.strokeStyle=color+'9a';c.lineWidth=7;c.stroke();
        c.strokeStyle='#ffe2f2';c.lineWidth=2;c.stroke();
      }else{
        c.strokeStyle=color+'af';c.lineWidth=s.r*2;c.stroke();
        c.strokeStyle='#fff0d6';c.lineWidth=2;c.stroke();
      }
      c.restore();
    }else if(s.shape==='ring'){
      strokeRing(c,s,s.r,color,s.thickness);
      strokeRing(c,s,s.r,'#fff0d6',3);
    }else if(s.shape==='box'){
      c.fillStyle=color+'82';c.fillRect(s.x,s.y,s.w,s.h);
      c.save();c.beginPath();c.rect(s.x,s.y,s.w,s.h);c.clip();
      const offset=(t*280)%29;
      c.fillStyle='#fff2ca';
      if(s.kind==='scan'){
        for(let y=s.y-29+offset;y<s.y+s.h;y+=29){
          c.fillRect(s.x,y,s.w,1);
          for(let x=s.x+((Math.floor(t*40)+y)%19+19)%19;x<s.x+s.w;x+=24){
            c.fillRect(x,y+5,9,2);c.fillRect(x+5,y+7,2,4);
          }
        }
      }else{
        for(let y=s.y+6;y<s.y+s.h;y+=12){
          const x=s.x+s.w/2+s.direction*(y%24===0?8:0);
          c.fillRect(x-13,y,26,2);c.fillRect(x+s.direction*12-1,y-2,3,6);
        }
        c.fillStyle='#fff8dc';
        c.fillRect(s.x+(s.direction>0?s.w-4:0),s.y,4,s.h);
      }
      c.restore();
      c.strokeStyle=color;c.lineWidth=2;c.strokeRect(s.x+1,s.y+1,s.w-2,s.h-2);
    }else{
      circle(c,s.x,s.y,s.r);
      c.fillStyle=color+'c9';c.fill();c.strokeStyle='#fff0e1';c.lineWidth=1.5;c.stroke();
      c.save();circle(c,s.x,s.y,s.r);c.clip();
      if(s.kind==='blocks')blockGlyph(c,s.x,s.y,s.r*.65,color);
      else{
        if(s.angle!==undefined){
          c.translate(s.x,s.y);c.rotate(s.angle);
          c.fillStyle=color;c.fillRect(-s.r,-4,s.r*2,8);
          c.fillStyle='#fff4d8';
          c.fillRect(-s.r+1,-1,s.r*2-2,2);
          c.fillRect(1,-5,3,10);
        }else if(s.impact){
          strokeRing(c,s,s.r*.66,'#fff2fd',3);strokeRing(c,s,s.r*.36,'#fff2fd',2);
        }else{c.fillStyle='#fff6df';c.fillRect(Math.round(s.x)-3,Math.round(s.y)-3,6,6);}
      }
      c.restore();
    }
  }
  function forecastBox(c,s,color,alpha){
    c.fillStyle=color;c.globalAlpha=alpha*.26;c.fillRect(s.x,s.y,s.w,s.h);
    c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=2;c.setLineDash([9,7]);
    c.strokeRect(s.x,s.y,s.w,s.h);c.setLineDash([]);c.globalAlpha=1;
  }
  function warning(c,combat,emitter){
    const run=combat.run,{key,spec,origin,target}=run;
    const active=combat.state===State.ATTACK;
    const t=combat.age/run.timing;
    const p=active?1:limit(t/spec.prep,0,1);
    const color=palette[key];
    if(key==='scan'){
      for(const [i,lane] of run.lanes.entries()){
        if(active&&t>=scanOffsets[i])continue;
        const s=scanStrip(lane), x=s.x+s.w/2;
        forecastBox(c,s,color,.23+.6*p);
        pixelText(c,i+1,x,field.top+21,14,color,'center');
        const sweep=field.top+(field.bottom-field.top)*((t*1.6+i*.11)%1);
        c.fillRect(s.x,sweep,s.w,2);
        if(i===(active?scanOffsets.findIndex(offset=>offset>t):Math.min(2,Math.floor(p*3)))){
          c.strokeStyle=color+'95';c.lineWidth=2;c.setLineDash([6,7]);c.beginPath();
          c.moveTo(emitter.x,emitter.y);c.lineTo(x,sweep);c.stroke();c.setLineDash([]);
        }
      }
    }else if(key==='spiral'&&!active){
      for(let i=0;i<12;i++){
        const a=i*tau/12+t*(i%2===0?2.1:-2.1);
        const point=polar(origin,a,38+p*31+(i%2)*18);
        c.save();c.translate(point.x,point.y);c.rotate(a);
        c.fillStyle=i%3===0?'#d8fffa':color;
        c.fillRect(-6,-3,12,6);c.fillRect(-2,-6,4,3);
        c.restore();
      }
      strokeRing(c,origin,48+p*37,color+'83');
    }else if(key==='ping'&&!active){
      c.save();
      c.globalAlpha=.35+.55*p;
      c.setLineDash([9,7]);
      c.strokeStyle=color;c.lineWidth=2;
      for(const ray of rotorShapes(run,0)){
        if(ray.shape!=='cable')continue;
        c.beginPath();c.moveTo(ray.x,ray.y);c.lineTo(ray.b.x,ray.b.y);c.stroke();
      }
      drawCutter(c,{...hub,r:Math.round(10+26*p),kind:key},t);
      c.restore();
    }else if(key==='blocks'){
      for(let wave=0;wave<3;wave++){
        const until=wave*1.2+(active?-t:spec.prep-t);
        if(until<0||until>spec.prep)continue;
        const x=run.side===1?52:908;
        const gap=sawGap(wave);
        c.save();c.globalAlpha=.45+.5*(1-until/spec.prep);
        for(let row=0;row<8;row++){
          if(row>=gap.start&&row<gap.start+gap.rows)continue;
          const y=159+row*47;
          drawCutter(c,{x,y,r:15,kind:key},t);
          c.fillStyle=color+'55';c.fillRect(35,y-1,890,2);
        }
        c.strokeStyle='#6bffdf';c.lineWidth=3;
        c.strokeRect(x-13,159+gap.start*47-18,26,gap.rows*47-11);
        c.restore();
      }
    }else if(key==='core'&&!active){
      strokeRing(c,origin,30+p*32,color+'99',2+p*2);
      strokeRing(c,origin,32+((t*102)%48),color+'66');
    }
  }
  function drawGround(c,boss){
    const combat=boss.roofCombat;
    if(boss.armorExposed&&combat?.state===State.COOLDOWN){
      strokeRing(c,boss,51+Math.sin(combat.age*16)*4,'#ffe69c',3);
    }
    if(!combat?.run?.spec.shapes)return;
    if(![State.TELEGRAPH,State.ATTACK].includes(combat.state))return;
    c.save();clipField(c);
    const size=bossBodySize(boss);
    const pose=motion(boss),optic=roofBossAnimation.optic(combat.run.key,pose?.frame);
    const emitter=rigPoint(boss,size,pose,optic.x,optic.y);
    const feature=Boolean(roofBossFeatures.patterns[combat.run.key]);
    if(!feature)warning(c,combat,emitter);
    if(combat.state===State.ATTACK){
      for(const shape of combat.hazards)drawShape(c,shape,combat.age);
    }
    if(feature)roofBossFeatures.draw(c,combat.run,combat.age/combat.run.timing,combat.state===State.TELEGRAPH);
    c.restore();
  }
  const stance={
    scan:{crouch:16,lean:18,kick:7,tilt:.055},
    spiral:{crouch:-8,lean:7,kick:12,tilt:.038},
    ping:{crouch:8,lean:16,kick:17,tilt:.075},
    blocks:{crouch:20,lean:8,kick:11,tilt:.05},
    core:{crouch:-13,lean:4,kick:22,tilt:.035},
    ...roofBossFeatures.stance
  };
  function motion(boss){
    const combat=boss.roofCombat;
    if(!combat||combat.state===State.IDLE||!combat.run?.spec.shapes)return null;
    const {state,run,age}=combat,{spec}=run;
    const t=age/run.timing, profile=stance[run.key];
    const prep=state===State.TELEGRAPH,active=state===State.ATTACK;
    const progress=prep?limit(t/spec.prep,0,1):1;
    const recovery=state===State.COOLDOWN?1-limit(age/spec.rest,0,1):1;
    const amount=progress*recovery;
    const dt=t-spec.beats.reduce((previous,beat)=>beat<=t?beat:previous,0);
    const recoil=active?Math.exp(-dt*13):0;
    let focus=run.target;
    if(run.key==='scan'){
      const step=prep?progress*3:t/scanOffsets[1];
      const slot=Math.min(2,Math.floor(step));
      const from=scanStrip(run.lanes[prep?slot:Math.max(0,slot-1)]);
      const to=scanStrip(run.lanes[prep?(slot+1)%3:slot]);
      const mix=prep?step-slot:limit((step-slot)*3,0,1);
      const smooth=mix*mix*(3-2*mix);
      focus={x:from.x+from.w/2+(to.x-from.x)*smooth,y:field.top+120};
    }
    const side=limit((focus.x-boss.x)/210,-1,1);
    const tremor=reduced.matches?0:Math.sin(t*(prep?38:27))*amount*(prep?2.5:1.6);
    const eyeDetached=run.key==='eye'&&active&&roofBossFeatures.eyeDetached(t);
    const frame=roofBossAnimation.frame(run.key,state,t,progress,recovery,recoil,eyeDetached,side);
    return {
      key:run.key,frame,t,amount,progress,recovery,recoil,focus,eyeDetached,
      lean:(profile.lean*side*amount-profile.kick*side*recoil*.53+tremor)*.52,
      crouch:(profile.crouch*amount+profile.kick*recoil+tremor)*.49,
      tilt:profile.tilt*side*amount*.65+recoil*.015
    };
  }
  function rigPoint(boss,size,pose,x,y){
    const scale=bossSpriteScale(size), dx=x-bossAtlas.center,dy=y-bossAtlas.ground;
    const sin=Math.sin(pose?.tilt??0),cos=Math.cos(pose?.tilt??0);
    return {x:Math.round(boss.x)+((pose?.lean??0)+dx*cos-dy*sin)*scale,
      y:Math.round(boss.y+12)+((pose?.crouch??0)+dx*sin+dy*cos)*scale};
  }
  function placeEyeMount(boss){
    const run=boss.roofCombat.run,size=bossBodySize(boss),pose=motion(boss);
    const socket=roofBossAnimation.optic('eye',3),projecting=roofBossAnimation.optic('eye',2);
    run.eyeMount=rigPoint(boss,size,pose,socket.x,socket.y);
    run.eyeLaunch=rigPoint(boss,size,pose,projecting.x,projecting.y);
    run.eyeScale=bossSpriteScale(size);
  }
  function spark(c,x,y,color,r=3){
    x=Math.round(x);y=Math.round(y);c.fillStyle=color;
    c.fillRect(x-r,y-1,r*2+1,3);c.fillRect(x-1,y-r,3,r*2+1);
    c.fillStyle='#fff4d8';c.fillRect(x,y,1,1);
  }
  function drawBody(c,boss,size,pose){
    if(!pose)return;
    const {state,run}=boss.roofCombat,{key}=run;
    const {t,amount,recovery,recoil,focus}=pose;
    const anchor=(x,y)=>rigPoint(boss,size,pose,x,y);
    const optic=roofBossAnimation.optic(key,pose.frame);
    const eye=anchor(optic.x,optic.y),color=palette[key];
    const charging=state===State.TELEGRAPH, cooling=state===State.COOLDOWN;
    c.save();
    if(pose.eyeDetached){
      const tip=roofBossFeatures.eyePoint(run,t);
      const lift=limit(Math.hypot(tip.x-eye.x,tip.y-eye.y)/100,0,1);
      const tilt=pose.tilt*(1-lift)+(Math.cos(angle(eye,tip))*.17+Math.sin(t*9)*.055)*lift;
      drawBossEyePart(c,tip,roofBossFeatures.eyeSize(run,t),tilt,t>=.32&&t<=2.47);
      c.restore();
      return;
    }
    if(cooling){
      for(let i=0;i<7;i++){
        const vent=anchor(i%2?184:304,205);
        c.fillStyle=i%2?'#b9a2c6':'#807f9c';
        c.globalAlpha=recovery*.58;
        const rise=t*(24+i*7);
        c.fillRect(Math.round(vent.x+Math.sin(t*9+i)*8+i-3),Math.round(vent.y-rise-i*4),3+i%3,3+i%2);
      }
      c.globalAlpha=1;
    }
    if(recoil>.25&&!cooling&&(key==='spiral'||key==='core')){
      // These short arcs are attached to the eye/ports and fade before the
      // damaging ground pattern reaches the marked lanes.
      const ground=run.origin, scale=bossSpriteScale(size);
      c.globalAlpha=recoil*.67;
      c.strokeStyle=color;c.lineWidth=2;
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(eye.x+sign*5,eye.y+5);
        c.lineTo(eye.x+sign*21*scale,eye.y+19*scale);
        c.lineTo(ground.x+sign*34*scale,ground.y);c.stroke();
        spark(c,ground.x+sign*34*scale,ground.y,'#ffded1',3);
      }
      c.globalAlpha=1;
    }
    if(!cooling){
      const local=rigPoint(boss,size,pose,optic.x+limit((focus.x-eye.x)/100,-1,1)*5,optic.y-3);
      c.globalAlpha=charging?.34+amount*.48:.54+recoil*.32;
      c.fillStyle='#fff0c1';
      c.fillRect(Math.round(local.x)-1,Math.round(local.y)-1,3,2);
      c.globalAlpha=1;
    }
    if(!cooling){
      for(let i=0;i<5;i++){
        const sign=i%2===0?-1:1, joint=anchor(248+sign*69,247);
        const wave=(t*(charging?5:7)+i*.23)%1;
        if(wave>.57&&recoil<.32)continue;
        const offset=6+wave*(13+recoil*18);
        spark(c,joint.x+sign*offset,joint.y-13*wave,color,1+i%2);
      }
    }
    c.restore();
  }
  function status(boss){
    const combat=boss.roofCombat;
    if(!combat||combat.state===State.IDLE)return null;
    return combat.state===State.COOLDOWN?['Охлаждение · атакуй','#a9f3d9']:
      [combat.run.spec.name,palette[combat.run.key]??'#f3b2e8'];
  }
  return {update,drawGround,drawBody,motion,status};
})();
