'use strict';

const worldArt = {};
function loadWorldImage(name,file=name) {
  worldArt[name] = new Image();
  worldArt[name].src = 'assets/arcade/' + file + '.png';
}
const actorClips = {
  sword: {idle:[.33,1],walk:[.66,1],dash:[.32,0],attack0:[.22,0],attack1:[.24,0],attack2:[.29,0]},
  mage: {
    idle:[.33,1],walk:[.44,1],cast0:[.33,0],cast1:[.33,0],cast2:[.33,0],
    barrierOn:[.24,0],barrierHold:[.33,1],barrierOff:[.37,0]
  },
  bite: {walk:[.8,1],attack:[.55,0],hit:[.15,0],death:[.5,0]},
  runner: {walk:[.4,1],attack:[.35,0],hit:[.12,0],death:[.4,0]},
  ram: {walk:[1,1],attack:[.7,0],hit:[.2,0],death:[.8,0]},
  spit: {walk:[.8,1],attack:[.75,0],hit:[.15,0],death:[.6,0]},
  boss: {idle:[1.6,1],walk:[.8,1],rush:[1,0],slam:[1,0],ring:[1.05,0],hit:[.4,0],death:[1.65,0]}
};
// New boss sheets share a ground anchor, with room in each frame for attack effects.
const bossAtlas = {
  cell: 512, columns: 6, center: 256, ground: 336,
  legacyRingGround: 158,
  frames: {idle:24, walk:12, rush:40, slam:24, hit:12, death:32}
};
for (const [kind, clips] of Object.entries(actorClips)) {
  for (const clip of Object.keys(clips)) {
    const key=kind+'-'+clip;
    const suffix=kind==='boss'?(bossAtlas.frames[clip]?'-v2':'-clear'):kind==='sword'?'':'-sheet';
    loadWorldImage(key,key+suffix);
  }
}
const mageFlightArt=[
  ['mage-bolt','mage-trail'],
  ['mage-bolt1-flight','mage-trail1-flight'],
  ['mage-bolt2-flight','mage-trail2-flight']
];
for(const name of [...mageFlightArt.flat(),'mage-cast-fx0','mage-cast-fx1','mage-cast-fx2',
  'mage-barrier-fx','bite-strike-fx','runner-dash-fx','ram-crash-fx','spit-bolt','bug-dissolve-fx']) loadWorldImage(name);
const props = {
  rack:[105,60,90,25], fan:[67,53], console:[112,74,87,27],
  monitor:[62,61,44,22], power:[55,70,37,23], coil:[63,47],
  shelf:[78,70,62,24], cap:[62,57,38,23], cooler:[86,58,65,21],
  'core-reactor':[174,112,101,46],
  wood:[62,55,33,26,2], metal:[69,61,38,31,4], barrier:[87,58,62,25,4],
  barrel:[55,55,30,27,2], energy:[60,59,32,28,2],
  ...commonFurniture
};
for (const name of Object.keys(props)) {
  if (name !== 'core-room-terminal' && name !== 'core-reactor' && name !== 'barrel' && name !== 'wood' && name !== 'metal' && name !== 'barrier' && name !== 'energy') loadWorldImage(name);
}
for (const name of ['barrel','wood','metal','barrier','energy','spikes','office-laser','duct','cable','spark','explosion']) loadWorldImage(name);
for(let f=1;f<3;f++){
  loadWorldImage('wall'+f);
  for(let i=0;i<4;i++)loadWorldImage('tile'+f+'-'+i);
}

for (const name of new Set([...commonRoomArt,...infectedRoomArt,...coreRoomArt,...roomGateArt])) loadWorldImage(name);
loadWorldImage('neimark-ribbon');
for(const part of boardParts){loadWorldImage('board-'+part);loadWorldImage('led-'+part);}

// Room files retain trap placements for later playtesting.
const roomTrapsEnabled = false;
const coreColors=['#eb7862','#cc72ed','#63dbe5','#82db79'];

