'use strict';

const heroDeathDuration=1.2;
const $=s=>document.querySelector(s), canvas=$('#arena canvas'), ctx=canvas.getContext('2d');
const combatFloors=[
 [maps[0][2],'tv',['roomdoor',183,76,58,80]],
 [maps[1][0]],
 [maps[1][2],'poster',['door',600,77,57,80]],
 [maps[2][0]],
 [maps[2][1],'fridge',['door',187,72,59,80]]
].map(([map,replaced,door],index)=>({
 ...map,
 level:index+2,
 commonDecor:door?map.commonDecor.map(item=>item[0]===replaced&&
   (replaced!=='fridge'||item[1]===189)?door:item):map.commonDecor
}));
combatFloors.unshift(firstFloor);
const roofBreach={x:480,y:413,landingX:340,rx:91,ry:37,breakTime:1.55,gripTime:2.55,climbTime:3.58,landTime:4.48,endTime:5.25};
const breachRim=[[-1.20,-.11],[-.96,-.41],[-1.03,-.70],[-.57,-.61],[-.46,-1.03],[-.25,-.86],
 [.01,-1.22],[.17,-.87],[.59,-1.01],[.55,-.56],[.92,-.65],[1.14,-.27],[.92,-.01],[1.19,.25],
 [.84,.43],[.78,.76],[.45,.66],[.22,1.08],[-.11,.90],[-.37,1.18],[-.51,.71],[-.89,.83],[-.80,.39],[-1.12,.28]];
const breachSounds=[
 [.24,'underfloor',.53,4],[.97,'brace',.57,8],[roofBreach.breakTime,'breach',.75,22],
 [roofBreach.gripTime,'grip',.61,8],[roofBreach.climbTime,'servo',.58,3],[roofBreach.landTime,'landing',.64,13]
];
const roof={name:'Крыша Неймарка',props:[],hazards:[],enemies:[['boss',roofBreach.x,roofBreach.y]],capsuleX:480,capsuleY:320};
const capsuleArt={};
for(const name of ['roza','pavel']){
 const locked=new Image(), freed=new Image();
 locked.src='assets/'+name+'-lock.png';
 freed.src='assets/'+name+'-free.png';
 capsuleArt[name]={locked,freed};
}
// Trace the PNGs in source pixels so the scenery behind the figures stays transparent.
const freedSilhouette={
 pavel:[[87,39],[92,36],[97,39],[103,38],[106,31],[109,32],[114,39],[121,36],[123,39],
   [121,48],[123,55],[124,66],[121,76],[129,82],[132,87],[138,89],[141,76],[143,68],
   [139,66],[136,62],[136,56],[139,53],[144,53],[144,50],[149,51],[155,51],[154,56],
   [156,60],[154,67],[150,70],[145,90],[147,93],[145,101],[140,104],[136,120],[136,125],
   [131,127],[128,124],[129,119],[134,101],[126,102],[126,113],[122,117],[127,130],[133,133],
   [130,138],[120,140],[114,135],[109,126],[103,124],[96,125],[91,135],[83,138],[79,134],
   [78,124],[70,121],[62,119],[59,124],[55,122],[52,116],[53,106],[58,101],[71,94],
   [70,90],[65,87],[63,81],[61,77],[62,73],[65,70],[69,69],[69,66],[72,65],[74,68],
   [75,75],[80,77],[87,73],[85,65],[86,60],[86,51],[90,47]],
 roza:[[83,52],[86,46],[94,43],[96,40],[101,39],[102,36],[107,36],[112,41],[118,45],[122,53],
   [125,58],[123,64],[122,73],[119,77],[127,77],[133,75],[138,71],[135,67],[133,55],[137,52],
   [136,46],[141,45],[145,47],[148,43],[153,44],[157,47],[163,48],[166,53],[169,57],[168,64],
   [164,68],[160,71],[151,77],[149,83],[151,89],[147,93],[143,91],[140,96],[135,94],[133,88],
   [127,91],[124,93],[122,103],[126,110],[130,119],[131,126],[126,130],[129,134],[128,138],
   [118,140],[112,138],[111,134],[88,134],[87,138],[81,139],[78,136],[77,131],[71,126],
   [69,120],[71,115],[65,110],[60,105],[57,113],[53,115],[50,110],[50,102],[55,96],[63,92],
   [71,88],[75,85],[70,82],[65,80],[61,77],[61,73],[63,69],[67,69],[70,68],[74,71],
   [77,75],[82,77],[86,76],[83,72],[81,66],[82,60]]
};
const openCapsuleParts=[
 [[7,19],[15,14],[25,8],[42,4],[76,4],[92,8],[101,13],[104,18],[105,28],[96,30],[88,27],
   [79,25],[53,23],[36,24],[29,27],[21,25],[10,23]],
 [[8,19],[15,19],[26,22],[37,25],[38,117],[32,122],[15,126],[8,123]],
 [[14,125],[36,118],[58,120],[70,121],[79,125],[80,136],[67,140],[36,139],[20,136],[11,132]]
];
const pavelMouthPixels=[
 ['966954','b38269','9c6c57','875d4f','84594d','956352','b28069','c09079','92614f'],
 ['b4806b','895b4c','ce987f','dcaa91','deac92','cc957d','8f6051','c28d75','aa7663'],
 ['dfaa90','e6af95','e3ab91','e5ad93','e7ae94','e9ae95','e7ac94','ecb09a','daa38b']
];
let rescueAge=0;
let breachAge=0;
let roofArrivals=[];
const bossSlamRadius=148;
const bossFanAngles=[-.48,-.32,-.16,0,.16,.32,.48];
const bossAttacks=['rush','vortex','slam','fan','ring','pulse','cross'];
const bossFrenzy=['vortex','pulse','fan','rush','cross','ring','slam'];
const clawWindup=1.55,clawRelease=.65,clawReturn=.72,clawStagger=.48;
function flightDuration(){
 const orbit=difficulty===difficultyModes.easy?4.4:5.8;
 return clawRelease+orbit+clawReturn+(bossClawPivots.length-1)*clawStagger;
}
const clawDockStagger=.34;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let passage=null,gate=0,shake=0,shock=null;
let elevator=null;
const lift={x:960,y:275,size:82,doorX:930,centerX:1001,centerY:316,
  closeTime:.4,rideTime:2.8,openTime:.45};
const mageSpellCount=6;
const mageCastRelease=.47;
const mageChargeTime=.72;
const difficultyModes={
  easy:{label:'Лёгкий',bossHp:48,warning:1.25,bossRecovery:1.22,waveBreak:.65,waveHeal:1,liftHeal:4,
    swordSpeed:204,mageSpeed:204,swordCooldown:0,swordReach:0,mageTap:.75,mageCooldown:.34},
  medium:{label:'Средний',bossHp:64,warning:1.12,bossRecovery:1.11,waveBreak:.50,waveHeal:.5,liftHeal:3.5,
    swordSpeed:200,mageSpeed:194,swordCooldown:.03,swordReach:3,mageTap:.75,mageCooldown:.38},
  hard:{label:'Сложный',bossHp:96,warning:1,bossRecovery:1,waveBreak:.35,waveHeal:0,liftHeal:3,
    swordSpeed:196,mageSpeed:183,swordCooldown:.06,swordReach:3,mageTap:.67,mageCooldown:.43}
};
let selectedDifficulty='easy',difficulty=difficultyModes.easy,attackTapped=false;
const mageWeaponOffsets=[[32,-25],[25,-24],[30,-24]];
const bugRange={bite:39,runner:41,ram:240,spit:310,boss:350};
const enemyTiming={bite:[.25,.35],runner:[.20,.25],ram:[.7,1.2],spit:[.45,.4],boss:[.85,.85]};
const bossRushDuration=1.25;
function enemyWarnTime(kind){return enemyTiming[kind][0]*difficulty.warning;}
const enemyColors={bite:'#ff6556',runner:'#a8ef61',ram:'#d99d68',spit:'#b080ec',boss:'#ff795e'};
const keys=new Set();
let hero='sword', captive=null, screen='title', floor=0, player, enemies=[], shots=[], cleared=false, paused=false, elapsed=0, tone, serial=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), rand=(a,b)=>a+Math.random()*(b-a);
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const indoorBounds={left:43,right:917,top:150,bottom:493};
let bounds=indoorBounds;
const pauseOverlay=$('#pause-overlay');
const pauseToggle=$('#arena-pause');
const pauseButtons=[$('#resume'),$('#pause-menu'),$('#pause-controls')];
const difficultyButtons=[...document.querySelectorAll('[data-difficulty]')];
const menuButtons=()=>[heroCards.find(card=>card.dataset.class===hero),...difficultyButtons,$('#start'),$('#preview-roof')];
document.addEventListener('focusin',event=>{
  for(const button of document.querySelectorAll('[data-ui-focus]')){
    if(button!==event.target)button.removeAttribute('data-ui-focus');
  }
});
function focusMenuItem(element){
  for(const button of [...heroCards,...menuButtons(),...pauseButtons]){
    button.toggleAttribute('data-ui-focus',button===element);
  }
  element.focus({preventScroll:true});
}
function moveMenuFocus(buttons,direction){
  const index=buttons.indexOf(document.activeElement);
  focusMenuItem(buttons[index<0?0:(index+direction+buttons.length)%buttons.length]);
}
function pane(id){
  screen=id;
  gameAudio.setMenuHero(id==='menu'?hero:null);
  for(const name of ['title','menu','story','arena','result'])$('#'+name).hidden=name!==id;
  pauseToggle.hidden=id!=='arena';
  if(id!=='arena'){
    pauseOverlay.hidden=true;
    pauseToggle.setAttribute('aria-expanded','false');
  }
  const primary={menu:menuButtons()[0],story:$('#deploy'),result:$('#retry').hidden?$('#again'):$('#retry')};
  if(primary[id])focusMenuItem(primary[id]);
  else if(id==='arena')document.activeElement?.blur();
}
function menuUI(){
  document.querySelectorAll('[data-class]').forEach(b=>b.classList.toggle('chosen',b.dataset.class===hero));
  for(const card of heroCards)card.setAttribute('aria-pressed',String(card.dataset.class===hero));
  for(const button of difficultyButtons)button.setAttribute('aria-pressed',String(button.dataset.difficulty===selectedDifficulty));
}
function chooseHero(nextHero){
  if(hero!==nextHero)gameAudio.cue('ui/select-double.wav',.28);
  hero=nextHero;
  if(screen==='menu')gameAudio.setMenuHero(hero);
  menuUI();
}
for(const card of heroCards)card.onclick=()=>chooseHero(card.dataset.class);
for(const button of difficultyButtons)button.onclick=()=>{
  const next=button.dataset.difficulty;
  if(selectedDifficulty!==next)gameAudio.cue('ui/select-double.wav',.28);
  selectedDifficulty=next;
  menuUI();
  focusMenuItem(button);
};
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});};
$('#again').onclick=openMenu;
$('#retry').onclick=()=>deploy(floor);
function openMenu(){gameAudio.cue('ui/confirm.ogg',.26);pane('menu');menuUI();}
$('#play').onclick=openMenu;
$('#start').onclick=start;
function start(){gameAudio.cue('ui/confirm.ogg',.26);captive=Math.random()<.5?'roza':'pavel';pane('story');setStoryBeat(0,captive,hero);}
function nextStory(){if(storyBeat===0){gameAudio.cue('ui/confirm.ogg',.26);setStoryBeat(1,captive,hero);}else deploy();}
$('#deploy').onclick=nextStory;

