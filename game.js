'use strict';

const heroDeathDuration=1.2;
const $=s=>document.querySelector(s), canvas=$('#arena canvas'), ctx=canvas.getContext('2d');
const floorNames=['Неймарк','Неймарк · заражение','Цитадель ядра'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let passage=null,gate=0,shake=0,shock=null;
const mageSpellCount=6;
const mageCastRelease=.47;
const enemyTiming={bite:[.25,.35],runner:[.15,.25],ram:[.7,1.2],spit:[.45,.4],boss:[.85,.85]};
const bossRushDuration=1.25;
const enemyColors={bite:'#ff6556',runner:'#a8ef61',ram:'#d99d68',spit:'#b080ec',boss:'#ff795e'};
const keys=new Set();
let hero='sword', captive=null, screen='title', floor=0, room=0, player, enemies=[], shots=[], cleared=false, paused=false, elapsed=0, tone, serial=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), rand=(a,b)=>a+Math.random()*(b-a);
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bounds={left:43,right:917,top:150,bottom:493};
function pane(id){screen=id;for(const name of ['title','menu','story','arena','result'])$('#'+name).hidden=name!==id;}
function menuUI(){
  document.querySelectorAll('[data-class]').forEach(b=>b.classList.toggle('chosen',b.dataset.class===hero));
  for(const card of heroCards)card.setAttribute('aria-pressed',String(card.dataset.class===hero));
}
function chooseHero(nextHero){
  if(hero!==nextHero)gameAudio.cue('ui/select.ogg',.28);
  hero=nextHero;
  menuUI();
}
for(const card of heroCards)card.onclick=()=>chooseHero(card.dataset.class);
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});};
$('#again').onclick=openMenu;
function openMenu(){gameAudio.cue('ui/confirm.ogg',.26);pane('menu');menuUI();}
$('#play').onclick=openMenu;
$('#start').onclick=start;
function start(){gameAudio.cue('ui/confirm.ogg',.26);captive=Math.random()<.5?'roza':'pavel';pane('story');setStoryBeat(0,captive,hero);}
function nextStory(){if(storyBeat===0){gameAudio.cue('ui/confirm.ogg',.26);setStoryBeat(1,captive,hero);}else deploy();}
$('#deploy').onclick=nextStory;

function deploy(){passage=null;shake=0;shock=null;floor=0;room=0;paused=false;elapsed=0;tone=coreColors[Math.floor(Math.random()*coreColors.length)];player={hp:8,x:0,y:0,dx:1,dy:0,face:1,moveFace:1,attack:0,cd:0,skill:0,guard:0,dash:0,inv:0,walk:false,walkAge:0,combo:-1,lastSwing:-Infinity,flash:0,barrierAge:1.6};pane('arena');enter();passage={age:.4,floorChange:true,changed:true};gameAudio.startArena();gameAudio.cue('world/floor-transition.ogg',.48);}
const stats={bite:[2,59,48],runner:[1,108,49],ram:[4,48,66],spit:[2,57,51],boss:[18,44,138]};
function spawn(kind,x,y){const [hp,speed,size]=stats[kind];return{kind,x,y,hp,max:hp,speed,size,phase:'hunt',time:rand(.3,.9),angle:0,seq:0,id:++serial,flash:0,animationAge:0};}
function enter(){
  gate=0;shock=null;player.x=96;player.y=320;player.inv=.75;shots=[];cleared=false;
  player.attack=0;player.dash=0;player.guard=0;player.combo=-1;player.lastSwing=-Infinity;
  player.barrierAge=1.6;
  enterWorld(maps[floor][room],tone);
  enemies=roomMap.enemies.map(([kind,x,y])=>spawn(kind,x,y));
}
function finish(win){gameAudio.leaveArena();gameAudio.cue(win?'ui/victory.wav':'ui/defeat.wav',.57);pane('result');$('#ending').textContent=win?(captive==='pavel'?'Павел спасён!':'Роза спасена!'):'Связь потеряна';
  $('#message').textContent=win?'Капсула открыта. Ядро снова под контролем.':'Баги захватили комнату. Попробуй ещё раз.';
  $('#result').dataset.ending=win?captive:'loss';
  $('#result-state').textContent=win?'МИССИЯ ВЫПОЛНЕНА':'СИГНАЛ ПОТЕРЯН';
  showCopy($('#result'));}