let roomMap, roomClock, roomProps, traps, particles, flashes, corpses, pickup, tint, floorCanvas, routes;
function enterWorld(floorMap, color){
  roomMap=floorMap;
  roomClock=0;
  roomProps=roomMap.props.map(([kind,x,y,variant])=>{
    const [width,height,solidWidth,solidHeight,hp]=props[kind];
    const box=solidWidth?[x-solidWidth/2,y-solidHeight/2,solidWidth,solidHeight]:null;
    return {kind,x,y,variant,width:width*1.25,height:height*1.25,box,hp,max:hp,broken:0};
  });
  traps=(roomTrapsEnabled?roomMap.hazards:[]).map(([kind,x,y,offset])=>({kind,x,y,offset,cycle:-1,hit:new Set()}));
  particles=[];
  flashes=[];
  corpses=[];
  pickup=null;
  tint=color;
  routes=floorMap.floor===3?circuitRoutes():null;
  floorCanvas=null;
}
function solidProps(){return roomProps.filter(o=>o.box&&(o.hp===undefined||o.hp>0));}
function insideBox(x,y,box,pad=0) {
  return x>box[0]-pad&&x<box[0]+box[2]+pad&&y>box[1]-pad&&y<box[1]+box[3]+pad;
}
function obstacleAt(x,y,pad=0){
  return roomProps.find(o=>o.box&&(o.hp===undefined||o.hp>0)&&insideBox(x,y,o.box,pad));
}
function pathClear(from,to,boxes,pad=0){
  const count=Math.ceil(dist(from,to)/7);
  for(let i=1;i<=count;i++){
    const t=i/count,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;
    if(boxes.some(o=>insideBox(x,y,o.box,pad)))return false;
  }
  return true;
}
function walkAround(enemy,target) {
  if(enemy.corner&&dist(enemy,enemy.corner)<8)enemy.corner=null;
  const boxes=solidProps();
  if(pathClear(enemy,target,boxes,10)){enemy.corner=null;return aim(enemy,target);}
  if(enemy.corner)return aim(enemy,enemy.corner);
  const corners=boxes.flatMap(({box:[x,y,w,h]})=>[
    {x:x-17,y:y-17},{x:x+w+17,y:y-17},{x:x-17,y:y+h+17},{x:x+w+17,y:y+h+17}
  ]).filter(p=>p.x>bounds.left&&p.x<bounds.right&&p.y>bounds.top&&p.y<bounds.bottom&&dist(enemy,p)>10&&!obstacleAt(p.x,p.y,11));
  // Search a visibility graph only when a wall breaks line of sight.
  const nodes=[enemy,...corners,target];
  const cost=nodes.map(()=>Infinity), first=nodes.map(()=>null), visited=new Set();
  cost[0]=0;
  for(let i=0;i<nodes.length;i++){
    let best=-1;
    for(let j=0;j<nodes.length;j++)if(!visited.has(j)&&(best===-1||cost[j]<cost[best]))best=j;
    if(cost[best]===Infinity||best===nodes.length-1)break;
    visited.add(best);
    for(let j=1;j<nodes.length;j++){
      if(visited.has(j))continue;
      const next=cost[best]+dist(nodes[best],nodes[j]);
      if(next<cost[j]&&pathClear(nodes[best],nodes[j],boxes,10)){
        cost[j]=next;
        first[j]=first[best]||nodes[j];
      }
    }
  }
  enemy.corner=first.at(-1);
  return aim(enemy,enemy.corner||target);
}
function worldImage(name,x,y,width,height,target=ctx) {
  const img=worldArt[name];
  if(img?.naturalWidth)target.drawImage(img,Math.round(x),Math.round(y),width,height);
}
function sheetFrame(name,index,x,y,w,h=w,target=ctx){
  const img=worldArt[name];
  if(!img?.naturalWidth)return false;
  const cell=img.naturalHeight;
  const frame=Math.min(Math.max(0,index),img.naturalWidth/cell-1);
  target.drawImage(img,frame*cell,0,cell,cell,Math.round(x),Math.round(y),w,h);
  return true;
}
const enemyOutlineColors={
  bite:'#481e28', runner:'#29381b', ram:'#49301f', spit:'#303424', boss:'#4a2026'
};
const outlinedFrames=new WeakMap();