$('#preview-roof').onclick=()=>{
 captive=Math.random()<.5?'roza':'pavel';
 deploy(combatFloors.length);
};
function deploy(startFloor=-1){
 passage=null;shake=0;shock=null;floor=startFloor;paused=false;elapsed=0;
 difficulty=difficultyModes[selectedDifficulty];
 pauseOverlay.hidden=true;
 combatHud.reset();
 $('#attack-hint').textContent=hero==='mage'?'Нажать — выстрел · удерживать и отпустить — заряд':'Атака';
 $('#ability-hint').textContent=hero==='mage'?'Барьер':'Рывок';
 tone=coreColors[Math.floor(Math.random()*coreColors.length)];
 player={hp:8,x:0,y:0,dx:1,dy:0,face:1,moveFace:1,attack:0,cd:0,skill:0,guard:0,dash:0,inv:0,walk:false,walkAge:0,combo:-1,lastSwing:-Infinity,flash:0,barrierAge:1.6};
 pane('arena');enter();
 if(roomMap===roof){
   player.x=843;player.y=316;player.face=player.moveFace=-1;
 }else passage={age:.4,floorChange:true,changed:true};
 gameAudio.startArena();gameAudio.cue('world/floor-transition.ogg',.48);
}
const stats={bite:[2,59,48],runner:[1,108,49],ram:[4,48,66],spit:[2,57,51],boss:[64,90,178]};
function spawn(kind,x,y){
 const [baseHp,speed,size]=infectedKinds[kind]?.stats??stats[kind];
 const hp=kind==='boss'?difficulty.bossHp:baseHp;
 return {kind,x,y,hp,max:hp,speed,size,phase:'hunt',time:rand(.3,.9),angle:0,seq:0,id:++serial,flash:0,animationAge:0};
}
function enter(){
  elevator=null;gate=0;shock=null;rescueAge=0;breachAge=0;player.x=96;player.y=320;player.inv=.75;shots=[];cleared=false;
  player.attack=0;player.dash=0;player.guard=0;player.combo=-1;player.lastSwing=-Infinity;
  player.barrierAge=1.6;
  resetAttackInput();
  const nextMap=floor===-1?entrance:combatFloors[floor]??roof;
  bounds=nextMap.limits??indoorBounds;
  if(nextMap.start)Object.assign(player,nextMap.start);
  enterWorld(nextMap,tone);
  gameAudio.setRoofMusic(nextMap===roof?'intro':null);
  infectedCombat.reset();
  waves.reset();
  roofArrivals=[];
  enemies=roomMap===roof?roomMap.enemies.map(([kind,x,y])=>spawn(kind,x,y)):[];
}
function finish(win,fell=false){gameAudio.leaveArena();gameAudio.cue(win?'ui/victory.wav':'ui/defeat.wav',.57);
  $('#retry').hidden=win||difficulty!==difficultyModes.easy;
  $('#again span').hidden=!$('#retry').hidden;
  pane('result');$('#ending').textContent=win?(captive==='pavel'?'Павел спасён!':'Роза спасена!'):fell?'Ты упал!':'Связь потеряна';
  $('#message').textContent=win?'Капсула открыта. Ядро снова под контролем.':fell?'Но никогда не поздно снова встать':'Баги захватили комнату. Попробуй ещё раз.';
  $('#result').dataset.ending=win?captive:fell?'fall-'+hero:'loss';
  $('#result-state').textContent=win?'МИССИЯ ВЫПОЛНЕНА':'СИГНАЛ ПОТЕРЯН';
  showCopy($('#result'));}
