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
  const order=['scan','eye','spiral','web','ping','cassette','vortex','armor','blocks','burrow','core','pincer'];
  const scanOffsets=[0,.54,1.08], scanHold=.36;
  const spiralOffsets=[0,.34], spiralSpeed=[242,264];
  const pingOffsets=[.11,.25,.39], pingSpeed=470;
  const blockTimes=[.4,.62,.85,1.08,1.31,1.55,1.79,2.03];
  const blockWave={start:.69,speed:595,w:49,h:55,y:429};
  const coreTimes=[0,.49,.98,1.51];
  const impact={scan:4,spiral:3,ping:5,blocks:4,core:7,vortex:5,eye:5,web:3,cassette:5,armor:6,burrow:9,pincer:7};
  const patterns={
    scan:{name:'Сканирование крыши',prep:1.12,active:1.48,rest:.68,
      cue:'robot-rush',beats:scanOffsets,setup:({target})=>{
        return {lanes:target.x<480?[2,0,1]:[0,2,1]};
      },shapes:scanShapes},
    spiral:{name:'Фаервол-водоворот',prep:1.05,active:3.25,rest:.72,quietAfter:.43,
      cue:'robot-ring',beats:spiralOffsets,setup:({target,origin})=>({heading:angle(origin,target)}),shapes:spiralShapes},
    ping:{name:'Пинг цели · цепная молния',prep:1.0,active:1.85,rest:.65,quietAfter:.48,
      cue:'robot-pulse',beats:[0,.25],setup:()=>({}),shapes:pingShapes},
    blocks:{name:'Сбой барьера',prep:1.19,active:2.32,rest:.76,
      cue:'robot-cross',beats:[blockTimes[0],blockWave.start,blockTimes[4],blockTimes[7]],setup:({target,cycle})=>({
        direction:target.x<480?1:-1,
        drops:blockTimes.map((impact,i)=>({
          x:88+((i*3+cycle)%8)*111,
          y:[205,341,260,404][(i+cycle)%4],impact,
          fall:[.46,.65,.31,.52][i%4],r:23+i%3*3
        }))
      }),shapes:blockShapes},
    core:{name:'Перегрев ядра',prep:1.25,active:3.33,rest:1.12,quietAfter:1.6,
      cue:'robot-slam',beats:coreTimes,setup:({target,origin})=>({heading:angle(origin,target)}),shapes:coreShapes},
    vortex:{name:'Вихрь отрывных лап',prep:1.55,rest:1.04,cue:'robot-vortex',beats:[0],setup:()=>({})},
    ...roofBossFeatures.patterns
  };

  function scanStrip(lane){
    const width=(field.right-field.left)/3;
    return box(field.left+lane*width+10,field.top,width-20,field.bottom-field.top,'scan');
  }
  function scanShapes(run,t){
    return run.lanes.flatMap((lane,i)=>t>=scanOffsets[i]&&t<scanOffsets[i]+scanHold?[scanStrip(lane)]:[]);
  }
  function spiralShapes(run,t){
    const shapes=[];
    for(let i=0;i<2;i++){
      const age=t-spiralOffsets[i];
      if(age<0)continue;
      const r=36+age*spiralSpeed[i],sign=i===0?1:-1;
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
  function pingShapes(run,t){
    const shapes=[];
    if(t<.22)shapes.push({...dot(run.target,65,'ping'),impact:true});
    for(const start of pingOffsets){
      const age=t-start;
      if(age<0)continue;
      for(let i=0;i<4;i++){
        const heading=i*Math.PI/2;
        const position=polar(run.target,heading,36+age*pingSpeed);
        if(inField(position,14))shapes.push({...dot(position,13,'ping'),angle:heading});
      }
    }
    return shapes;
  }
  function blockShapes(run,t){
    const shapes=run.drops.flatMap(d=>t>=d.impact&&t<d.impact+.26?[dot(d,d.r,'blocks')]:[]);
    const age=t-blockWave.start;
    if(age>=0){
      const {speed,w,h,y}=blockWave;
      const x=run.direction>0?field.left-w+age*speed:field.right-age*speed;
      if(x<field.right&&x+w>field.left)shapes.push({...box(x,y,w,h,'blocks'),direction:run.direction});
    }
    return shapes;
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
    const before=combat.age;
    combat.age+=dt;
    if(combat.state===State.IDLE){
      if(combat.age<.22||Math.hypot(boss.x-api.player.x,boss.y-api.player.y)>460){
        api.walk(boss,dt);
        return;
      }
      const cycle=combat.next++,key=order[cycle%order.length],spec=patterns[key];
      const origin={x:boss.x,y:boss.y},target={x:api.player.x,y:api.player.y};
      const timing=boss.hp<=boss.max/2?.88:1;
      combat.run={key,spec,origin,target,timing,...spec.setup({origin,target,cycle})};
      boss.move=key;
      boss.phase='warn';boss.time=spec.prep*timing;
      api.cue('robot-warn',.38);
      change(combat,State.TELEGRAPH);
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
      if(t<spec.prep)return;
      change(combat,State.ATTACK);
      boss.phase=run.key==='vortex'?'vortex':'pattern';
      if(run.key==='burrow')boss.submerged=true;
      if(run.key==='vortex')api.launchClaws(boss);
      api.cue(spec.cue,.57);
      api.impact(impact[run.key]);
      return;
    }
    if(combat.state===State.ATTACK){
      if(run.key==='vortex'){
        if(!api.tickClaws(boss,dt))return;
      }else if(t<spec.active){
        if(run.key==='eye'&&t>.37&&t<2.33){
          const dx=api.player.x-run.target.x,dy=api.player.y-run.target.y;
          const follow=Math.min(1,dt*125/(Math.hypot(dx,dy)||1));
          run.target.x+=dx*follow;run.target.y+=dy*follow;
        }
        const mode=roofBossFeatures.mode(run,t);
        if(boss.submerged&&!mode.submerged){
          const exit=run.spots.at(-1);
          boss.x=exit.x;boss.y=exit.y;
        }
        boss.submerged=mode.submerged;boss.armorExposed=mode.exposed;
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
      boss.submerged=false;boss.armorExposed=false;
      boss.phase='rest';boss.time=spec.rest;
      change(combat,State.COOLDOWN);
      if(run.key==='core')api.cue('robot-servo',.39);
      return;
    }
    if(combat.age>=spec.rest){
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
    const color=s.kind==='spiral'&&s.stream===1?'#83a8ff':palette[s.kind];
    if(s.shape==='cable'){
      c.save();c.lineCap='round';c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.b.x,s.b.y);
      c.strokeStyle=color+'af';c.lineWidth=s.r*2;c.stroke();
      c.strokeStyle='#fff0d6';c.lineWidth=2;c.stroke();c.restore();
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
      const travel=limit(p/.25,0,1);
      const probe={x:emitter.x+(target.x-emitter.x)*travel,y:emitter.y+(target.y-emitter.y)*travel};
      blockGlyph(c,probe.x,probe.y,5,color);
      if(travel<1){
        c.strokeStyle=color+'a0';c.lineWidth=2;c.beginPath();c.moveTo(emitter.x,emitter.y);c.lineTo(probe.x,probe.y);c.stroke();
      }
      if(travel===1){
        strokeRing(c,target,65,color+'97');
        strokeRing(c,target,65+48*(1-p),color,2+p*2);
        blockGlyph(c,target.x,target.y,7,color);
        for(let i=0;i<4;i++){
          const point=polar(target,i*Math.PI/2,78);
          c.fillStyle=color;c.fillRect(point.x-2,point.y-2,4,4);
        }
      }
    }else if(key==='blocks'){
      for(const [i,drop] of run.drops.entries()){
        if(active&&t>=drop.impact)continue;
        if(active&&drop.impact-t>drop.fall+.27)continue;
        if(!active&&i>1+Math.floor(p*3))continue;
        const fall=active?limit((t-drop.impact+drop.fall)/drop.fall,0,1):0;
        c.save();
        c.globalAlpha=.42+fall*.47;
        c.setLineDash([5,4]);strokeRing(c,drop,drop.r,color);c.setLineDash([]);
        const markerX=drop.x+((Math.floor(t*22+drop.x)%3)-1)*2;
        if(!active||fall===0){
          c.fillStyle=color;c.fillRect(markerX-6,field.top+3,12,4);
          c.fillRect(markerX-2,field.top+8,4,4);
        }else{
          const height=field.top+(drop.y-field.top)*fall*fall;
          blockGlyph(c,drop.x,height,8+fall*8,color);
          c.fillStyle=color+'55';c.fillRect(drop.x-2,height-22,4,18);
        }
        c.restore();
      }
      if(!active||t<blockWave.start)forecastBox(c,box(field.left,blockWave.y,field.right-field.left,blockWave.h,'blocks'),color,p*.7);
    }else if(key==='core'&&!active){
      strokeRing(c,origin,30+p*32,color+'99',2+p*2);
      strokeRing(c,origin,32+((t*102)%48),color+'66');
    }
  }
  function drawGround(c,boss){
    const combat=boss.roofCombat;
    if(!combat?.run?.spec.shapes)return;
    if(![State.TELEGRAPH,State.ATTACK].includes(combat.state))return;
    c.save();clipField(c);
    const size=bossBodySize(boss);
    const emitter=rigPoint(boss,size,motion(boss),248,263);
    const feature=Boolean(roofBossFeatures.patterns[combat.run.key]);
    if(!feature)warning(c,combat,emitter);
    if(combat.state===State.ATTACK){
      for(const shape of combat.hazards)drawShape(c,shape,combat.age);
    }
    if(feature)roofBossFeatures.draw(c,combat.run,combat.age/combat.run.timing,combat.state===State.TELEGRAPH);
    c.restore();
  }
  const stance={
    scan:{crouch:16,brace:9,lean:18,kick:7,tilt:.055},
    spiral:{crouch:-8,brace:14,lean:7,kick:12,tilt:.038},
    ping:{crouch:8,brace:5,lean:16,kick:17,tilt:.075},
    blocks:{crouch:20,brace:13,lean:8,kick:11,tilt:.05},
    core:{crouch:-13,brace:18,lean:4,kick:22,tilt:.035},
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
    return {
      t,amount,progress,recovery,recoil,focus,exposed:boss.armorExposed,
      lean:profile.lean*side*amount-profile.kick*side*recoil*.53+tremor,
      crouch:profile.crouch*amount+profile.kick*recoil+tremor,
      brace:profile.brace*amount+recoil*4,
      tilt:profile.tilt*side*amount+recoil*.023,
      legTilt:.04*amount-recoil*.07,
      step:[Math.max(0,side)*8*amount+4*recoil,Math.max(0,-side)*8*amount+4*recoil]
    };
  }
  function rigPoint(boss,size,pose,x,y){
    const scale=bossSpriteScale(size), dx=x-bossAtlas.center,dy=y-bossAtlas.ground;
    const sin=Math.sin(pose?.tilt??0),cos=Math.cos(pose?.tilt??0);
    return {x:Math.round(boss.x)+((pose?.lean??0)+dx*cos-dy*sin)*scale,
      y:Math.round(boss.y+12)+((pose?.crouch??0)+dx*sin+dy*cos)*scale};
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
    const eye=anchor(248,263),color=palette[key],a=angle(eye,focus);
    const charging=state===State.TELEGRAPH, cooling=state===State.COOLDOWN;
    c.save();
    if(key==='eye'&&state===State.ATTACK&&t>.13&&t<2.63){
      c.fillStyle='#160f20';circle(c,eye.x,eye.y,10);c.fill();
      strokeRing(c,eye,9,color+'aa',2);
      c.restore();return;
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
    if(key==='spiral'||key==='blocks'){
      for(const sign of [-1,1]){
        const port=anchor(248+sign*(62+amount*11),key==='blocks'?194:234);
        const base=anchor(248+sign*56,233);
        c.strokeStyle='#191626';c.lineWidth=7;
        c.beginPath();c.moveTo(base.x,base.y);c.lineTo(port.x,port.y);c.stroke();
        c.strokeStyle=color+'ad';c.lineWidth=2;c.stroke();
        const r=5+amount*5+recoil*3;
        strokeRing(c,port,r,color,2);
        for(let i=0;i<3;i++){
          const bit=polar(port,sign*t*7+i*tau/3,r);
          spark(c,bit.x,bit.y,color,2);
        }
        if(key==='blocks'&&!cooling){
          c.fillStyle=color+'ad';
          c.fillRect(Math.round(port.x)-1,Math.round(port.y-17-amount*10),3,9+amount*8);
        }
      }
    }
    if(key==='core'||pose.exposed){
      if(pose.exposed){
        const kernel=anchor(248,213);
        c.fillStyle='#6b2539';circle(c,kernel.x,kernel.y,18);c.fill();
        strokeRing(c,kernel,13,'#ffb48e',4);
        spark(c,kernel.x,kernel.y,'#ff826e',5);
      }
      for(const sign of [-1,1]){
        const shutter=anchor(248+sign*(13+amount*19),259-amount*6);
        c.save();c.translate(Math.round(shutter.x),Math.round(shutter.y));c.rotate(sign*amount*.32);
        c.fillStyle='#221726';c.fillRect(-6,-14,12,28);
        c.fillStyle='#695063';c.fillRect(-5,-12,9,24);
        c.fillStyle='#c38b7e';c.fillRect(sign<0?2:-4,-10,2,20);
        c.fillStyle='#f7c0a1';c.fillRect(-2,-6,4,3);
        c.restore();
      }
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
    const pulse=cooling?.38:charging?.66+.34*Math.sin(t*22)**2:1;
    const r=(key==='core'?6+amount*7:key==='ping'?5+amount*4:5+amount*2)+recoil*5;
    c.globalAlpha=pulse;
    c.fillStyle=color+'54';circle(c,eye.x,eye.y,r+5);c.fill();
    c.fillStyle=key==='core'||key==='scan'?'#ff7757':color;circle(c,eye.x,eye.y,r);c.fill();
    const pupil=polar(eye,a,r*.43);
    spark(c,pupil.x,pupil.y,'#ffeabd',recoil>.55?3:2);
    c.globalAlpha=1;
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