function drawOutlinedFrame(target,sheet,sx,sy,cell,x,y,size,color){
  let frames=outlinedFrames.get(sheet);
  if(!frames)outlinedFrames.set(sheet,frames=new Map());
  const pixels=Math.round(size);
  const key=sx+','+sy+','+pixels;
  let frame=frames.get(key);
  if(!frame){
    frame=document.createElement('canvas');
    frame.width=frame.height=pixels+2;
    const brush=frame.getContext('2d');
    brush.imageSmoothingEnabled=false;
    for(const [dx,dy] of [[0,1],[1,0],[1,2],[2,1]]){
      brush.drawImage(sheet,sx,sy,cell,cell,dx,dy,pixels,pixels);
    }
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=color;
    brush.fillRect(0,0,frame.width,frame.height);
    brush.globalCompositeOperation='source-over';
    brush.drawImage(sheet,sx,sy,cell,cell,1,1,pixels,pixels);
    frames.set(key,frame);
  }
  const padding=size/pixels;
  target.drawImage(frame,x-padding,y-padding,size+2*padding,size+2*padding);
}

function bossBodySize(boss){return boss.size*1.09;}
function bossSpriteScale(size){return size*2.08/bossAtlas.cell;}
function bossSpriteOrigin(x,y,size){
  const scale=bossSpriteScale(size);
  return {x:Math.round(x)-bossAtlas.center*scale,y:Math.round(y+12)-bossAtlas.ground*scale,scale};
}

let roofBossRig;
function buildRoofBossRig(){
  const sheet=worldArt['boss-idle'];
  if(!sheet?.naturalWidth)return null;
  const cell=bossAtlas.cell;
  const cuts=[
    {x:155,y:314,points:[[112,240],[146,221],[177,231],[193,251],[207,277],[203,308],[191,340],[131,339],[112,298]]},
    {x:315,y:314,points:[[286,252],[308,224],[334,223],[354,245],[355,297],[328,337],[282,340],[280,304]]}
  ];
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=cell;
    return canvas;
  }
  function trace(context,points){
    context.beginPath();context.moveTo(...points[0]);
    for(const point of points.slice(1))context.lineTo(...point);
    context.closePath();
  }
  const body=layer(), bodyContext=body.getContext('2d');
  bodyContext.drawImage(sheet,0,0,cell,cell,0,0,cell,cell);
  bodyContext.globalCompositeOperation='destination-out';
  const legs=cuts.map(({points,x,y})=>{
    const sprite=layer(), context=sprite.getContext('2d');
    trace(context,points);context.clip();
    context.drawImage(sheet,0,0,cell,cell,0,0,cell,cell);
    trace(bodyContext,points);bodyContext.fill();
    return {sprite,x,y};
  });
  return {body,legs};
}
function drawRoofBossRig(target,boss,size,motion){
  roofBossRig??=buildRoofBossRig();
  if(!roofBossRig){drawClip('boss','idle',0,boss.x,boss.y,size,1,target);return;}
  const {x,y,scale}=bossSpriteOrigin(boss.x,boss.y,size);
  target.save();target.translate(x,y);target.scale(scale,scale);
  for(const [i,leg] of roofBossRig.legs.entries()){
    const sign=i===0?-1:1;
    target.save();
    target.translate(leg.x+sign*motion.brace,leg.y-motion.step[i]);
    target.rotate(sign*motion.legTilt);
    target.drawImage(leg.sprite,-leg.x,-leg.y);
    target.restore();
  }
  target.save();
  target.translate(bossAtlas.center+motion.lean,bossAtlas.ground+motion.crouch);
  target.rotate(motion.tilt);
  if(motion.exposed){
    target.beginPath();target.rect(-256,-336,512,512);
    target.moveTo(-73,-108);target.lineTo(-54,-168);target.lineTo(57,-177);
    target.lineTo(76,-110);target.closePath();target.clip('evenodd');
  }
  target.drawImage(roofBossRig.body,-bossAtlas.center,-bossAtlas.ground);
  target.restore();
  target.restore();
}