function liftOpening(){
 if(!elevator)return gate;
 const {age,arrived}=elevator;
 const arrivalTime=lift.closeTime+lift.rideTime;
 return clamp(arrived?(age-arrivalTime)/lift.openTime:1-age/lift.closeTime,0,1);
}
function tickElevator(dt){
 elevator.age+=dt;
 if(!elevator.arrived&&elevator.age>=lift.closeTime+lift.rideTime){
   const ride=elevator;
   floor++;
   player.hp=Math.min(8,player.hp+difficulty.liftHeal);
   enter();
   elevator=ride;
   elevator.arrived=true;
   gameAudio.setElevatorRide(false);
   player.x=lift.centerX;player.y=lift.centerY;
   player.face=player.moveFace=-1;
 }
}
function tickPassage(dt){
 passage.age+=dt;
 if(passage.fromEntrance&&!passage.changed&&passage.age>=.4){
   floor=0;
   if(difficulty===difficultyModes.easy)player.hp=Math.min(8,player.hp+1);
   enter();
   passage.changed=true;
 }
 if(passage.age>=passageDuration())passage=null;
}
function passageDuration(){
 return passage.fromEntrance?1.42:passage.floorChange?2.15:.8;
}
function command(key){
 if(screen==='title'){if(key==='ok')openMenu();return;}
 if(screen==='menu'){
   const active=document.activeElement;
   if(key==='left'||key==='right'){
     if(difficultyButtons.includes(active)){
       const direction=key==='left'?-1:1;
       const index=difficultyButtons.indexOf(active);
       difficultyButtons[(index+direction+difficultyButtons.length)%difficultyButtons.length].click();
     }
     else{chooseHero(key==='left'?'sword':'mage');focusMenuItem(menuButtons()[0]);}
   }else if(key==='up'||key==='down')moveMenuFocus(menuButtons(),key==='up'?-1:1);
   else if(key==='ok'){
     if(active===$('#preview-roof')||difficultyButtons.includes(active))active.click();
     else start();
   }
   return;
 }
 if(screen==='story'){if(key==='ok')nextStory();return;}
 if(screen==='result'){
   const buttons=$('#retry').hidden?[$('#again')]:[$('#retry'),$('#again')];
   if(['up','down','left','right'].includes(key))moveMenuFocus(buttons,key==='up'||key==='left'?-1:1);
   if(key==='ok')(buttons.includes(document.activeElement)?document.activeElement:buttons[0]).click();
   return;
 }
 if(key==='pause'){setArenaPaused(!paused);return;}
 if(paused){
   if(['up','down','left','right'].includes(key))moveMenuFocus(pauseButtons,key==='up'||key==='left'?-1:1);
   else if(key==='ok')(pauseButtons.includes(document.activeElement)?document.activeElement:pauseButtons[0]).click();
   return;
 }
 if(passage||elevator||player.hp<=0)return;
 if(key==='skill'&&player.skill<=0){
   player.skill=combatHud.abilityTime;
   if(hero==='sword'){player.dash=.16;player.inv=Math.max(player.inv,.22);gameAudio.cue('hero/dash.ogg');}
   else{player.guard=barrierDuration();player.barrierAge=0;gameAudio.cue('hero/shield-on.ogg');}
 }
}
const bindings={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'ok',Space:'ok',KeyZ:'ok',KeyX:'skill',ShiftLeft:'skill',ShiftRight:'skill',Escape:'pause'};
onkeydown=e=>{
  if(padDialog.open)return;
  if(screen==='arena'&&paused&&e.code==='Tab'){
    e.preventDefault();
    moveMenuFocus(pauseButtons,e.shiftKey?-1:1);
    return;
  }
  const action=bindings[e.code];
  if(!action||e.altKey||e.ctrlKey||e.metaKey)return;
  const combatKey=screen==='arena'&&!paused&&isAttackKey(e.code);
  if(!combatKey&&(e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement&&
      e.target.dataset.class!==hero)return;
  e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);
  if(combatKey&&!passage&&!elevator&&player.hp>0&&
      (roomMap!==roof||breachAge>=roofBreach.endTime&&!cleared))attackTapped=true;
  command(action);
};
onkeyup=e=>keys.delete(e.code);
function setArenaPaused(value,audible=true){
  paused=value;
  pauseOverlay.hidden=!value;
  pauseToggle.setAttribute('aria-expanded',String(value));
  keys.clear();
  resetAttackInput();
  gameAudio.setPaused(value,audible);
  if(value){
    if(audible)focusMenuItem(pauseButtons[0]);
  }else{
    waitPadRelease=true;
    document.activeElement?.blur();
  }
}
pauseToggle.onclick=()=>setArenaPaused(!paused);
pauseButtons[0].onclick=()=>setArenaPaused(false);
pauseButtons[1].onclick=()=>{paused=false;gameAudio.leaveArena();openMenu();};
function pauseArenaQuietly(){if(screen==='arena'&&!paused)setArenaPaused(true,false);}
onblur=()=>{keys.clear();waitPadRelease=true;pauseArenaQuietly();};
function obstructed(x,y,pad=0){return Boolean(obstacleAt(x,y,pad));}
function slide(o,angle,speed,dt){
 const dx=Math.cos(angle)*speed*dt,dy=Math.sin(angle)*speed*dt;
 const boss=o.kind==='boss';
 const throughLift=roomMap!==entrance&&roomMap!==firstFloor&&o===player&&liftOpening()>.85&&Math.abs(o.y-lift.centerY)<=27;
 const x=clamp(o.x+dx,boss?138:bounds.left,throughLift?lift.x+lift.size-10:boss?822:bounds.right);
 const throughDoor=roomMap===entrance&&o===player&&gate>.85&&insideEntranceDoor(x);
 const throughFirstLift=roomMap===firstFloor&&o===player&&liftOpening()>.85&&insideFirstLift(x);
 const top=boss?232:throughDoor?entrance.door.inside:throughFirstLift?firstFloor.lift.insideY:bounds.top;
 const y=x>bounds.right?clamp(o.y+dy,lift.centerY-27,lift.centerY+27):clamp(o.y+dy,top,boss?474:bounds.bottom);
 const oldX=o.x,oldY=o.y;
 if(!obstructed(x,o.y,9))o.x=x;
 if(!obstructed(o.x,y,9))o.y=y;
 if(boss)o.moving=Math.hypot(o.x-oldX,o.y-oldY)>.05;
}
function burst(o,color){debris(o,color,8);}
const enemyHits=['enemies/enemy-hit-2.mp3','enemies/enemy-hit-3.mp3'];
let nextEnemyHit=0;
function damage(e,source,amount=1,spellHit=false){
 if(e.hp<=0||e.submerged||infectedCombat.blocks(e,source))return;
 const dealt=amount*(e.armorExposed?2:1);
 e.hp=Math.max(0,Math.round((e.hp-dealt)*100)/100);
 if(spellHit&&e.kind!=='boss'){
   gameAudio.cue('hero/mage-shell-hit.wav',.49,65);
 }else if(gameAudio.cue(enemyHits[nextEnemyHit],.38,80,'enemy-hit')){
   nextEnemyHit=(nextEnemyHit+1)%enemyHits.length;
 }
 e.flash=actorClips[e.kind].hit[0];
 debris(e,infectedKinds[e.kind]?.color??enemyColors[e.kind],e.hp?5:19);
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
   resetAttackInput();
   player.barrierAge=2;
   shock=null;
 }
}
function shoot(o,angle,friendly,speed,color,charge=0){
 const type=friendly?o.spell:-1;
 const art=friendly?'mage':o.kind;
 const weaponOffset=friendly?mageWeaponOffsets[type%3][0]*o.castFace:0;
 shots.push({type,age:0,hits:new Set(),x:o.x+weaponOffset,y:o.y,
   angle,friendly,art,speed,color,charge,t:2.6});
}
function isAttackKey(code){return code==='KeyZ'||code==='Space';}
function resetAttackInput(){
 attackTapped=false;
 if(player){
   player.charging=false;
   player.charge=0;
   player.queuedCharge=null;
 }
}
function handleAttackInput(dt,input){
 const held=input.fire||keys.has('KeyZ')||keys.has('Space');
 const ready=player.cd<=0&&player.dash<=0;
 if(hero==='sword'){
   if(ready&&(held||attackTapped)){
     attackTapped=false;
     attack();
   }
   return;
 }
 if(held){
   const previous=player.charge;
   player.charging=true;
   player.charge=Math.min(1,previous+dt/mageChargeTime);
   if(previous<1&&player.charge===1)gameAudio.cue('ui/confirm.ogg',.20);
 }else if(player.charging||attackTapped){
   player.queuedCharge=Math.max(player.queuedCharge??0,player.charge);
   player.charging=false;
   player.charge=0;
 }
 attackTapped=false;
 if(ready&&player.queuedCharge!==null){
   const charge=player.queuedCharge;
   player.queuedCharge=null;
   attack(charge);
 }
}
function attack(charge=0){
 let angle=Math.atan2(player.dy,player.dx);
 const candidates=enemies.filter(e=>e.hp>0&&!e.submerged);
 const range=hero==='mage'?360:100;
 const near=candidates.filter(e=>dist(player,e)<range&&pathClear(player,e,solidProps()))
   .reduce((a,b)=>a&&dist(player,a)<dist(player,b)?a:b,null);
 if(near)angle=aim(player,near);
 player.swing=angle;
 player.face=Math.cos(angle)>=0?1:-1;
 if(hero==='sword')player.combo=elapsed-player.lastSwing<.72?(player.combo+1)%3:0;
 player.lastSwing=elapsed;
 if(hero==='mage'){
   player.spell=Math.floor(Math.random()*mageSpellCount);
   player.castCharge=charge;
   player.castFace=player.face;
   const [weaponX]=mageWeaponOffsets[player.spell%3];
   if(near)player.swing=aim({x:player.x+weaponX*player.castFace,y:player.y},near);
 }
 const clip=hero==='mage'?'cast'+player.spell%3:'attack'+player.combo;
 player.attackLength=actorClips[hero][clip][0];
 player.attack=player.attackLength;
 player.cd=hero==='mage'?difficulty.mageCooldown+(charge>=1?.08:0):
   player.attackLength+difficulty.swordCooldown;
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
 if(hero==='mage'){
   const charge=player.castCharge;
   shoot(player,player.swing,true,365+125*charge,undefined,charge);
   gameAudio.cue(charge>=1?'hero/mage-cast-charged.wav':'hero/mage-cast.wav',charge>=1?.52:.43);
   return;
 }
 gameAudio.cue('hero/sword-swing.mp3',.60);
 const solids=solidProps();
 const reach=(player.combo===2?76:65)-difficulty.swordReach;
 const inArc=o=>Math.cos(aim(player,o)-player.swing)>.12;
 const targets=enemies.filter(e=>e.hp>0&&!e.submerged&&dist(player,e)<reach+e.size*.25&&inArc(e)&&pathClear(player,e,solids));
 const breakables=solids.filter(o=>o.max&&dist(player,o)<reach+16&&inArc(o)&&pathClear(player,o,solids.filter(p=>p!==o)));
 for(const e of targets){
   const finisher=player.combo===2;
   damage(e,player,finisher?1.5:1);
   if(finisher&&e.hp>0&&e.kind!=='boss'&&e.phase==='hunt')slide(e,aim(player,e),12,1);
 }
 for(const o of breakables)hitProp(o);
}
const roofBossActions={
 get player(){return player;},
 breach:roofBreach,
 walk(boss,dt){
   if(dist(boss,player)>220)slide(boss,walkAround(boss,player),boss.speed,dt);
 },
 cue(name,volume){gameAudio.cue('boss/'+name+'.wav',volume);},
 impact(amount){shake=Math.max(shake,amount);},
 hurt(source){hurt(source);},
 launchClaws(boss){
   boss.time=flightDuration();boss.clawSweep=0;boss.clawsLoose=1;
 },
 tickClaws(boss,dt){
   boss.time-=dt;
   tickClawVortex(boss,dt);
   return boss.phase==='rest';
 }
};
function enemyAI(e,dt){
 if(infectedKinds[e.kind]){infectedCombat.updateEnemy(e,dt);return;}
 if(e.kind==='boss'&&roomMap===roof){
   e.moving=false;e.flash-=dt;e.animationAge+=dt;
   roofBossCombat.update(e,dt,roofBossActions);
   return;
 }
 if(e.kind==='boss')e.moving=false;
 const d=dist(e,player), a=aim(e,player);e.time-=dt;e.flash-=dt;e.animationAge=(e.animationAge||0)+dt;e.strike=Math.max(0,(e.strike||0)-dt);
 if(e.phase==='vortex'){tickClawVortex(e,dt);return;}
 if(e.phase==='rest'){if(e.time<=0){e.phase='hunt';e.animationAge=0;}return;}
 if(e.phase==='rush'){const oldX=e.x,oldY=e.y;slide(e,e.angle,480,dt);if(dist(e,player)<e.size*.32+13)hurt(e);if(Math.hypot(e.x-oldX,e.y-oldY)<dt*100||e.time<=0||e.x<=(e.kind==='boss'?83:43)||e.x>=(e.kind==='boss'?877:917)||e.y<=(e.kind==='boss'?192:150)||e.y>=493){e.phase='rest';e.time=enemyTiming[e.kind][1];if(e.kind==='ram')e.strike=.24;flashAt(e);burst(e,'#ffc177');if(screen==='arena')gameAudio.cue('enemies/ram-impact.wav',.39);}return;}
 if(e.phase==='warn'){if(e.time>0)return;
   if(e.kind==='boss')gameAudio.cue('boss/robot-'+e.move+'.wav',.58);
   if(e.move==='vortex'){e.phase='vortex';e.time=flightDuration();e.clawSweep=0;e.clawsLoose=1;return;}
   if(e.move==='rush'){if(e.kind==='ram')gameAudio.cue('enemies/ram-start.wav',.38);e.phase='rush';e.time=e.kind==='ram'?.5:bossRushDuration;return;}
   if(e.move==='spit'){gameAudio.cue('enemies/spit-shot.ogg',.31);shoot(e,e.angle,false,178,'#abff72');}
   if(e.move==='ring'||e.move==='fan'){
     if(e.move==='ring'){
       for(let i=0;i<16;i++)shoot(e,e.angle+i*Math.PI/8,false,188,'#ff9762');
     }else{
       for(const offset of bossFanAngles)shoot(e,e.angle+offset,false,270,'#ff6378');
     }
   }
   if(e.move==='cross'){
     for(let i=0;i<4;i++){
       for(const spread of [-.11,0,.11])shoot(e,e.angle+i*Math.PI/2+spread,false,220,'#a4aaff');
     }
   }
   if(e.move==='pulse'){
     const target=e.target;
     shock={...target,t:.34,color:'#bb93ff',radius:78};
     burst(target,'#bb93ff');
     if(dist(player,target)<78)hurt(e);
   }
   if(e.move==='slam'){shake=12;shock={x:e.x,y:e.y,t:.34};}
   if(e.move==='bite')gameAudio.cue('enemies/bite.wav',.30,110);
   if(e.move==='slam'||e.move==='bite'){if(d<(e.move==='slam'?bossSlamRadius:49)&&pathClear(e,player,solidProps()))hurt(e);burst(e,'#ffc277');}
   e.strike=.20;e.phase='rest';e.time=enemyTiming[e.kind][1];return;}
 const trigger=bugRange[e.kind];
 if(d<trigger&&e.time<=0){
   e.move={bite:'bite',runner:'bite',ram:'rush',spit:'spit'}[e.kind];
   if(e.kind==='boss'){
     const list=e.hp<=e.max/2?bossFrenzy:bossAttacks;
     e.move=list[e.seq%list.length];
     if(e.move==='slam'&&d>bossSlamRadius-15){slide(e,a,102,dt);return;}
     if(e.move==='pulse'||e.move==='vortex')e.target={x:player.x,y:player.y};
     if(e.hp<=e.max/2&&!e.enraged){
       e.enraged=true;
       gameAudio.cue('boss/robot-frenzy.wav',.62);
     }else gameAudio.cue(e.move==='vortex'?'boss/robot-brace.wav':'boss/robot-warn.wav',.44);
     e.seq++;
   }
   if(e.kind==='spit'&&!pathClear(e,player,solidProps())){
     slide(e,walkAround(e,player),e.speed,dt);return;
   }
   e.angle=a;e.phase='warn';e.animationAge=0;e.time=e.move==='vortex'?clawWindup:enemyWarnTime(e.kind);return;}
 const direction=walkAround(e,player);
 const weave=e.kind==='runner'&&!e.corner?.65*Math.sin(elapsed*8+e.id):0;
 const retreat=e.kind==='spit'&&!e.corner&&d<155?Math.PI:0;
 slide(e,direction+weave+retreat,e.speed,dt);
}
function clawHome(boss,index){
 const [x,y]=bossClawPivots[index],origin=bossSpriteOrigin(boss.x,boss.y,bossBodySize(boss));
 return {x:origin.x+x*origin.scale,y:origin.y+y*origin.scale};
}
function clawOrbitPoint(boss,index,time){
 const target=boss.roofCombat?.run?.target??boss.target;
 const direction=index%2===0?-1:1, lane=Math.floor(index/2);
 const spin=direction*(time*(4.08+lane*.32)+lane*.92)+index*Math.PI;
 const radius=68+34*Math.sin(time*2.35+index);
 const x=480+direction*Math.cos(time*(1.31+lane*.16)+lane*.62)*349+(target.x-480)*.15;
 const y=320+direction*Math.sin(time*(1.76+lane*.1)+.74+lane*1.17)*116+(target.y-320)*.18;
 return {x:clamp(x+Math.cos(spin)*radius,48,912),
   y:clamp(y+Math.sin(spin)*radius*.69,151,489),spin};
}
function flyingClaw(boss,index,age){
 const home=clawHome(boss,index);
 const localAge=age-index*clawStagger;
 // Retract in the inverse order so the same illustrated sockets are used both ways.
 const finish=flightDuration()-index*(clawDockStagger+clawStagger);
 const orbitEnd=finish-clawReturn;
 const orbitAge=clamp(localAge-clawRelease,0,orbitEnd-clawRelease);
 const orbit=clawOrbitPoint(boss,index,orbitAge);
 const blend=clamp(Math.min(localAge/clawRelease,(finish-localAge)/clawReturn),0,1);
 const ease=blend*blend*(3-2*blend);
 const direction=index%2===0?-1:1;
 const snap=localAge>=0&&localAge<.32?Math.sin((localAge+.06)/.38*Math.PI):0;
 return {
   x:home.x+(orbit.x-home.x)*ease+direction*snap*19,
   y:home.y+(orbit.y-home.y)*ease-snap*12,
   rotation:orbit.spin*ease+direction*.23*snap,
   localAge,ease,orbitEnd,finish
 };
}
function tickClawVortex(boss,dt){
 if(boss.time<=0){
   boss.phase='rest';boss.time=1.2;
   gameAudio.cue('boss/robot-grip.wav',.5);
   return;
 }
 const age=flightDuration()-boss.time;
 const loose=Math.min(bossClawPivots.length,1+Math.floor(age/clawStagger));
 if(loose>boss.clawsLoose){
   boss.clawsLoose=loose;
   shake=Math.max(shake,7);
   gameAudio.cue('boss/robot-vortex.wav',.68);
 }
 const sweep=Math.floor(Math.max(0,age-clawRelease)/1.2);
 if(sweep>boss.clawSweep){
   boss.clawSweep=sweep;
   gameAudio.cue('boss/robot-vortex-sweep.wav',.44);
 }
 for(let i=0;i<bossClawPivots.length;i++){
   const claw=flyingClaw(boss,i,age);
   if(claw.localAge<clawRelease||claw.localAge>=claw.orbitEnd)continue;
   const previous=flyingClaw(boss,i,Math.max(age-dt,i*clawStagger+clawRelease));
   const dx=claw.x-previous.x,dy=claw.y-previous.y;
   const along=clamp(((player.x-previous.x)*dx+(player.y-previous.y)*dy)/(dx*dx+dy*dy||1),0,1);
   const contact={x:previous.x+dx*along,y:previous.y+dy*along};
   if(dist(contact,player)<25)hurt(contact);
 }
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
 if(elevator){
   tickElevator(dt);
   if(!elevator?.arrived||liftOpening()<=.85)return;
 }
 elapsed+=dt;player.barrierAge+=dt;shake=Math.max(0,shake-30*dt);if(shock){shock.t-=dt;if(shock.t<=0)shock=null;}
 if(cleared&&roomMap!==roof){
   const nextGate=Math.min(1,gate+dt*2.7);
   if(gate<=.85&&nextGate>.85)gameAudio.cue('world/gate-open.ogg',.44);
   gate=nextGate;
 }
 for(const k of ['skill','guard','dash','inv','flash'])player[k]=Math.max(0,player[k]-dt);
 if(player.dash<=0){
   player.attack=Math.max(0,player.attack-dt);
   player.cd=Math.max(0,player.cd-dt);
 }
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=input.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),y=input.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
 player.walk=Math.hypot(x,y)>.1;
 if(player.walk&&player.dash<=0){
   const a=Math.atan2(y,x);
   player.dx=Math.cos(a);player.dy=Math.sin(a);
   if(Math.abs(x)>.1){
     player.moveFace=Math.sign(x);
     if(hero!=='sword'||player.attack<=0)player.face=player.moveFace;
   }
 }
 if(player.walk)player.walkAge+=dt;
 const speed=hero==='mage'?difficulty.mageSpeed*(player.charging?.86:1):difficulty.swordSpeed;
 if(player.walk||player.dash>0)slide(player,Math.atan2(player.dy,player.dx),player.dash>0?570:speed*infectedCombat.mobility(),dt);
 if(elevator){
   if(player.x<=bounds.right){elevator=null;player.inv=.75;}
   return;
 }
 if(roomMap===roof){
   tickRoofBreach(dt);
   roofArrivals=roofArrivals.filter(arrival=>{
     if(!floorBurst.update(arrival,dt))return true;
     enemies.push(arrival.enemy);
     return false;
   });
   if(overRoofBreach(player)){finish(false,true);return;}
   if(breachAge<roofBreach.endTime)return;
 }
 if(roomMap===roof&&cleared){
   rescueAge+=dt;
   if(rescueAge>=3.8)finish(true);
   return;
 }
 handleAttackInput(dt,input);
 advanceAttack(dt);
 for(const e of enemies){if(e.hp>0)enemyAI(e,dt);if(screen!=='arena'||player.hp<=0)return;}
 spreadBugs(dt);
 for(const s of shots){if(s.t<=0)continue;s.age+=dt;s.t-=dt;const drift=s.type===1?Math.cos(s.age*18)*110*dt:0;s.x-=Math.sin(s.angle)*drift;s.y+=Math.cos(s.angle)*drift;s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;
 const contact=obstacleAt(s.x,s.y);
 if(contact){if(s.friendly)hitProp(contact,s.charge>=1?2:1);else flashAt(s);s.t=0;if(screen!=='arena'||player.hp<=0)return;continue;}
 if(s.friendly){
   const hit=enemies.find(e=>e.hp>0&&!e.submerged&&!s.hits.has(e.id)&&dist(e,s)<e.size*.33+5+s.charge*3);
   if(hit){
     const amount=s.charge>=1?3:s.charge>=.55?1.5:difficulty.mageTap;
     damage(hit,{x:s.x-Math.cos(s.angle)*30,y:s.y-Math.sin(s.angle)*30},amount,true);
     s.hits.add(hit.id);
     if(s.charge<1||s.hits.size>=2)s.t=0;
   }
 }
 else if(dist(s,player)<(infectedKinds[s.art]?12:20)){hurt(s);s.t=0;if(screen!=='arena'||player.hp<=0)return;}}
 infectedCombat.update(dt);
 if(player.hp<=0)return;
 updateWorld(dt);if(screen!=='arena'||player.hp<=0)return;
 shots=shots.filter(s=>s.t>0&&s.x>bounds.left-15&&s.x<bounds.right+16&&s.y>bounds.top-20&&s.y<bounds.bottom+14);
 enemies=enemies.filter(e=>e.hp>0);
 if(roomMap!==roof)waves.update(dt);
 else if(!roofArrivals.length&&!enemies.length&&!corpses.some(e=>e.kind==='boss')&&!cleared){cleared=true;shots=[];gameAudio.cue('world/room-cleared.ogg',.42);}
 const atriumLift=roomMap===firstFloor;
 const insideLift=atriumLift
   ? insideFirstLift(player.x)&&player.y<=firstFloor.lift.insideY+1
   : player.x>=lift.centerX;
 if(roomMap===entrance&&cleared&&gate>.85&&insideEntranceDoor(player.x)&&player.y<=entrance.door.inside+1){
   player.walk=false;player.dash=0;player.attack=0;
   resetAttackInput();
   passage={age:0,floorChange:true,changed:false,fromEntrance:true};
   gameAudio.cue('world/floor-transition.ogg',.48);
 }else if(roomMap!==entrance&&roomMap!==roof&&cleared&&gate>.85&&insideLift){
   player.x=atriumLift?firstFloor.lift.centerX:lift.centerX;
   player.y=atriumLift?firstFloor.lift.insideY:lift.centerY;
   player.walk=false;player.dash=0;player.attack=0;
   resetAttackInput();
   elevator={age:0,arrived:false,departureHp:player.hp};
   gameAudio.setElevatorRide(true);
   gameAudio.cue('world/floor-transition.ogg',.48);
 }
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(x,y,xx,yy,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function circle(x,y,r,color,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();}}
function label(str,x,y,size,color='#e7f2ef',align='left'){pixelText(ctx,str,x,y,size,color,align);}
function roomArt(){
 if(roomMap===entrance){drawEntrance();return;}
 if(roomMap===firstFloor){drawFirstFloor();return;}
 if(roomMap===roof){drawRoof();drawRoofBreach();}
 else{drawWorldFloor();drawTraps();}
 drawElevator();
}
function tickRoofBreach(dt){
 const {y,landingX,endTime}=roofBreach;
 if(breachAge>=endTime)return;
 const previous=breachAge;
 breachAge=Math.min(endTime,breachAge+dt);
 for(const [time,cue,volume,impact] of breachSounds){
   if(previous<time&&breachAge>=time){
     shake=Math.max(shake,impact);
     gameAudio.cue('boss/robot-'+cue+'.wav',volume);
   }
 }
 if(breachAge===endTime){
   gameAudio.setRoofMusic('fight');
   const boss=enemies[0];
   boss.x=landingX;
   boss.y=y-52;
   boss.time=.6;
   const corners=[[82,192],[878,192],[82,462],[878,462]];
   roofArrivals=corners.map(([x,y],i)=>
     floorBurst.create(spawn(i===0||i===3?'ram':'runner',x,y),1.2,i*.08));
   gameAudio.cue('boss/robot-frenzy.wav',.54);
 }
}
function overRoofBreach(actor){
 const {x,y,rx,ry,breakTime}=roofBreach;
 if(breachAge<roofBreach.endTime)return false;
 const px=(actor.x-x)/rx,py=(actor.y-y)/ry;
 let inside=false;
 for(let i=0,j=breachRim.length-1;i<breachRim.length;j=i++){
   const [ax,ay]=breachRim[i], [bx,by]=breachRim[j];
   if((ay>py)!==(by>py)&&px<(bx-ax)*(py-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}
function traceRoofBreach(scale=1,drop=0){
 const {x,y,rx,ry}=roofBreach;
 ctx.beginPath();
 for(const [i,[px,py]] of breachRim.entries()){
   const xx=Math.round(x+px*rx*scale),yy=Math.round(y+py*ry*scale+drop);
   if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
 }
 ctx.closePath();
}
function drawKitchenBelow(){
 const {x,y,rx,ry}=roofBreach;
 ctx.save();
 traceRoofBreach();
 ctx.clip();
 rect(x-120,y-52,240,106,'#22172f');
 for(let row=0;row<5;row++){
   for(let col=0;col<10;col++){
     const tile=(row+col)%2?'core-room-tile-a':'core-room-tile-b';
     worldImage(tile,x-120+col*24,y-12+row*12,24,12);
   }
 }
 worldImage('core-room-wall',x-115,y-49,230,40);
 worldImage('core-room-kitchen',x-79,y-34,110,33);
 worldImage('core-room-fridge',x+34,y-38,23,40);
 worldImage('core-room-wall-crack',x+57,y-30,43,26);
 worldImage('core-room-glitch-fracture',x-47,y+7,27,13);
 worldImage('core-room-glitch',x+23,y+5,20,16);
 glow(ctx,x-14,y-11,64,'#ef24cb',.44);
 glow(ctx,x+37,y+7,35,'#9b37ff',.38);
 roofBossFeatures.drawKitchen(ctx,enemies.find(enemy=>enemy.kind==='boss'),x,y);
 rect(x-rx*1.25,y+ry*.68,rx*2.5,28,'#211d36b0');
 ctx.restore();
}
function drawRoofBreach(){
 if(!breachAge)return;
 const {x,y,rx,ry,breakTime}=roofBreach;
 if(breachAge<breakTime){
   const progress=breachAge/breakTime;
   glow(ctx,x,y,48+38*progress,'#db5979',.35*progress);
   for(let i=0;i<11;i++){
     const a=i*Math.PI/4+.2;
     const dx=Math.cos(a)*rx*progress,dy=Math.sin(a)*ry*progress;
     line(x,y,x+dx*.53-5,y+dy*.43+4,'#101224',3);
     line(x+dx*.53-5,y+dy*.43+4,x+dx,y+dy,'#101224',2);
     if(progress>.5)line(x+dx*.66,y+dy*.56,x+dx*.91-7,y+dy*.52-8,'#65728a',1);
   }
   return;
 }
 for(const [scale,drop,color] of [[1.13,5,'#101728'],[1.08,0,'#8a9eb2'],[1.035,5,'#3c3444']]){
   traceRoofBreach(scale,drop);ctx.fillStyle=color;ctx.fill();
 }
 drawKitchenBelow();
 glow(ctx,x-12,y+5,118,'#c644fa',.23);
 for(let i=0;i<38;i++){
   const angle=i*2.39996,age=breachAge-breakTime;
   const progress=clamp((age-i%7*.045)/(.57+i%5*.13),0,1);
   const reach=1+(i%6)*.13;
   const px=x+Math.cos(angle)*rx*reach*progress;
   const py=y+Math.sin(angle)*ry*reach*progress;
   if(progress===1&&overRoofBreach({x:px,y:py}))continue;
   const lift=Math.sin(progress*Math.PI)*(30+i%6*12);
   const side=3+i%5*3;
   ctx.save();ctx.translate(Math.round(px),Math.round(py-lift));
   ctx.rotate(Math.round((angle+progress*4)*4)/4);
   rect(0,0,side,side*.6,'#1c2438');
   rect(0,-2,side-2,3,i%3===0?'#b9cbde':'#70839b');
   rect(1,1,side*.45,2,'#a47963');
   ctx.restore();
 }
}
function drawEmergingBoss(size){
 const {x,y,landingX,breakTime,gripTime,climbTime,landTime,endTime}=roofBreach;
 if(breachAge<breakTime)return;
 let clip,progress,offset,bodyX=x;
 if(breachAge<gripTime){
   progress=(breachAge-breakTime)/(gripTime-breakTime);
   clip='slam';offset=192-116*(1-(1-progress)**2);
 }else if(breachAge<climbTime){
   progress=(breachAge-gripTime)/(climbTime-gripTime);
   clip='rush';offset=76-88*progress*progress;
 }else if(breachAge<landTime){
   progress=(breachAge-climbTime)/(landTime-climbTime);
   clip='walk';offset=-12-40*progress-29*Math.sin(Math.PI*progress);
   bodyX=x+(landingX-x)*progress*progress*(3-2*progress);
 }else{
   progress=(breachAge-landTime)/(endTime-landTime);
   clip='slam';offset=-52+10*Math.sin(Math.PI*progress);
   bodyX=landingX;
 }
 ctx.save();
 ctx.beginPath();ctx.rect(12,58,936,y+21-58);ctx.clip();
 const pose=breachAge>=landTime?.55+progress*.44:progress*.97;
 drawClip('boss',clip,pose*actorClips.boss[clip][0],bodyX,y+offset,size,1);
 ctx.restore();
 for(const [start,count,reach] of [[breakTime,19,108],[gripTime,10,57],[landTime,15,114]]){
   const dust=(breachAge-start)/.72;
   if(dust<0||dust>=1)continue;
   ctx.save();ctx.globalAlpha=(1-dust)*.72;
   for(let i=0;i<count;i++){
     const direction=i%2===0?-1:1, spread=16+(i*17)%reach;
     const px=(start===landTime?landingX:x)+direction*(13+spread*dust);
     const py=(start===landTime?y-52:y)+(i*11)%23-24*dust;
     rect(Math.round(px),Math.round(py),3+i%5,2+i%3,i%4===0?'#ffc38b':'#9aa9bd');
   }
   ctx.restore();
 }
}
let roofBackdrop;
function drawRoof(){
 if(!roofBackdrop)roofBackdrop=paintRoofBackdrop();
 ctx.drawImage(roofBackdrop,0,58,1056,482);
 const time=reduced.matches?0:elapsed;
 for(const [x,y,phase] of [[169,461,0],[821,453,.47],[855,182,.24]]){
   for(let i=0;i<7;i++){
     const age=(time*.48+i*.16+phase)%1;
     const px=Math.round(x+age*38+Math.sin(age*7+i)*8);
     const py=Math.round(y-age*58);
     const width=4+Math.floor(age*13);
     ctx.save();ctx.globalAlpha=(1-age)*.18;
     rect(px-width/2,py,width,4,'#adc4d6');
     rect(px-width/2+3,py-2,width-2,3,'#adc4d6');
     ctx.restore();
   }
 }
}
function paintRoofBackdrop(){
 const art=document.createElement('canvas');
 art.width=528;art.height=241;
 const c=art.getContext('2d');
 function pixel(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
 function shape(points,color){
   c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
   for(const point of points.slice(1))c.lineTo(...point);
   c.closePath();c.fill();
 }
 const sky=c.createLinearGradient(0,0,0,80);
 sky.addColorStop(0,'#070d21');sky.addColorStop(.58,'#141d3d');sky.addColorStop(1,'#463956');
 pixel(0,0,528,241,sky);
 const moonlight=c.createRadialGradient(368,26,6,368,26,74);
 moonlight.addColorStop(0,'#758ed070');moonlight.addColorStop(1,'#758ed000');
 pixel(285,0,195,82,moonlight);
 for(let i=0;i<78;i++){
   const x=(i*127+13)%480,y=(i*37+7)%65;
   pixel(x,y,i%13===0?2:1,1,i%4===0?'#99aec7':'#4d6585');
 }
 for(const [x,y,w,h] of [[359,13,16,3],[355,16,25,5],[352,21,30,11],[355,32,25,6],[359,38,16,3]]){
   pixel(x,y,w,h,'#cad9ef');
 }
 pixel(367,19,7,3,'#a5b8db');pixel(357,29,8,2,'#a5b8db');pixel(369,33,8,4,'#a5b8db');
 for(const [x,y,w] of [[18,31,75],[264,28,63],[401,35,86]]){
   shape([[x,y],[x+8,y-3],[x+16,y-3],[x+21,y-8],[x+32,y-10],[x+42,y-7],
     [x+48,y-3],[x+w-8,y-1],[x+w,y+3],[x+13,y+4]],'#202e4a');
   pixel(x+19,y+1,w-34,2,'#2c3d57');
 }
 for(const [x,y,w] of [[24,27,105],[120,44,74],[258,20,60],[325,36,112],[401,49,78]]){
   pixel(x,y,w,2,'#25304d');pixel(x+7,y+2,w-18,3,'#202947');pixel(x+21,y+5,w-34,1,'#2d3856');
 }
 for(let layer=0;layer<3;layer++){
   for(let i=0;i<24;i++){
     const x=i*22-9+layer*7,y=42+layer*6+(i*13+layer*7)%18,w=13+(i*11)%12;
     pixel(x,y,w,82-y,['#2d304b','#20273e','#121d33'][layer]);
     pixel(x+2,y-2,w-5,2,['#41415a','#333d58','#52627b'][layer]);
     if(i%4===0)pixel(x+w-4,y-8,1,7,'#475775');
     if(i%7===0)pixel(x+w-4,y-8,1,1,'#fb8580');
     for(let row=y+4;row<75;row+=5){
       for(let col=x+3;col<x+w-2;col+=4){
         if((col*3+row+i)%7<3)pixel(col,row,2,2,layer===2?'#b18b83':'#5f5c79');
       }
     }
   }
 }
 for(let i=0;i<9;i++){
   const x=466+i*8,y=59+(i*29)%65,w=6+i%3*3;
   pixel(x,y,w,230-y,i%2?'#17233b':'#1c2b43');
   pixel(x+1,y-2,w-2,2,'#293b53');
   for(let row=y+6;row<214;row+=7){
     if((row+i)%5<3)pixel(x+2,row,w-4,1,i%3?'#3b5068':'#887372');
   }
 }
 const deck=c.createLinearGradient(0,57,0,241);
 deck.addColorStop(0,'#303d5c');deck.addColorStop(.55,'#263550');deck.addColorStop(1,'#121d34');
 pixel(7,53,466,177,deck);
 c.save();c.beginPath();c.rect(9,53,462,176);c.clip();
 for(let row=0;row<11;row++){
   const y=55+row*16;
   for(let col=0;col<17;col++){
     const x=-13+col*30+(row%2)*15, grain=(row*21+col*13)%8;
     shape([[x+2,y],[x+28,y],[x+30,y+2],[x+30,y+13],[x+28,y+15],[x+1,y+15],[x,y+13],[x,y+2]],'#141e31');
     shape([[x+2,y+1],[x+28,y+1],[x+29,y+3],[x+29,y+12],[x+27,y+14],[x+2,y+14],[x+1,y+12],[x+1,y+3]],
       ['#344157','#29374c','#303e53','#38465a'][grain%4]);
     pixel(x+4,y+1,21-grain,1,'#64789262');
     pixel(x+3,y+13,23,1,'#1b263b');
     pixel(x+3+grain*2,y+4+(grain%3),2+grain%2,1,'#9bacc426');
     if(grain<3)shape([[x+13,y+8],[x+17,y+8],[x+21,y+11],[x+19,y+11],[x+16,y+9]],'#222d3f');
   }
 }
 c.restore();
 for(const [x,y,w] of [[11,62,70],[119,59,43],[270,61,72],[390,58,79],[11,108,33],[429,200,40],[19,204,62],[103,211,74],[309,209,59],[388,215,73]]){
   shape([[x,y],[x+w-7,y],[x+w-7,y+2],[x+w,y+2],[x+w,y+5],
     [x+w-17,y+5],[x+w-17,y+7],[x+10,y+7],[x+10,y+5],[x,y+5]],'#6c87ab');
   pixel(x+5,y,w-15,2,'#b4c9e2');pixel(x+9,y-2,w-26,2,'#8faacc');
 }
 shape([[171,85],[302,85],[325,107],[325,163],[301,186],[168,186],[146,164],[146,107]],'#192840');
 shape([[172,89],[300,89],[321,109],[321,161],[299,182],[170,182],[150,162],[150,109]],'#334762');
 for(const y of [106,164]){
   for(let x=175;x<300;x+=9)pixel(x,y,5,1,'#719bb2');
 }
 for(const [x,y] of [[29,59],[105,59],[380,59],[449,59],[31,219],[448,219]]){
   const halo=c.createRadialGradient(x,y,0,x,y,27);
   halo.addColorStop(0,'#ffc28a77');halo.addColorStop(1,'#ffc28a00');
   pixel(x-27,y-27,54,54,halo);
   pixel(x-5,y-2,10,5,'#141d30');pixel(x-3,y-3,6,2,'#ffe0ae');
 }
 for(const y of [47,225]){
   pixel(7,y,466,8,'#1a263e');pixel(7,y,466,2,'#a1bbd7');
   for(let x=9;x<467;x+=19){
     pixel(x,y-2,11+x%5,3,'#c7daed');pixel(x,y+3,1,4,'#435974');
   }
 }
 pixel(7,55,3,170,'#647c9b');pixel(470,55,3,170,'#647c9b');
 pixel(7,233,466,8,'#080f22');pixel(7,233,466,1,'#2e405a');
 paintRoofFixtures(c,pixel,shape);
 pixel(184,52,111,12,'#172639');
 pixelText(c,'НЕЙМАРК',240,61,8,'#a5e1e4','center');
 return art;
}
function paintRoofFixtures(c,pixel,shape){
 function path(points,color,width){
   c.beginPath();c.moveTo(...points[0]);for(const point of points.slice(1))c.lineTo(...point);
   c.lineWidth=width;c.lineJoin='bevel';c.strokeStyle=color;c.stroke();
 }
 function duct(points,wide,bronze=false){
   path(points,'#101524',wide+4);
   path(points,bronze?'#574449':'#455570',wide);
   path(points,bronze?'#9c7772':'#889bb2',Math.max(1,wide-5));
   path(points,bronze?'#b18e80':'#63768f',1);
 }
 function vent(x,y,w,h,fan=false){
   pixel(x+2,y+3,w+2,h+2,'#101827');
   pixel(x,y,w,h,'#657487');pixel(x+2,y+2,w-4,h-4,'#273346');
   pixel(x+1,y+1,w-2,1,'#a4b8c5');
   if(fan){
     c.beginPath();c.arc(x+9,y+8,5,0,Math.PI*2);c.fillStyle='#111a28';c.fill();
     for(let i=0;i<3;i++)pixel(x+5,y+5+i*3,8,1,'#8596a7');
     pixel(x+w-6,y+5,3,2,'#e38b74');
   }else{
     for(let i=4;i<w-3;i+=3)pixel(x+i,y+4,1,h-8,'#8192a6');
   }
 }
 function drift(x,y,w,h){
   const edge=[[0,h-2],[Math.floor(w*.12),h-4],[Math.floor(w*.26),h-4],[Math.floor(w*.43),1],
    [Math.floor(w*.58),0],[Math.floor(w*.75),3],[Math.floor(w*.88),4],[w,h-1],[w-4,h],
    [Math.floor(w*.58),h+1],[Math.floor(w*.17),h]];
   shape(edge.map(([dx,dy])=>[x+dx+2,y+dy+3]),'#182839');
   shape(edge.map(([dx,dy])=>[x+dx,y+dy]),'#829bb2');
   shape(edge.slice(0,8).map(([dx,dy])=>[x+dx,y+dy]).concat([[x+w-6,y+h-3],[x+10,y+h-3]]),'#c4d6e5');
   pixel(x+Math.floor(w*.43),y+2,Math.max(3,Math.floor(w*.2)),1,'#e0edf3');
 }
 duct([[15,83],[56,83],[76,68],[76,56]],11);
 duct([[12,100],[44,100],[52,92],[52,82]],5,true);
 duct([[17,185],[27,185],[34,196],[60,196],[70,201]],8);
 duct([[421,62],[421,84],[435,98],[452,98],[452,116],[466,116]],5,true);
 duct([[408,199],[423,199],[432,207],[459,207],[466,202]],7);
 for(const [x,y] of [[40,78],[64,75],[49,192],[445,99],[441,204]]){
   pixel(x,y,3,8,'#233047');pixel(x+1,y,1,8,'#9fafbf');
 }
 vent(51,58,15,12);vent(341,57,20,15);
 vent(406,55,26,17,true);vent(73,193,23,16,true);vent(398,189,25,17,true);
 for(const [x,y] of [[35,48],[425,49]]){
   pixel(x,y-20,2,27,'#8797ad');pixel(x-2,y-14,6,3,'#414d67');
   pixel(x,y-21,2,2,'#f19c83');pixel(x-3,y+3,8,3,'#181e32');
 }
 for(const [x,y,w,h] of [[12,64,43,9],[17,105,28,10],[109,61,46,9],[50,146,34,10],[349,66,34,8],
   [411,58,45,9],[415,152,53,11],[15,203,44,12],[112,210,47,9],[309,211,52,10],[416,204,49,12]]){
   drift(x,y,w,h);
 }
 for(const [x,y] of [[24,60],[105,59],[381,59],[448,60],[26,218],[449,218]]){
   const r=y>100?23:30,halo=c.createRadialGradient(x,y,0,x,y,r);
   halo.addColorStop(0,'#ffd7a999');halo.addColorStop(.35,'#f3af7359');halo.addColorStop(1,'#e5926900');
   pixel(x-r,y-r,r*2,r*2,halo);
   pixel(x-7,y-4,14,9,'#17192a');pixel(x-6,y-3,12,7,'#785642');
   pixel(x-4,y-2,8,4,'#ffb86b');pixel(x-3,y-1,6,2,'#fff0c1');
 }
 for(const x of [98,379]){
   path([[x,226],[x,216],[x+48,216],[x+48,226]],'#171f32',4);
   path([[x,225],[x,216],[x+48,216],[x+48,225]],'#8196aa',2);
   for(let i=7;i<=42;i+=7)pixel(x+i,218,2,8,'#64788e');
   pixel(x+2,215,44,2,'#c7d8e6');
 }
 for(const y of [48,226]){
   for(const x of [17,49,106,158,195,257,312,376,422,451]){
     const height=3+(x*7+y)%7;
     shape([[x-2,y],[x+3,y],[x+2,y+height-2],[x,y+height]],'#9bb7ce');
     pixel(x,y+1,1,height-2,'#d7e6ed');
   }
 }
}
function capsuleOpening(){return clamp((rescueAge-.25)/1.05,0,1);}
function drawFreedArt(outlines,opening){
 const {capsuleX:x,capsuleY:y}=roof;
 const {freed}=capsuleArt[captive];
 if(opening<=0||!freed.naturalWidth)return;
 ctx.save();
 ctx.globalAlpha*=opening;
 ctx.translate(x-56,y-119);
 ctx.scale(.92,.92);
 ctx.beginPath();
 for(const outline of outlines){
   ctx.moveTo(...outline[0]);
   for(const point of outline.slice(1))ctx.lineTo(...point);
   ctx.closePath();
 }
 ctx.clip();
 ctx.drawImage(freed,0,0);
 ctx.restore();
}
function drawRescueCapsule(){
 const {capsuleX:x,capsuleY:y}=roof;
 const {locked}=capsuleArt[captive];
 contact(ctx,x,y+9,49,11);
 const opening=capsuleOpening();
 glow(ctx,x,y-43,78,cleared?'#8ce9ca':'#fb626d',.25);
 if(opening>=1||!locked.naturalWidth)return;
 ctx.save();
 ctx.globalAlpha=1-opening;
 ctx.beginPath();
 ctx.moveTo(x-31,y-121);ctx.lineTo(x+31,y-121);
 ctx.lineTo(x+41,y-112);ctx.lineTo(x+41,y-13);
 ctx.lineTo(x+47,y+5);ctx.lineTo(x+37,y+12);ctx.lineTo(x-37,y+12);
 ctx.lineTo(x-47,y+5);ctx.lineTo(x-41,y-13);ctx.lineTo(x-41,y-112);
 ctx.closePath();ctx.clip();
 ctx.drawImage(locked,43,5,94,133,x-47,y-121,94,133);
 if(captive==='pavel'){
   for(const [row,pixels] of pavelMouthPixels.entries()){
     for(const [column,color] of pixels.entries())rect(x-90+86+column,y-126+68+row,1,1,'#'+color);
   }
 }
 ctx.restore();
 if(opening>0){
   const shift=opening*32;
   rect(x-36-shift,y-101,4,91,'#b7e9ef');
   rect(x+32+shift,y-101,4,91,'#b7e9ef');
 }
}
const roofFlakes=Array.from({length:265},(_,i)=>{
 const seed=Math.sin((i+1)*127.1)*43758.5453;
 const offset=seed-Math.floor(seed);
 return {x:offset*960,y:(offset*127%1)*482,phase:offset*6.28,layer:i%5,drift:i%11};
});
function drawSnow(width=960){
 const time=reduced.matches?0:elapsed;
 for(const flake of roofFlakes){
   const near=flake.layer===0,middle=flake.layer<=2;
   const sway=Math.sin(time*.95+flake.phase)*(near?22:middle?13:7);
   const wind=(near?38:middle?23:12)+flake.drift;
   const x=Math.floor((flake.x*width/960+time*wind+sway+width)%width);
   const y=58+Math.floor((flake.y+time*((near?87:middle?49:23)+flake.drift*2))%482);
   if(near){
     rect(x-3,y-3,3,2,'#9bb7ea55');
     rect(x-1,y-1,4,3,'#c7daff95');
     rect(x,y,2,2,'#eef5ffe0');
   }else rect(x,y,middle?2:1,middle?2:1,middle?'#c2d5eea0':'#b8c9e977');
 }
}
function enemyCue(e){
 if(infectedKinds[e.kind]){infectedCombat.cue(e);return;}
 if(e.roofCombat){roofBossCombat.drawGround(ctx,e);if(e.move!=='vortex')return;}
 if(e.phase!=='warn')return;const c='#ff9473';
 if(e.move==='vortex'){
   const charge=clamp(1-e.time/clawWindup,0,1);
   for(let i=0;i<2;i++){
     const home=clawHome(e,i), entry=clawOrbitPoint(e,i,0);
     glow(ctx,home.x,home.y,30,'#f77a59',charge*.7);
     for(let step=0;step<1;step+=.12){
       const x=home.x+(entry.x-home.x)*step,y=home.y+(entry.y-home.y)*step;
       rect(x-1,y-1,3,3,'#ffb27b99');
     }
     circle(entry.x,entry.y,24,'#f8876655',true);
     circle(entry.x,entry.y,24,'#ffb487');
   }
 }else if(e.move==='rush'||e.move==='spit'){
   const rush=e.move==='rush', len=rush?600:320;
   const x=e.x+Math.cos(e.angle)*len, y=e.y+Math.sin(e.angle)*len;
   const progress=clamp(1-e.time/enemyWarnTime(e.kind),0,1);
   const green=Math.round(129+100*progress), blue=Math.round(87+107*progress);
   const opacity=.22+.68*progress;
   const gradient=ctx.createLinearGradient(e.x,e.y,x,y);
   gradient.addColorStop(0,`rgba(255,${green},${blue},${opacity})`);
   gradient.addColorStop(.35,`rgba(255,${green},${blue},${opacity*.42})`);
   gradient.addColorStop(.7,`rgba(255,${green},${blue},${opacity*.10})`);
   gradient.addColorStop(1,`rgba(255,${green},${blue},0)`);
   line(e.x,e.y,x,y,gradient,rush?24:4);
 }
 else if(e.move==='fan'){
   for(const offset of [-.48,0,.48]){
     const angle=e.angle+offset;
     line(e.x,e.y,e.x+Math.cos(angle)*380,e.y+Math.sin(angle)*380,'#ff637877',3);
   }
 }else if(e.move==='pulse'){
   const {x,y}=e.target;
   const progress=1-e.time/enemyTiming.boss[0];
   circle(x,y,78,'#ae88ff55',true);
   circle(x,y,78,'#d5bbff');
   circle(x,y,8+progress*70,'#c29bff');
 }else if(e.move==='cross'){
   for(let i=0;i<4;i++){
     const a=e.angle+i*Math.PI/2;
     line(e.x,e.y,e.x+Math.cos(a)*480,e.y+Math.sin(a)*480,'#a4aaff88',5);
   }
 }else circle(e.x,e.y,e.move==='slam'?bossSlamRadius:e.move==='ring'?85:44,c);}
function drawBattleFx(name,index,x,y,size,angle=0,offset=0,alpha=1,thickness=1){
 ctx.save();
 ctx.globalAlpha*=alpha;
 ctx.translate(Math.round(x),Math.round(y));
 ctx.rotate(angle);
 sheetFrame(name,index,-size/2+offset,-size*thickness/2,size,size*thickness);
 ctx.restore();
}
function drawVortexBoss(boss,size){
 const age=boss.phase==='warn'?-boss.time:boss.phase==='rest'?flightDuration():flightDuration()-boss.time;
 const claws=bossClawPivots.map((_,i)=>flyingClaw(boss,i,age));
 const loose=claws.map(claw=>claw.localAge>=0&&claw.localAge<claw.finish);
 const count=loose.filter(Boolean).length;
 const warning=boss.phase==='warn',run=boss.roofCombat?.run;
 const windup=run?run.spec.prep*run.timing:clawWindup;
 const progress=warning?clamp(1-boss.time/windup,0,1):clamp(age/flightDuration(),0,1);
 const returning=age>flightDuration()-(bossClawPivots.length-1)*clawDockStagger-clawReturn;
 const frame=roofBossAnimation.vortexFrame(warning,progress,count,returning);
 if(!roofBossAnimation.vortex(ctx,boss,size,frame))drawClip('boss','idle',0,boss.x,boss.y,size,1);
 const scale=bossSpriteScale(size);
 for(let i=claws.length-1;i>=0;i--){
   const claw=claws[i],home=clawHome(boss,i);
   const color=i%2?'#e98bff':'#ff785f',highlight=i%2?'#f9d6ff':'#ffdd9c';
   const charge=claw.localAge<.20?clamp((claw.localAge+.38)/.38,0,1):0;
   ctx.save();
   if(charge>0){
     const reach=7+charge*14;
     line(home.x,home.y,claw.x,claw.y,highlight,2);
     for(let j=0;j<5;j++){
       const angle=j*2.39+claw.localAge*6;
       rect(Math.round(home.x+Math.cos(angle)*reach),Math.round(home.y+Math.sin(angle)*reach),2,2,j%2?color:highlight);
     }
   }
   if(loose[i]){
     if(claw.localAge>clawRelease&&claw.localAge<claw.orbitEnd){
       for(let echo=7;echo>0;echo--){
         const past=flyingClaw(boss,i,Math.max(i*clawStagger,age-echo*.049));
         const next=flyingClaw(boss,i,Math.max(i*clawStagger,age-(echo-1)*.049));
         const intensity=1-echo/8;
         ctx.globalAlpha=intensity*.53;
         line(past.x,past.y,next.x,next.y,color,3+intensity*12);
         ctx.globalAlpha=intensity*.8;
         line(past.x,past.y,next.x,next.y,highlight,1+intensity*2);
       }
       ctx.globalAlpha=1;
       if(claw.localAge<claw.orbitEnd-.32){
         const next=flyingClaw(boss,i,age+.32);
         circle(next.x,next.y,21,color+'44',true);
         circle(next.x,next.y,21,color+'88');
       }
     }
     const returning=claw.localAge>=claw.orbitEnd;
     const pose=returning?3:claw.localAge<.22?0:claw.localAge<clawRelease?1:1+Math.floor(claw.localAge*8)%2;
     ctx.translate(Math.round(claw.x),Math.round(claw.y));
     ctx.rotate(claw.rotation);
     roofBossAnimation.claw(ctx,i,pose,scale*(84+claw.ease*6));
   }
   ctx.restore();
 }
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
 const warn=enemyWarnTime(kind);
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
function barrierDuration(){return difficulty===difficultyModes.easy?.8:difficulty===difficultyModes.medium?.75:.7;}
function barrierEnd(){return barrierDuration()+actorClips.mage.barrierOff[0];}
function mageBarrierPose(age){
 const activation=actorClips.mage.barrierOn[0];
 if(age<activation)return ['barrierOn',age];
 if(age<barrierDuration())return ['barrierHold',age-activation];
 return ['barrierOff',age-barrierDuration()];
}
function drawMageEffects(o){
 if(o.hp<=0)return;
 if(o.charging){
   const progress=o.charge;
   const face=Math.abs(o.dx)>.15?Math.sign(o.dx):o.moveFace;
   const [dx,dy]=mageWeaponOffsets[0];
   const x=Math.round(o.x+dx*.78*face),y=Math.round(o.y+dy-17);
   const full=progress>=1,color=full?'#fff0ae':'#73e8ff';
   const radius=7+Math.round(progress*8);
   for(let i=0;i<8;i++){
     if(i/8>progress&&!full)break;
     const a=i*Math.PI/4+(reduced.matches?0:elapsed*3);
     rect(Math.round(x+Math.cos(a)*radius)-1,Math.round(y+Math.sin(a)*radius)-1,3,3,color);
   }
   rect(x-3,y-3,6,6,'#1d535e');
   rect(x-2,y-2,4,4,color);
   if(full)rect(x-1,y-1,2,2,'#fff8e4');
 }
 if(o.barrierAge<barrierEnd()){
   const age=o.barrierAge;
   const activation=actorClips.mage.barrierOn[0];
   const progress=age<barrierDuration()?clamp(age/activation,0,1):
     clamp((barrierEnd()-age)/actorClips.mage.barrierOff[0],0,1);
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
   const [,weaponY]=mageWeaponOffsets[type%3];
   const frame=flightFrame(age,36);
   const trailDistance=24+27*Math.min(1,age*9);
   // Offsets keep the arrow tip aligned with the hit coordinates and the trail behind it.
   ctx.save();
   ctx.globalCompositeOperation='screen';
   const scale=.69+shot.charge*.44;
   drawBattleFx(trail,frame,x,y+weaponY,110*scale,angle,(-trailDistance-35)*scale,.72+shot.charge*.2,.72);
   drawBattleFx(bolt,frame,x,y+weaponY,94*scale,angle,-26*scale,1,.72);
   if(shot.charge>=1){
     const tip={x:x+Math.cos(angle)*6,y:y+weaponY+Math.sin(angle)*6};
     rect(Math.round(tip.x)-2,Math.round(tip.y)-2,4,4,'#fff0ad');
   }
   ctx.restore();
 }else if(infectedKinds[art]){
   const tipX=Math.round(x+Math.cos(angle)*6),tipY=Math.round(y+Math.sin(angle)*6);
   const tailX=Math.round(x-Math.cos(angle)*10),tailY=Math.round(y-Math.sin(angle)*10);
   line(tailX,tailY,tipX,tipY,color,7);
   rect(tipX-3,tipY-3,6,6,'#ffe4fd');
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
 rush:{clip:'rush',count:40,warn:[0,11],rush:[11,29],rest:[29,40]},
 slam:{clip:'slam',count:24,warn:[0,11],rest:[11,24]},
 pulse:{clip:'slam',count:24,warn:[0,8],rest:[8,24]},
 ring:{clip:'ring',count:12,warn:[0,5],rest:[5,12]},
 fan:{clip:'ring',count:12,warn:[1,6],rest:[6,11]},
 cross:{clip:'ring',count:12,warn:[0,7],rest:[7,12]}
};
function bossPose(boss){
 const {phase,move,time,animationAge,angle,flash,moving}=boss;
 if(phase!=='hunt'){
   const attack=bossAttackFrames[move];
   const frames=attack?.[phase];
   if(frames){
     const [warn,rest]=enemyTiming.boss;
     const duration={warn,rush:bossRushDuration,rest}[phase];
     const [first,end]=frames;
     const frame=first+Math.min(end-first-1,Math.floor(clamp(1-time/duration,0,1)*(end-first)));
     const age=(frame+.5)/attack.count*actorClips.boss[attack.clip][0];
     return [attack.clip,age,move==='rush'&&Math.cos(angle)<0?-1:1];
   }
 }
 if(flash>0)return ['hit',actorClips.boss.hit[0]-flash,1];
 if(moving)return ['walk',animationAge,Math.cos(aim(boss,player))<0?-1:1];
 return ['idle',animationAge,1];
}
function render(){
 rect(0,0,canvas.width,canvas.height,'#0a111a');
 ctx.imageSmoothingEnabled=false;ctx.save();if(shake&&!reduced.matches)ctx.translate(Math.round(rand(-shake,shake)),Math.round(rand(-shake,shake)));roomArt();if(roomMap!==roof){waves.drawGround();infectedCombat.draw();}for(const e of enemies){enemyCue(e);enemyMotionEffect(e);}
 for(const o of roomProps)if(!o.scenery&&!o.broken)propShadow(o);
 for(const a of [player,...enemies]){
   if(a.submerged)continue;
   if(a.kind==='boss'&&roomMap===roof&&breachAge<roofBreach.endTime){
     if(breachAge>=roofBreach.landTime)contact(ctx,roofBreach.landingX,roofBreach.y-42,a.size*.5,a.size*.12);
   }else if(a!==player||player.hp>0||player.deathAge<heroDeathDuration*.6/1.05){
     if(a!==player&&a.kind!=='boss'&&enemyOutlineColors[a.kind]){
       const radius={bite:.56,runner:.47,ram:.62,spit:.52}[a.kind]*a.size;
       ctx.save();
       ctx.globalAlpha=.68;
       contact(ctx,Math.round(a.x),Math.round(a.y)+11,radius,Math.round(a.size*.105));
       ctx.restore();
     }else contact(ctx,a.x,a.y+10,a===player?21:a.size*.5,a===player?6:a.size*.12);
   }
 }
 const actors=[...enemies,...roomProps.filter(o=>!o.scenery),...corpses,player];
 for(const arrival of roofArrivals)floorBurst.drawGround(arrival);
 actors.push(...(roomMap===roof?roofArrivals:waves.arriving()));
 if(roomMap===roof){
   const opening=capsuleOpening();
   drawFreedArt(openCapsuleParts,opening);
   actors.push({capsule:true,y:roof.capsuleY});
   // The freed portrait's feet are eight pixels below the anchor. Actor feet are 12 below theirs.
   if(opening>0)actors.push({freed:true,y:roof.capsuleY-4});
 }
 actors.sort((a,b)=>a.y-b.y);
 for(const o of actors){
   if(o.submerged)continue;
   if(o.capsule){drawRescueCapsule();continue;}
   if(o.freed){drawFreedArt([freedSilhouette[captive]],capsuleOpening());continue;}
   if(o.enemy){floorBurst.drawActor(o);continue;}
   if(o.width){drawProp(o);continue;}
   const me=o===player,dead=!me&&o.hp<=0;
   const kind=me?hero:o.kind;
   const size=me?62:kind==='boss'?bossBodySize(o):o.size*1.39;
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
     }else if(kind==='mage'&&!o.walk&&o.barrierAge<barrierEnd()){
       [clip,age]=mageBarrierPose(o.barrierAge);
     }else if(kind==='mage'&&o.charging&&!o.walk){
       clip='cast0';age=.04+o.charge*.075;
     }else if(!o.walk){clip='idle';age=elapsed;}
     else age=o.walkAge;
     if(kind==='mage'){
       if(clip==='walk')facing=-o.moveFace;
       else if(clip==='idle')facing=-face;
       else if(o.attack>0)facing=o.castFace;
     }
   }else if(infectedKinds[kind]){
     infectedCombat.drawEnemy(o,face);
     if(!dead&&o.hp<o.max){
       const top=Math.round(o.y-o.size*.82);
       rect(o.x-14,top,28,4,'#29193b');
       rect(o.x-13,top+1,Math.round(26*o.hp/o.max),2,infectedKinds[kind].color);
     }
     continue;
   }else if(dead){clip='death';age=o.t;if(kind==='boss')facing=1;}
   else if(kind==='boss'){[clip,age,facing]=bossPose(o);}
   else if(o.flash>0){clip='hit';age=actorClips[kind].hit[0]-o.flash;}
   else if(o.phase!=='hunt'){[clip,age]=bugPose(o);}
   ctx.save();
   if(me&&roomMap===firstFloor&&elevator){
     const {centerX}=firstFloor.lift;
     const gap=firstLiftLeafShift(liftOpening());
     ctx.beginPath();ctx.rect(centerX-gap,58,gap*2,canvas.height-58);ctx.clip();
   }
   if(me&&o.flash>0)ctx.filter='brightness(1.7)';
   const offset=me&&o.flash>0?-face*3:0;
   if(me&&kind==='mage')drawMageEffects(o);
   if(kind==='boss'){
     ctx.save();ctx.beginPath();ctx.rect(12,58,936,451);ctx.clip();
     const pose=!dead&&roofBossCombat.motion(o);
     if(!dead&&roomMap===roof&&breachAge<roofBreach.endTime)drawEmergingBoss(size);
     else if(!dead&&(o.phase==='vortex'||o.phase==='warn'&&o.move==='vortex'||
       o.move==='vortex'&&o.roofCombat?.state==='COOLDOWN'&&o.roofCombat.age<.30))drawVortexBoss(o,size);
     else if(pose){
       if(o.flash>0&&!reduced.matches)ctx.filter='brightness(1.16)';
       drawRoofBossRig(ctx,o,size,pose);
       ctx.filter='none';
       roofBossCombat.drawBody(ctx,o,size,pose);
     }
     else drawClip(kind,clip,age,o.x,o.y,size,facing);
     ctx.restore();
   }else drawClip(kind,clip,age,o.x+offset,o.y,size,facing);
   if(dead&&kind!=='boss'){
     const fade=(o.t/actorClips[kind].death[0]-.62)/.38;
     if(fade>=0){
       ctx.globalAlpha=.42*(1-fade);
       drawBattleFx('bug-dissolve-fx',Math.floor(fade*5),o.x,o.y-8,108);
     }
   }
   ctx.restore();
   if(!me&&!dead&&kind!=='boss'&&o.hp<o.max){rect(o.x-13,o.y-size*.75,26,3,'#16252c');rect(o.x-13,o.y-size*.75,26*o.hp/o.max,3,'#f28a78');}
 }
 drawWorldEffects();
 if(roomMap===roof||roomMap===entrance)drawSnow(roomMap===entrance?canvas.width:960);
 for(const shot of shots)drawProjectile(shot);
 if(shock)circle(shock.x,shock.y,15+(1-shock.t/.34)*((shock.radius??bossSlamRadius)-15),shock.color??'#ffc38f');
 if(elevator){
   ctx.save();ctx.globalAlpha=(1-liftOpening())*.65;
   rect(0,58,roomMap===firstFloor?canvas.width:lift.doorX-4,canvas.height-58,'#0a111a');ctx.restore();
   if(!elevator.arrived)drawLiftRide(elevator.age);
 }
 ctx.restore();
 const boss=enemies.find(e=>e.kind==='boss');
 const rescue=roomMap===roof&&cleared
   ? rescueAge<1.3?'Капсула открывается':captive==='pavel'?'Павел спасён!':'Роза спасена!'
   : null;
 combatHud.draw(ctx,canvas.width,{player,hero,floor,location:roomMap.name,rooftop:roomMap===roof,prologue:roomMap===entrance,boss,rescue,
   difficultyLabel:difficulty.label,clock:performance.now()/1000,reduced:reduced.matches});
 if(passage){const t=passage.age,end=passageDuration();
 const opacity=Math.min(1,t/.4,(end-t)/.4);ctx.save();ctx.globalAlpha=clamp(opacity,0,1);rect(0,0,canvas.width,canvas.height,'#0c1522');
 if(passage.floorChange&&passage.changed){label(roomMap===entrance?'ВХОД В КОРПУС':'ЭТАЖ '+(floor+1),480,225,18,'#ffb888','center');label('Неймарк',480,287,50,'#fff1d5','center');line(424,316,536,316,'#77c9be');}ctx.restore();}
}
menuUI();let last=performance.now();
function frame(now){const dt=Math.min(.034,(now-last)/1000);last=now;const input=pollController();if(screen==='arena'){if(!paused)update(dt,input);if(screen==='arena')render();}else if(screen==='story'||screen==='result')paintSceneEffects(now,screen,reduced.matches);requestAnimationFrame(frame);}
requestAnimationFrame(frame);

