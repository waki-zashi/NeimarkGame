'use strict';

const infectedKinds = {
  leaper:{stats:[3,100,52],range:225,windup:.64,rest:1.04,color:'#ce8be4'},
  hook:  {stats:[3,115,55],range:165,windup:.53,rest:.89,color:'#d996ee'},
  shield:{stats:[4,78,59],range:110,windup:.65,rest:1.10,color:'#d593df'},
  quill: {stats:[3,83,54],range:310,windup:.64,rest:1.26,color:'#df9bef'},
  mortar:{stats:[4,74,60],range:325,windup:.53,rest:1.25,color:'#dc8df8'},
  slime: {stats:[4,89,57],range:144,windup:.55,rest:1.13,color:'#ea90ff'},
  coil:  {stats:[5,79,63],range:295,windup:.88,rest:1.51,color:'#e681ff'},
  weaver:{stats:[4,103,59],range:250,windup:.72,rest:1.29,color:'#f09aff'},
  drill: {stats:[5,112,62],range:265,windup:.57,rest:1.15,color:'#d47aff'},
  split: {stats:[5,88,64],range:235,windup:.75,rest:1.44,color:'#f58fff'},
  sync:  {stats:[6,95,67],range:340,windup:.72,rest:1.80,color:'#fe91e4'},
  core:  {stats:[7,82,69],range:300,windup:1.02,rest:2.08,color:'#f5a1ff'}
};
for(const kind of Object.keys(infectedKinds)){
  loadWorldImage('infected-'+kind);
  actorClips[kind]={hit:[.13],death:[.62]};
}