function advance(){if(!passage)passage={age:0,floorChange:room===maps[floor].length-1,changed:false};}
function tickPassage(dt){
 passage.age+=dt;
 if(!passage.changed&&passage.age>=.4){
   if(floor===maps.length-1&&room===maps[floor].length-1){passage=null;finish(true);return;}
   if(++room===maps[floor].length){room=0;floor++;player.hp=Math.min(8,player.hp+3);}
   enter();passage.changed=true;
   if(passage.floorChange)gameAudio.cue('world/floor-transition.ogg',.48);
 }
 if(passage.age>=(passage.floorChange?2.15:.8))passage=null;
}
function command(key){
 if(screen==='title'){if(key==='ok')openMenu();return;}
 if(screen==='menu'){
   if(key==='left'||key==='right')chooseHero(hero==='mage'?'sword':'mage');
   else if(key==='ok')start();
   return;
 }
 if(screen==='story'){if(key==='ok')nextStory();return;}
 if(screen==='result'){if(key==='ok')$('#again').click();return;}
 if(key==='pause'){paused=!paused;gameAudio.setPaused(paused);return;}if(paused||passage||player.hp<=0)return;
 if(key==='skill'&&player.skill<=0){
   player.skill=1.35;
   if(hero==='sword'){player.dash=.16;player.inv=.22;gameAudio.cue('hero/dash.ogg');}
   else{player.guard=mageBarrierHoldUntil;player.barrierAge=0;gameAudio.cue('hero/shield-on.ogg');}
 }
}
const bindings={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'ok',Space:'ok',KeyZ:'ok',KeyX:'skill',ShiftLeft:'skill',ShiftRight:'skill',Escape:'pause'};
onkeydown=e=>{
  if(padDialog.open)return;
  const action=bindings[e.code];
  if(!action||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['audio-toggle','pad-setup','full'].includes(e.target.id)&&(e.code==='Enter'||e.code==='Space'))return;
  e.preventDefault();
  keys.add(e.code);
  if(!e.repeat)command(action);
};
onkeyup=e=>keys.delete(e.code);
function pauseArenaQuietly(){
  if(screen==='arena'&&!paused){
    paused=true;
    gameAudio.setPaused(true,false);
  }
}
onblur=()=>{keys.clear();waitPadRelease=true;pauseArenaQuietly();};
function obstructed(x,y,pad=0){return Boolean(obstacleAt(x,y,pad));}
function slide(o,angle,speed,dt){
 const dx=Math.cos(angle)*speed*dt,dy=Math.sin(angle)*speed*dt;
 const boss=o.kind==='boss';
 const x=clamp(o.x+dx,boss?83:bounds.left,boss?877:bounds.right),y=clamp(o.y+dy,boss?192:bounds.top,bounds.bottom);
 const oldX=o.x,oldY=o.y;
 if(!obstructed(x,o.y,9))o.x=x;
 if(!obstructed(o.x,y,9))o.y=y;
 if(boss)o.moving=Math.hypot(o.x-oldX,o.y-oldY)>.05;
}
function burst(o,color){debris(o,color,8);}
const enemyHits=['enemies/enemy-hit-2.mp3','enemies/enemy-hit-3.mp3'];
let nextEnemyHit=0;
function damage(e){
 if(e.hp<=0)return;
 e.hp--;
 if(gameAudio.cue(enemyHits[nextEnemyHit],.38,80,'enemy-hit')){
   nextEnemyHit=(nextEnemyHit+1)%enemyHits.length;
 }
 e.flash=actorClips[e.kind].hit[0];
 debris(e,enemyColors[e.kind],e.hp?5:19);
 flashAt(e);
 if(!e.hp){
   corpses.push({...e,t:0});
   if(e.kind==='boss'){
     gameAudio.cue('boss/death.wav',.49);
     for(const shot of shots)shot.t=0;shake=11;
   }else gameAudio.cue('enemies/enemy-death.wav',.34,110);
 }
}
function hurt(source=player){
 if(player.inv>0||player.hp<=0)return;
 if(player.guard>0){
   const angle=aim(player,source);
   const spot={x:player.x+Math.cos(angle)*29,y:player.y+Math.sin(angle)*29};
   debris(spot,'#72eadf');
   flashAt(spot);
   gameAudio.cue('hero/shield-block.ogg',.49,120);
   return;
 }
 player.hp--;shake=Math.max(shake,5);player.inv=1;player.flash=.18;
 gameAudio.cue('hero/player-hurt.ogg',.56);
 burst(player,'#ff836e');if(player.hp<=0){
   player.deathAge=0;
   player.walk=false;
   player.attack=player.dash=0;
   player.barrierAge=2;
   shock=null;
 }
}
function shoot(o,angle,friendly,speed,color){
 const type=friendly?o.spell:-1;
 const art=friendly?'mage':o.kind;
 const offset=friendly?17:0;
 shots.push({type,age:0,hits:new Set(),x:o.x+Math.cos(angle)*offset,y:o.y+Math.sin(angle)*offset,
   angle,friendly,art,speed,color,t:2.6});
}
function attack(){
 let angle=Math.atan2(player.dy,player.dx);
 const candidates=enemies.filter(e=>e.hp>0);
 const range=hero==='mage'?360:100;
 const near=candidates.filter(e=>dist(player,e)<range&&pathClear(player,e,solidProps()))
   .reduce((a,b)=>a&&dist(player,a)<dist(player,b)?a:b,null);
 if(near)angle=aim(player,near);
 player.swing=angle;
 player.face=Math.cos(angle)>=0?1:-1;
 if(hero==='sword')player.combo=elapsed-player.lastSwing<.72?(player.combo+1)%3:0;
 player.lastSwing=elapsed;
 if(hero==='mage')player.spell=Math.floor(Math.random()*mageSpellCount);
 const clip=hero==='mage'?'cast'+player.spell%3:'attack'+player.combo;
 player.attackLength=actorClips[hero][clip][0];
 player.cd=player.attack=player.attackLength;
 player.pendingHit=true;
 player.trailAge=0;
}
function advanceAttack(dt){
 if(player.attack<=0||player.dash>0)return;
 const progress=1-player.attack/player.attackLength;
 const reverse=player.combo===1?-1:1;
 if(hero==='sword'&&progress>=.22&&progress<=.78){
   player.trailAge-=dt;
   if(player.trailAge<=0){
     player.trailAge=.024;
     const a=player.swing+reverse*(progress-.5)*4;
     for(const radius of [34,52,66])digits(player.x+Math.cos(a)*radius,player.y+Math.sin(a)*radius,a);
   }
 }
 if(!player.pendingHit||progress<(hero==='mage'?mageCastRelease:.43))return;
 player.pendingHit=false;
 if(hero==='mage'){shoot(player,player.swing,true,410);return;}
 gameAudio.cue('hero/sword-swing.mp3',.60);
 const solids=solidProps();
 const reach=player.combo===2?76:65;
 const inArc=o=>Math.cos(aim(player,o)-player.swing)>.12;
 const targets=enemies.filter(e=>e.hp>0&&dist(player,e)<reach+e.size*.25&&inArc(e)&&pathClear(player,e,solids));
 const breakables=solids.filter(o=>o.max&&dist(player,o)<reach+16&&inArc(o)&&pathClear(player,o,solids.filter(p=>p!==o)));
 for(const e of targets)damage(e);
 for(const o of breakables)hitProp(o);
}
function enemyAI(e,dt){
 if(e.kind==='boss')e.moving=false;
 const d=dist(e,player), a=aim(e,player);e.time-=dt;e.flash-=dt;e.animationAge=(e.animationAge||0)+dt;e.strike=Math.max(0,(e.strike||0)-dt);
 if(e.phase==='rest'){if(e.time<=0){e.phase='hunt';e.animationAge=0;}return;}
 if(e.phase==='rush'){const oldX=e.x,oldY=e.y;slide(e,e.angle,480,dt);if(dist(e,player)<e.size*.32+13)hurt(e);if(Math.hypot(e.x-oldX,e.y-oldY)<dt*100||e.time<=0||e.x<=(e.kind==='boss'?83:43)||e.x>=(e.kind==='boss'?877:917)||e.y<=(e.kind==='boss'?192:150)||e.y>=493){e.phase='rest';e.time=enemyTiming[e.kind][1];if(e.kind==='ram')e.strike=.24;flashAt(e);burst(e,'#ffc177');if(screen==='arena')gameAudio.cue('enemies/ram-impact.wav',.39);}return;}
 if(e.phase==='warn'){if(e.time>0)return;
   if(e.move==='rush'){gameAudio.cue(e.kind==='ram'?'enemies/ram-start.wav':'boss/charge-start.wav',.38);e.phase='rush';e.time=e.kind==='ram'?.5:bossRushDuration;return;}
   if(e.move==='spit'){gameAudio.cue('enemies/spit-shot.ogg',.31);shoot(e,e.angle,false,178,'#abff72');}
   if(e.move==='ring'){gameAudio.cue('boss/ring-fire.wav',.45);for(let i=0;i<10;i++)shoot(e,e.angle+i*Math.PI/5,false,136,'#ff9762');}
   if(e.move==='slam'){gameAudio.cue('boss/slam.wav',.48);shake=9;shock={x:e.x,y:e.y,t:.34};}
   if(e.move==='bite')gameAudio.cue('enemies/bite.wav',.30,110);
   if(e.move==='slam'||e.move==='bite'){if(d<(e.move==='slam'?108:49)&&pathClear(e,player,solidProps()))hurt(e);burst(e,'#ffc277');}
   e.strike=.20;e.phase='rest';e.time=enemyTiming[e.kind][1];return;}
 const trigger={bite:39,runner:41,ram:285,spit:310,boss:350}[e.kind];
 if(d<trigger&&e.time<=0){
   e.move={bite:'bite',runner:'bite',ram:'rush',spit:'spit'}[e.kind];
   if(e.kind==='boss'){const list=e.hp<=e.max/2?['rush','slam','ring']:['rush','slam'];e.move=list[e.seq%list.length];if(e.move==='slam'&&d>104){slide(e,a,102,dt);return;}e.seq++;}
   if(e.kind==='spit'&&!pathClear(e,player,solidProps())){
     slide(e,walkAround(e,player),e.speed,dt);return;
   }
   e.angle=a;e.phase='warn';e.animationAge=0;e.time=enemyTiming[e.kind][0];return;}
 const direction=walkAround(e,player);
 const weave=e.kind==='runner'&&!e.corner?.65*Math.sin(elapsed*8+e.id):0;
 const retreat=e.kind==='spit'&&!e.corner&&d<155?Math.PI:0;
 slide(e,direction+weave+retreat,e.speed,dt);
}
// Keep a cluster readable while preserving charge trajectories and collision sizes.
function spreadBugs(dt){
  for(let i=0;i<enemies.length;i++){
    const a=enemies[i];
    if(a.hp<=0||a.phase!=='hunt')continue;
    for(const b of enemies.slice(i+1)){
      if(b.hp<=0||b.phase!=='hunt')continue;
      const gap=dist(a,b), desired=(a.size+b.size)*.26;
      if(gap>=desired)continue;
      const angle=gap<.01?a.id:aim(a,b);
      const speed=(desired-gap)*4;
      slide(a,angle+Math.PI,speed,dt);slide(b,angle,speed,dt);
    }
  }
}
function update(dt,input){
 if(player.hp<=0){
   player.deathAge+=dt;
   shake=Math.max(0,shake-35*dt);
   tickEffects(dt);
   if(player.deathAge>=heroDeathDuration)finish(false);
   return;
 }
 if(passage){tickPassage(dt);return;}
 elapsed+=dt;player.barrierAge+=dt;shake=Math.max(0,shake-30*dt);if(shock){shock.t-=dt;if(shock.t<=0)shock=null;}
 if(cleared){
   const nextGate=Math.min(1,gate+dt*2.7);
   if(gate<=.85&&nextGate>.85)gameAudio.cue('world/gate-open.ogg',.44);
   gate=nextGate;
 }
 for(const k of ['attack','cd','skill','guard','dash','inv','flash'])player[k]=Math.max(0,player[k]-dt);
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=input.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),y=input.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
 player.walk=Math.hypot(x,y)>.1;
 if(player.walk&&player.dash<=0){const a=Math.atan2(y,x);player.dx=Math.cos(a);player.dy=Math.sin(a);if(Math.abs(x)>.1)player.moveFace=player.face=Math.sign(x);}
 if(player.walk)player.walkAge+=dt;
 if(player.walk||player.dash>0)slide(player,Math.atan2(player.dy,player.dx),player.dash>0?570:204,dt);
 if((input.fire||keys.has('KeyZ')||keys.has('Space'))&&player.cd<=0&&player.dash<=0)attack();
 advanceAttack(dt);
 for(const e of enemies){if(e.hp>0)enemyAI(e,dt);if(screen!=='arena'||player.hp<=0)return;}
 spreadBugs(dt);
 for(const s of shots){if(s.t<=0)continue;s.age+=dt;s.t-=dt;const drift=s.type===1?Math.cos(s.age*18)*110*dt:0;s.x-=Math.sin(s.angle)*drift;s.y+=Math.cos(s.angle)*drift;s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;
 const contact=obstacleAt(s.x,s.y);
 if(contact){if(s.friendly)hitProp(contact);else flashAt(s);s.t=0;if(screen!=='arena'||player.hp<=0)return;continue;}
 if(s.friendly){const hit=enemies.find(e=>e.hp>0&&!s.hits.has(e.id)&&dist(e,s)<e.size*.33+6);if(hit){damage(hit);s.hits.add(hit.id);if(s.type!==2||s.hits.size>=2)s.t=0;}}
 else if(dist(s,player)<20){hurt(s);s.t=0;if(screen!=='arena'||player.hp<=0)return;}}
 updateWorld(dt);if(screen!=='arena'||player.hp<=0)return;
 shots=shots.filter(s=>s.t>0&&s.x>28&&s.x<933&&s.y>130&&s.y<507);enemies=enemies.filter(e=>e.hp>0);
 if(!enemies.length&&!corpses.some(e=>e.kind==='boss')&&!cleared){cleared=true;shots=[];gameAudio.cue('world/room-cleared.ogg',.42);}
 if(cleared&&gate>.85&&player.x>893&&Math.abs(player.y-316)<39)advance();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(x,y,xx,yy,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function circle(x,y,r,color,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();}}