function drawClip(kind,clip,age,x,y,size,face,target=ctx){
  const sequence=actorClips[kind][clip], sheet=worldArt[kind+'-'+clip];
  if(!sheet?.naturalWidth)return false;
  const [duration,loop]=sequence;
  const fraction=loop?age%duration/duration:Math.min(age/duration,.999);
  const atlasCount=kind==='boss'&&bossAtlas.frames[clip];
  const cell=atlasCount?bossAtlas.cell:sheet.naturalHeight;
  const columns=atlasCount?bossAtlas.columns:sheet.naturalWidth/cell;
  const index=Math.max(0,Math.floor(fraction*(atlasCount||columns)));
  const sx=(index%columns)*cell, sy=Math.floor(index/columns)*cell;
  const scale=kind==='sword'?1.5*actorFrameScale(clip,index):2.08;
  const frameSize=kind==='boss'?bossSpriteScale(size)*bossAtlas.cell:size*scale;
  const ground=atlasCount?bossAtlas.ground/cell:({sword:99/128,boss:bossAtlas.legacyRingGround/256,mage:143/192}[kind]??133/192);
  const left=atlasCount?-frameSize/2:Math.round(-frameSize/2);
  const top=atlasCount?-frameSize*ground:Math.round(-frameSize*ground);
  target.save();
  target.translate(Math.round(x),Math.round(y+12));
  target.scale(face,1);
  const outline=enemyOutlineColors[kind];
  if(outline)drawOutlinedFrame(target,sheet,sx,sy,cell,left,top,frameSize,outline);
  else target.drawImage(sheet,sx,sy,cell,cell,left,top,frameSize,frameSize);
  target.restore();
  return true;
}
function drawWorldFloor(){
  const floorIndex=roomMap.floor-1;
  if(!floorCanvas){
    const assets=[commonRoomArt,infectedRoomArt,coreRoomArt][floorIndex];
    if(assets.some(name=>!worldArt[name].naturalWidth)||(floorIndex===2&&!boardReady())){
      rect(0,0,960,540,'#24232f');
      return;
    }
    floorCanvas=document.createElement('canvas');
    floorCanvas.width=960;
    floorCanvas.height=540;
    const background=floorCanvas.getContext('2d');
    background.imageSmoothingEnabled=false;
    drawCommonFloor(background);
    if(floorIndex===2)drawCircuitBase(background,routes);
  }
  ctx.drawImage(floorCanvas,0,0);
  if(roomMap.glitches)drawInfectedGlints();
  if(floorIndex===2)drawCircuitLight(routes);
}
function drawProp(o){
  if(o.kind==='core-reactor')drawCoreChip(o.x,o.y-40,198,116);
  else drawCommonProp(o);
}
function trapTime(t){return (roomClock+t.offset)%3;}
function trapActive(t){const age=trapTime(t);return age>=1.9&&age<2.7;}
function drawTraps(){
  for(const t of traps){
    const age=cleared?0:trapTime(t);
    if(t.kind==='spikes'){
      const index=age<1.1?0:age<1.6?4+Math.floor((age-1.1)*12):age<1.9?10+Math.floor((age-1.6)*20):age<2.7?18:21+Math.floor((age-2.7)*29);
      sheetFrame('spikes',index,t.x-57,t.y-43,114,57);
    }else if(t.kind==='laser'){
      const beam=worldArt['office-laser'];
      if(beam.naturalWidth){
        ctx.drawImage(beam,0,0,32,beam.height,t.x-61,t.y-20,20,40);
        ctx.drawImage(beam,beam.width-32,0,32,beam.height,t.x+41,t.y-20,20,40);
      }
      if(age>=1.1&&age<2.7){
        line(t.x-49,t.y,t.x+49,t.y,'#ff314e44',trapActive(t)?14:5);
        line(t.x-49,t.y,t.x+49,t.y,trapActive(t)?'#ffe3f1':'#df6174',trapActive(t)?3:1);
      }
    }else{
      const active=age>=1.9&&age<2.7;
      const warning=age>=1.1&&age<2.7;
      const color=warning?'#ff3e42':tint;
      board(ctx,'pad',t.x,t.y,72,52,color);
      glow(ctx,t.x,t.y,active?63:42,color,active?.86:warning?.52:.19);
      if(warning)circle(t.x,t.y,active?33:24+Math.sin(age*24)*4,'#ff815e');
    }
  }
}
function digits(x,y,theta){
  const speed=rand(16,54),life=rand(.3,.6);
  particles.push({x,y,vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,life,max:life,
    mark:Math.random()<.5?'0':'1',color:Math.random()<.75?'#65f5ff':'#ffbd65'});
}
function flashAt(o,key='spark',size=65){
  flashes.push({x:o.x,y:o.y,key,size,t:0});
}
function debris(o,color,count=14){
  for(let i=0;i<count;i++){
    const life=rand(.20,.6);
    particles.push({x:o.x,y:o.y,vx:rand(-105,105),vy:rand(-95,75),life,max:life,color,size:rand(2,5)});
  }
}
function hitProp(o,amount=1){
  if(!o?.max||o.hp<=0)return;
  o.hp=Math.max(0,o.hp-amount);
  flashAt(o);
  if(o.hp)return;
  o.broken=.01;
  const wooden=o.kind==='wood'||o.kind==='common-crate';
  debris(o,wooden?'#d29755':'#a0b2bd');
  if(wooden&&!pickup&&player.hp<8&&Math.random()<.35)pickup={x:o.x,y:o.y};
  if(o.kind!=='barrel'&&o.kind!=='energy'){
    gameAudio.cue(wooden?'world/wood-break.ogg':'world/metal-break.ogg',.38,90);
    return;
  }
  gameAudio.cue('world/prop-explosion.ogg',.53,125);
  flashAt(o,'explosion',136);
  shake=Math.max(shake,7);
  for(const other of roomProps)if(other!==o&&dist(o,other)<99)hitProp(other,2);
  for(const enemy of enemies)if(enemy.hp>0&&dist(o,enemy)<102){damage(enemy);if(enemy.hp>0)damage(enemy);}
  if(dist(o,player)<98)hurt(o);
}
function updateWorld(dt){
  roomClock+=dt;
  for(const o of roomProps)if(o.broken)o.broken+=dt;
  for(const t of traps){
    const cycle=Math.floor((roomClock+t.offset)/3);
    if(cycle!==t.cycle){t.cycle=cycle;t.hit.clear();}
    if(cleared)continue;
    if(t.kind!=='spikes'){
      const age=trapTime(t);
      if(age>=1.1&&age-dt<1.1)gameAudio.cue('traps/'+t.kind+'-warn.ogg',.26,140);
      if(age>=1.9&&age-dt<1.9)gameAudio.cue('traps/'+t.kind+'-active.ogg',.32,140);
    }
    if(!trapActive(t))continue;
    const rx=t.kind==='laser'?51:30,ry=t.kind==='laser'?11:18;
    for(const o of [player,...enemies]){
      if(o.hp<=0||Math.abs(o.x-t.x)>rx||Math.abs(o.y-t.y)>ry||t.hit.has(o))continue;
      t.hit.add(o);
      if(o===player)hurt(t);else damage(o);
    }
  }
  if(player.hp>0&&pickup&&dist(pickup,player)<26){player.hp=Math.min(8,player.hp+1);pickup=null;gameAudio.cue('world/heal-pickup.ogg',.47);}
  tickEffects(dt);
}
function tickEffects(dt){
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
  for(const fx of [...flashes,...corpses])fx.t+=dt;
  particles=particles.filter(p=>p.life>0);
  flashes=flashes.filter(f=>f.t<(f.key==='spark'?.25:.48));
  corpses=corpses.filter(e=>e.t<actorClips[e.kind].death[0]);
}
function drawWorldEffects(){
  if(pickup){rect(pickup.x-8,pickup.y-8,16,16,'#194952');label('+',pickup.x,pickup.y+5,16,'#9bffcc','center');}
  for(const f of flashes){
    const spark=f.key==='spark',t=f.t/(spark?.25:.48);
    const y=f.y-(spark?10:28);
    glow(ctx,f.x,y,f.size*.76,'#ff903c',.48*(1-t));
    sheetFrame(f.key,Math.floor(t*(spark?6:7)),f.x-f.size/2,y-f.size*(spark?.63:.60),f.size);
  }
  ctx.save();
  for(const p of particles){
    ctx.globalAlpha=p.life/p.max;
    ctx.globalCompositeOperation=p.mark?'lighter':'source-over';
    if(p.mark)label(p.mark,p.x,p.y,12,p.color);
    else rect(Math.round(p.x),Math.round(p.y),p.size,p.size,p.color);
  }
  ctx.restore();
}