const infectedCombat = (() => {
  const tau=Math.PI*2;
  const dashKinds=new Set(['leaper','hook','shield','drill']);
  const colors=['#8c469f','#b359c4','#d366eb','#e27af9'];
  let hazards=[];
  const point=({x,y})=>({x,y});
  function freePoint(target,fallback){
    const safe=p=>({x:clamp(p.x,bounds.left,bounds.right),y:clamp(p.y,bounds.top,bounds.bottom)});
    target=safe(target);
    if(!obstacleAt(target.x,target.y,12))return target;
    for(const radius of [18,36,55,80]){
      for(let i=0;i<8;i++){
        const angle=i*tau/8;
        const p=safe({x:target.x+Math.cos(angle)*radius,y:target.y+Math.sin(angle)*radius});
        if(!obstacleAt(p.x,p.y,12))return p;
      }
    }
    return point(fallback);
  }
  function offset(p,angle,radius){
    return {x:p.x+Math.cos(angle)*radius,y:p.y+Math.sin(angle)*radius};
  }
  function targetFor(e){
    const lead=e.kind==='hook'&&player.walk?34:0;
    const target={x:player.x+player.dx*lead,y:player.y+player.dy*lead};
    if(e.kind==='shield')return freePoint(offset(e,e.angle,Math.min(96,dist(e,target))),e);
    return freePoint(target,e);
  }
  function segment(a,b,p){
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
    return {x:a.x+dx*t,y:a.y+dy*t};
  }
  function slimeTrail(e){
    return [.22,.52,.82].map(t=>({
      x:e.x+(e.target.x-e.x)*t,y:e.y+(e.target.y-e.y)*t,t
    })).filter(p=>!obstacleAt(p.x,p.y,7));
  }
  function supports(e){
    return enemies.filter(other=>other!==e&&other.kind!=='sync'&&other.hp>0&&
      other.phase==='hunt'&&dist(other,e)<285)
      .sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,2);
  }
  function windup(kind){
    return infectedKinds[kind].windup*difficulty.warning+(kind==='drill'&&difficulty===difficultyModes.easy?.15:0);
  }
  function begin(e){
    e.phase='warn';
    e.time=windup(e.kind);
    e.animationAge=0;
    e.angle=aim(e,player);
    e.target=targetFor(e);
    if(e.kind==='hook')e.angle=aim(e,e.target);
    e.origin=point(e);
    e.linked=e.kind==='sync'?supports(e):[];
    if(e.kind==='coil'||e.kind==='weaver'){
      const length=e.kind==='coil'?83:72;
      e.ends=[-1,1].map(side=>freePoint(offset(e.target,e.angle+side*Math.PI/2,length),e));
    }
    gameAudio.cue(e.kind==='drill'?'enemies/ram-start.wav':'enemies/spit-shot.ogg',.20,100,'infection-warn');
  }
  function add(e,style,where,{length=.3,delay=0,...info}={}){
    hazards.push({owner:e,style,where,length,delay,age:0,hit:false,color:infectedKinds[e.kind].color,...info});
  }
  const rings=[
    {gap:0,speed:178,radius:180,delay:.12},
    {gap:1.28,speed:194,radius:239,delay:.63}
  ];
  function release(e){
    const at=e.target;
    if(dashKinds.has(e.kind)){
      e.phase='strike';
      e.travel={leaper:.33,hook:.27,shield:.28,drill:.56}[e.kind];
      e.time=e.travel;
      e.submerged=e.kind==='drill';
      return;
    }
    const fan=(angles,speed)=>angles.forEach(angle=>shoot(e,e.angle+angle,false,speed,infectedKinds[e.kind].color));
    switch(e.kind){
      case 'quill':fan([-.40,-.20,0,.20,.40],304);break;
      case 'mortar':
        add(e,'lob',at,{radius:39,delay:.58,from:point(e),length:.29});
        break;
      case 'slime':
        for(const p of slimeTrail(e))add(e,'pool',p,{radius:20,length:2.2,delay:.12+p.t*.28});
        break;
      case 'coil':add(e,'beam',at,{ends:e.ends,length:.40,delay:.18,radius:11});break;
      case 'weaver':add(e,'thread',at,{ends:e.ends,length:2.15,delay:.18,radius:8});break;
      case 'split':fan([-.79,-.56,-.34,.34,.56,.79],273);break;
      case 'sync':
        e.linked.forEach((ally,i)=>add(e,'signal',point(ally),{ally,delay:.26+i*.47,length:.18}));
        if(!e.linked.length)fan([-.34,0,.34],250);
        break;
      case 'core':
        for(const ring of rings){
          add(e,'ring',point(e),{...ring,gap:e.angle+ring.gap,length:ring.radius/ring.speed});
        }
        break;
    }
    e.strike=.28;
    rest(e);
  }
  function rest(e){
    e.phase='rest';
    e.time=infectedKinds[e.kind].rest;
    e.submerged=false;
    e.animationAge=0;
  }
  function strike(e,dt){
    const progress=clamp(1-e.time/e.travel,0,1);
    const previous=point(e);
    if(e.kind==='leaper'||e.kind==='drill'){
      e.x=e.origin.x+(e.target.x-e.origin.x)*progress;
      e.y=e.origin.y+(e.target.y-e.origin.y)*progress;
    }else{
      slide(e,e.angle,dist(e.origin,e.target)/e.travel,dt);
      const near=segment(previous,e,player);
      if(!e.hitDuringStrike&&dist(near,player)<(e.kind==='shield'?30:24)){
        e.hitDuringStrike=true;
        hurt(near);
      }
    }
    if(e.time>0)return;
    if(e.kind==='leaper'||e.kind==='drill'){
      const radius=e.kind==='leaper'?32:37;
      if(dist(e,player)<radius)hurt(e);
      add(e,'impact',point(e),{radius,length:.27});
      debris(e,infectedKinds[e.kind].color,14);
      gameAudio.cue('enemies/ram-impact.wav',.29,110);
    }
    if(obstacleAt(e.x,e.y,9))Object.assign(e,freePoint(e,e.origin));
    e.strike=.26;
    rest(e);
  }
  function anotherCharging(e){
    return difficulty===difficultyModes.easy&&enemies.some(ally=>ally!==e&&ally.hp>0&&
      infectedKinds[ally.kind]&&(ally.phase==='warn'||ally.phase==='strike'));
  }
  function updateEnemy(e,dt){
    const config=infectedKinds[e.kind];
    e.flash=Math.max(0,e.flash-dt);
    e.strike=Math.max(0,(e.strike||0)-dt);
    e.time-=dt;
    e.animationAge+=dt;
    if(e.phase==='warn'){
      if(e.time<=0){e.hitDuringStrike=false;release(e);}
      return;
    }
    if(e.phase==='strike'){strike(e,dt);return;}
    if(e.phase==='rest'){
      if(e.time<=0){e.phase='hunt';e.time=.24;e.animationAge=0;}
      return;
    }
    const range=dist(e,player);
    const sight=pathClear(e,player,solidProps());
    const canArc=e.kind==='leaper'||e.kind==='mortar'||e.kind==='drill'||e.kind==='core';
    if(!anotherCharging(e)&&e.time<=0&&range<config.range&&(sight||canArc)){
      begin(e);
      return;
    }
    // Ranged bugs keep their spacing when they already have a clear shot.
    const spacing=['quill','mortar','coil','sync','core'].includes(e.kind)?config.range*.55:0;
    if(range<spacing&&sight&&e.x>bounds.left+23&&e.x<bounds.right-23&&
        e.y>bounds.top+21&&e.y<bounds.bottom-21)slide(e,aim(player,e),e.speed*.69,dt);
    else if(range>spacing*1.35||!sight)slide(e,walkAround(e,player),e.speed,dt);
  }
  function blocks(e,source){
    if(e.kind!=='shield'||e.phase!=='warn'||!source)return false;
    if(Math.cos(aim(e,source)-e.angle)<.53)return false;
    flashAt(e);
    gameAudio.cue('hero/shield-block.ogg',.34,105);
    return true;
  }
  function ringGap(h,angle){
    return Math.cos(angle-h.gap)>Math.cos(.49)||Math.cos(angle-h.gap-Math.PI)>Math.cos(.40);
  }
  function slows(h,p){
    if(h.age<h.delay)return false;
    if(h.style==='thread')return dist(segment(...h.ends,p),p)<h.radius;
    return h.style==='pool'&&dist(h.where,p)<h.radius;
  }
  function mobility(){
    return hazards.some(h=>slows(h,player))?.70:1;
  }
  function update(dt){
    for(const h of hazards){
      if(h.style==='signal'&&(!h.owner.hp||!h.ally.hp)){h.age=h.delay+h.length;continue;}
      h.age+=dt;
      const active=h.age-h.delay;
      if(active<0||active>h.length||h.hit)continue;
      let contact=null;
      if(h.style==='beam'){
        const nearest=segment(...h.ends,player);
        if(dist(nearest,player)<h.radius)contact=nearest;
      }
      if(h.style==='lob'&&dist(h.where,player)<h.radius)contact=h.where;
      if(h.style==='ring'){
        const r=dist(h.where,player);
        if(Math.abs(r-active*h.speed)<8&&!ringGap(h,aim(h.where,player)))contact=h.where;
      }
      if(contact){hurt(contact);h.hit=true;}
      if(h.style==='signal'){
        const ally=h.ally;
        const urgent=ally.phase==='hunt'&&dist(ally,player)<(infectedKinds[ally.kind]?.range??bugRange[ally.kind])&&
          pathClear(ally,player,solidProps());
        const angle=aim(ally,player);
        if(urgent&&infectedKinds[ally.kind]){
          if(!anotherCharging(ally))begin(ally);
        }
        else if(urgent){
          ally.phase='warn';
          ally.animationAge=0;
          ally.angle=angle;
          ally.move={bite:'bite',runner:'bite',spit:'spit',ram:'rush'}[ally.kind];
          ally.time=enemyWarnTime(ally.kind);
        }
        h.hit=true;
      }
    }
    hazards=hazards.filter(h=>h.age<h.delay+h.length);
  }
  function ring(p,r,color,load=0){
    // Pixel-stepped perimeter also provides a steady boundary in reduced motion mode.
    for(let i=0;i<48;i++){
      if(i%4===3&&load<.9)continue;
      const t=i*tau/48;
      const x=Math.round(p.x+Math.cos(t)*r),y=Math.round(p.y+Math.sin(t)*r);
      rect(x-2,y-2,4,4,color+'77');
      rect(x-1,y-1,2,2,load>.72?'#ffe0f4':color);
    }
  }
  function trace(a,b,color,width=2){
    line(Math.round(a.x),Math.round(a.y),Math.round(b.x),Math.round(b.y),color,width);
  }
  function cable(ends,color,size,hot=false){
    const [a,b]=ends;
    trace(a,b,color+(hot?'88':'50'),size*2);
    trace(a,b,hot?'#ffedfd':color,hot?3:2);
    for(const p of ends){
      rect(p.x-6,p.y-4,12,8,'#251637');
      rect(p.x-4,p.y-3,8,6,color);
      rect(p.x-2,p.y-2,4,3,'#fff0f8');
    }
    if(!hot)return;
    for(let i=1;i<=9;i++){
      const n=i/10;
      const p={x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n};
      const spark=reduced.matches?5:3+Math.sin(elapsed*48+i)*6;
      rect(Math.round(p.x)-2,Math.round(p.y-spark),4,3,color);
    }
  }
  function aimFan(e,angles,color){
    for(const angle of angles){
      for(let i=1;i<13;i++){
        const p=offset(e,e.angle+angle,i*15);
        if(obstacleAt(p.x,p.y,4))break;
        rect(Math.round(p.x),Math.round(p.y),4,3,color+'a0');
      }
    }
  }
  function cue(e){
    const config=infectedKinds[e.kind];
    const {target:at,kind,phase}=e;
    if(phase==='strike'&&kind==='drill'){
      ring(at,37,config.color,.94);
      for(let i=0;i<8;i++){
        const p=offset(e,Math.PI+i*2.39,7+i*2);
        rect(Math.round(p.x),Math.round(p.y),3+i%3,2,i%2?config.color:'#33203e');
      }
      return;
    }
    if(phase!=='warn')return;
    const load=1-e.time/(windup(e.kind));
    const c=config.color;
    if(kind==='leaper'||kind==='drill')ring(at,kind==='leaper'?32:37,c,load);
    if(kind==='hook'||kind==='shield'){
      trace(e,at,c+'40',kind==='hook'?48:60);
      trace(e,at,c+'ab',2);
    }
    if(kind==='quill')aimFan(e,[-.4,-.2,0,.2,.4],c);
    if(kind==='split')aimFan(e,[-.79,-.56,-.34,.34,.56,.79],c);
    if(kind==='slime'){for(const p of slimeTrail(e))ring(p,20,c,load);}
    if(kind==='mortar')ring(at,39,c,load);
    if(kind==='coil'||kind==='weaver')cable(e.ends,c,kind==='coil'?11:8);
    if(kind==='sync'){
      for(const ally of e.linked){
        if(!ally.hp)continue;
        trace(e,ally,c+'94',2);
        ring(ally,24,c,load);
      }
      if(!e.linked.length)aimFan(e,[-.34,0,.34],c);
    }
    if(kind==='core'){
      ring(e,34+load*8,c,load);
      for(const side of [0,Math.PI]){
        trace(offset(e,e.angle+side,40),offset(e,e.angle+side,73),'#a6faea',3);
      }
    }
  }
  function draw(){
    for(const h of hazards){
      const {where:p,color:c}=h;
      const active=h.age-h.delay;
      if(h.style==='lob'){
        ring(p,h.radius,c,clamp(h.age/h.delay,0,1));
        if(active<0){
          const u=h.age/h.delay;
          const x=p.x*u+h.from.x*(1-u),y=p.y*u+h.from.y*(1-u)-Math.sin(Math.PI*u)*87;
          rect(Math.round(x)-6,Math.round(y)-6,12,12,c);
          rect(Math.round(x)-3,Math.round(y)-4,5,4,'#ffe7ff');
        }else circle(p.x,p.y,h.radius,c+'70',true);
      }else if(h.style==='ring'){
        if(active<0){
          if(active>-.32){
            ring(p,30,c,.72);
            for(const side of [0,Math.PI]){
              trace(offset(p,h.gap+side,24),offset(p,h.gap+side,50),'#a6faea',3);
            }
          }
          continue;
        }
        const r=active*h.speed;
        for(let i=0;i<176;i++){
          const a=i*tau/176;
          if(ringGap(h,a))continue;
          const q=offset(p,a,r);
          rect(Math.round(q.x)-6,Math.round(q.y)-6,12,12,c+'69');
          rect(Math.round(q.x)-3,Math.round(q.y)-3,6,6,i%4?'#f59dfb':'#ffecff');
        }
      }else if(h.style==='beam'||h.style==='thread'){
        cable(h.ends,c,h.radius,active>=0&&h.style==='beam');
      }else if(h.style==='signal'){
        trace(h.owner,h.ally,c+'9a',2);
        ring(h.ally,25,c,h.hit?1:.54);
      }else if(h.style==='pool'){
        ring(p,h.radius,c,active>=0?.96:.2);
        if(active<0)continue;
        for(let i=0;i<28;i++){
          const v=offset(p,i*2.39996,Math.sqrt(i/28)*h.radius);
          rect(Math.round(v.x)-2,Math.round(v.y)-2,5,4,colors[i%4]+'aa');
        }
      }else{
        ring(p,h.radius,c,1);
        circle(p.x,p.y,h.radius*active/h.length,c+'ab');
      }
    }
  }
  function drawEnemy(e,face,appearanceFrame){
    const img=worldArt['infected-'+e.kind];
    if(!img?.naturalWidth)return;
    const dead=e.hp<=0;
    const jump=e.phase==='strike'&&e.kind==='leaper'&&!dead?Math.sin(Math.PI*(1-e.time/e.travel))*54:0;
    let frame=Math.floor(e.animationAge*9)%4;
    if(e.phase==='warn')frame=e.animationAge<.12?0:4;
    else if(e.phase==='strike'||e.strike>0)frame=5;
    else if(e.phase==='rest')frame=e.animationAge<.23?4:0;
    if(dead)frame=6+Math.min(2,Math.floor(e.t/.62*3));
    else if(e.flash>0&&e.phase!=='strike')frame=6;
    const side=Math.round(e.size*1.23);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const charge=e.phase==='warn'?clamp(1-e.time/(windup(e.kind)),0,1):0;
    const brace=!reduced.matches&&charge>.5?Math.round(Math.sin(e.animationAge*48)*1.3):0;
    ctx.translate(Math.round(e.x+brace),Math.round(e.y-jump+11));
    ctx.scale(face,1);
    if(dead)ctx.globalAlpha=clamp(1.34-e.t/.62,.06,1);
    if(e.flash>0&&!dead&&!reduced.matches)ctx.filter='brightness(1.45)';
    ctx.drawImage(img,(appearanceFrame??frame)*72,0,72,72,-Math.round(side/2),-Math.round(side*62/72),side,side);
    ctx.restore();
  }
  return {updateEnemy,blocks,update,mobility,draw,drawEnemy,cue,ring,reset(){hazards=[];}};
})();