function label(str,x,y,size,color='#e7f2ef',align='left'){ctx.font='bold '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);}
function roomArt(){
 drawWorldFloor();drawTraps();
 drawRoomGate(floor,gate,elapsed);
}
function enemyCue(e){if(e.phase!=='warn')return;const c='#ff9473';
 if(e.move==='rush'||e.move==='spit'){const len=e.move==='rush'?600:320;line(e.x,e.y,e.x+Math.cos(e.angle)*len,e.y+Math.sin(e.angle)*len,'#ff815750',e.move==='rush'?24:4);}
 else circle(e.x,e.y,e.move==='slam'?108:e.move==='ring'?75:44,c);}
function drawBattleFx(name,index,x,y,size,angle=0,offset=0,alpha=1){
 ctx.save();
 ctx.globalAlpha*=alpha;
 ctx.translate(Math.round(x),Math.round(y));
 ctx.rotate(angle);
 sheetFrame(name,index,-size/2+offset,-size/2,size);
 ctx.restore();
}
function enemyMotionEffect(e){
 if(e.kind==='ram'&&e.phase==='rush'){
   drawBattleFx('ram-crash-fx',2,e.x,e.y,110,e.angle,-28,.75);
 }
 if(!(e.strike>0))return;
 const {x,y,angle,kind,strike}=e;
 const progress=1-strike/(kind==='ram'?.24:.20);
 const frame=Math.floor(clamp(progress,0,.99)*3);
 if(kind==='bite')drawBattleFx('bite-strike-fx',frame,x,y-5,94,angle,25,1-progress);
 if(kind==='runner')drawBattleFx('runner-dash-fx',frame,x,y,100,angle,-25,1-progress);
 if(kind==='ram')drawBattleFx('ram-crash-fx',Math.min(frame,1),x,y+5,118,0,0,1-progress);
}
function bugPose(bug){
 const {kind,phase,time}=bug;
 const [warn]=enemyTiming[kind];
 const duration=actorClips[kind].attack[0];
 if(phase==='warn'){
   const release=kind==='spit'?1:kind==='ram'?.5:.55;
   return ['attack',duration*release*clamp(1-time/warn,0,1)];
 }
 if(phase==='rush')return ['attack',duration*(.5+.5*clamp(1-time/.5,0,1))];
 if(bug.strike>0&&(kind==='bite'||kind==='runner')){
   return ['attack',duration*(1-.45*bug.strike/.2)];
 }
 return ['walk',0];
}
const mageBarrierHoldUntil=.8;
const mageBarrierEnd=mageBarrierHoldUntil+actorClips.mage.barrierOff[0];
function mageBarrierPose(age){
 const activation=actorClips.mage.barrierOn[0];
 if(age<activation)return ['barrierOn',age];
 if(age<mageBarrierHoldUntil)return ['barrierHold',age-activation];
 return ['barrierOff',age-mageBarrierHoldUntil];
}
function drawMageEffects(o){
 if(o.hp<=0)return;
 if(o.barrierAge<mageBarrierEnd){
   const age=o.barrierAge;
   const activation=actorClips.mage.barrierOn[0];
   const progress=age<mageBarrierHoldUntil?clamp(age/activation,0,1):
     clamp((mageBarrierEnd-age)/actorClips.mage.barrierOff[0],0,1);
   drawBattleFx('mage-barrier-fx',Math.min(5,Math.floor(progress*6)),o.x,o.y-19,108,0,0,progress*.8);
 }
 if(o.attack>0){
   const progress=1-o.attack/o.attackLength;
   const frame=Math.floor(progress/mageCastRelease*3);
   if(frame<3)drawBattleFx('mage-cast-fx'+o.spell%3,frame,o.x,o.y+5,93,0,0,.8);
 }
}
function flightFrame(age,fps){
 const last=14;
 const tick=Math.floor(age*fps);
 if(tick<=last)return tick;
 // After launch, loop the developed forms without flashing back to the initial spark.
 const span=10;
 const phase=(tick-last)%(span*2);
 return last-Math.min(phase,span*2-phase);
}
function drawProjectile(shot){
 const {art,type,age,x,y,angle,color}=shot;
 if(art==='mage'){
   const [bolt,trail]=mageFlightArt[type%3];
   const frame=flightFrame(age,36);
   const trailDistance=24+27*Math.min(1,age*9);
   // Offsets keep the arrow tip aligned with the hit coordinates and the trail behind it.
   ctx.save();
   ctx.globalCompositeOperation='screen';
   drawBattleFx(trail,frame,x,y-12,128,angle,-trailDistance-41,.86);
   drawBattleFx(bolt,frame,x,y-12,110,angle,-31);
   ctx.restore();
 }else if(art==='spit'){
   drawBattleFx('spit-bolt',flightFrame(age,28),x,y-10,79,angle,-21);
 }else{
   glow(ctx,x,y,24,color,.35);
   circle(x,y,8,color+'55',true);
   circle(x,y,4,color,true);
 }
}
function drawFallenHero(o,kind,size,facing){
 const t=o.deathAge*1.05/heroDeathDuration, motion=!reduced.matches;
 const fall=clamp((t-.08)/.36,0,1);
 const tilt=fall*fall;
 const x=o.x-(motion?o.face*12*fall:0), y=o.y+12;
 ctx.save();
 ctx.globalAlpha=clamp((.93-t)/.4,0,1);
 if(motion){
   if(t<.09)ctx.filter='brightness(2)';
   ctx.translate(x,y-7*tilt-5*Math.sin(Math.PI*fall));
   ctx.rotate(-o.face*tilt*1.48);
   ctx.translate(-o.x,-y);
 }
 drawClip(kind,'idle',0,o.x,o.y,size,facing);
 ctx.restore();
 if(!motion)return;
 const u=clamp((t-.42)/.58,0,1);
 ctx.save();
 ctx.globalAlpha=Math.sin(Math.PI*u);
 for(let i=0;i<18;i++){
   const px=x-o.face*(i*17%39)+Math.sin(i*7)*u*14;
   const py=y-4-(i*11%13)-u*(20+i*19%35);
   rect(Math.round(px),Math.round(py),i%3+2,i%3+2,i%3?'#ff9576':'#fff0c8');
 }
 ctx.restore();
}
// Frame ranges follow the attack timer, including an early collision with a wall.
const bossAttackFrames={
 rush:{warn:[0,11],rush:[11,29],rest:[29,40]},
 slam:{warn:[0,11],rest:[11,24]}
};
function bossPose(boss){
 const {phase,move,time,animationAge,angle,flash,moving}=boss;
 if(phase!=='hunt'){
   const frames=bossAttackFrames[move]?.[phase];
   if(frames){
     const [warn,rest]=enemyTiming.boss;
     const duration={warn,rush:bossRushDuration,rest}[phase];
     const [first,end]=frames;
     const frame=first+Math.min(end-first-1,Math.floor(clamp(1-time/duration,0,1)*(end-first)));
     const age=(frame+.5)/bossAtlas.frames[move]*actorClips.boss[move][0];
     return [move,age,move==='rush'&&Math.cos(angle)<0?-1:1];
   }
   if(move==='ring')return ['ring',animationAge,1];
 }
 if(flash>0)return ['hit',actorClips.boss.hit[0]-flash,1];
 if(moving)return ['walk',animationAge,Math.cos(aim(boss,player))<0?-1:1];
 return ['idle',animationAge,1];
}
function render(){
 ctx.imageSmoothingEnabled=false;ctx.save();if(shake&&!reduced.matches)ctx.translate(Math.round(rand(-shake,shake)),Math.round(rand(-shake,shake)));roomArt();for(const e of enemies){enemyCue(e);enemyMotionEffect(e);}
 for(const o of roomProps)if(!o.broken)propShadow(o);
 for(const a of [player,...enemies])if(a!==player||player.hp>0||player.deathAge<heroDeathDuration*.6/1.05)contact(ctx,a.x,a.y+10,a===player?21:a.size*.5,a===player?6:a.size*.12);
 const actors=[...enemies,...roomProps,...corpses,player].sort((a,b)=>a.y-b.y);
 for(const o of actors){
   if(o.width){drawProp(o);continue;}
   const me=o===player,dead=!me&&o.hp<=0;
   const kind=me?hero:o.kind;
   const size=me?62:o.size*(kind==='boss'?1.09:1.39);
   const face=me?player.face:Math.cos(o.phase==='hunt'?aim(o,player):o.angle)>=0?1:-1;
   let clip='walk',age=o.animationAge||0,facing=face;
   if(me&&o.hp<=0){
     drawFallenHero(o,kind,size,kind==='sword'?face:-face);
     continue;
   }
   if(me){
     if(o.dash>0&&kind==='sword'){clip='dash';age=(.16-o.dash)*2;}
     else if(o.attack>0){
       if(kind==='mage'){
         clip='cast'+o.spell%3;
         const progress=1-o.attack/o.attackLength;
         // Bring the sixth pose in on the same tick as the projectile.
         const releasePose=5/7;
         const pose=progress<mageCastRelease?progress/mageCastRelease*releasePose:
           releasePose+(progress-mageCastRelease)/(1-mageCastRelease)*(1-releasePose);
         age=pose*o.attackLength;
       }else{clip='attack'+o.combo;age=o.attackLength-o.attack;}
     }else if(kind==='mage'&&!o.walk&&o.barrierAge<mageBarrierEnd){
       [clip,age]=mageBarrierPose(o.barrierAge);
     }else if(!o.walk){clip='idle';age=elapsed;}
     else age=o.walkAge;
     if(kind==='mage'){
       if(clip==='walk')facing=-o.moveFace;
       else if(clip==='idle')facing=-face;
       else if(o.attack>0)facing=Math.cos(o.swing)<0?-1:1;
     }
   }else if(dead){clip='death';age=o.t;if(kind==='boss')facing=1;}
   else if(kind==='boss'){[clip,age,facing]=bossPose(o);}
   else if(o.flash>0){clip='hit';age=actorClips[kind].hit[0]-o.flash;}
   else if(o.phase!=='hunt'){[clip,age]=bugPose(o);}
   ctx.save();
   if(me&&o.flash>0)ctx.filter='brightness(1.7)';
   const offset=me&&o.flash>0?-face*3:0;
   if(me&&kind==='mage')drawMageEffects(o);
   drawClip(kind,clip,age,o.x+offset,o.y,size,facing);
   if(dead&&kind!=='boss'){
     const fade=(o.t/actorClips[kind].death[0]-.62)/.38;
     if(fade>=0){
       ctx.globalAlpha=.42*(1-fade);
       drawBattleFx('bug-dissolve-fx',Math.floor(fade*5),o.x,o.y-8,108);
     }
   }
   if(kind==='boss'&&!dead&&o.hp<=o.max/2){
     const glow=.55+.35*Math.sin(elapsed*10);
     ctx.globalAlpha=glow;
     const x=o.x,y=o.y-36;
     circle(x,y,6,'#ff624f',true);
     line(x-23,y-21,x-13,y-12,'#ffd678');
     line(x-13,y-12,x-24,y-6,'#ff9b62');
     line(x+17,y-18,x+28,y-7,'#ff9b62');
   }
   ctx.restore();
   if(!me&&!dead&&kind!=='boss'&&o.hp<o.max){rect(o.x-13,o.y-size*.75,26,3,'#16252c');rect(o.x-13,o.y-size*.75,26*o.hp/o.max,3,'#f28a78');}
 }
 drawWorldEffects();
 for(const shot of shots)drawProjectile(shot);
 if(shock)circle(shock.x,shock.y,15+(1-shock.t/.34)*100,'#ffc38f');
 ctx.restore();rect(0,0,960,58,'#101a27');label('Этаж '+(floor+1)+' — Комната '+(room+1),26,29,21);label(roomMap.name,27,49,14,'#adcac7');
 for(let i=0;i<8;i++)rect(693+i*29,23,24,13,i<player.hp?'#f78378':'#314453');
 label(hero==='mage'?'Барьер':'Рывок',693,54,13);rect(765,44,154,6,'#344957');rect(765,44,154*(1-player.skill/1.35),6,'#82e1cb');
 const boss=enemies.find(e=>e.kind==='boss');if(boss){rect(288,515,384,13,'#314450');rect(290,517,380*boss.hp/boss.max,9,'#ff775f');label('БОСС-СЕРВЕР',480,509,13,'#fff','center');}
 if(passage){const t=passage.age,end=passage.floorChange?2.15:.8;
 const opacity=Math.min(1,t/.4,(end-t)/.4);ctx.save();ctx.globalAlpha=clamp(opacity,0,1);rect(0,0,960,540,'#0c1522');
 if(passage.floorChange&&passage.changed){label('ЭТАЖ '+(floor+1),480,225,18,'#ffb888','center');label(floorNames[floor],480,287,50,'#fff1d5','center');line(424,316,536,316,'#77c9be');}ctx.restore();}
 if(paused){rect(0,0,960,540,'#08131be8');label('Пауза',480,263,48,'#ecfff7','center');label(pauseKeyLabel+' — продолжить',480,302,18,'#b3c9cf','center');}
}
menuUI();let last=performance.now();
function frame(now){const dt=Math.min(.034,(now-last)/1000);last=now;const input=pollController();if(screen==='arena'){if(!paused)update(dt,input);if(screen==='arena')render();}else if(screen==='story'||screen==='result')paintSceneEffects(now,screen,reduced.matches);requestAnimationFrame(frame);}
requestAnimationFrame(frame);

