'use strict';

// Floor artwork is sampled from the supplied System Core sheet.
const boardParts = 'reactor pad cap rack power cooler console door open wall pillar panel vent box cracked broken scrap wire socket'.split(' ');
const lights = new Map();
function boardReady() {
  return boardParts.every(name => worldArt['board-'+name]?.naturalWidth && worldArt['led-'+name]?.naturalWidth);
}
function board(c,name,x,y,w,h,color) {
  worldImage('board-'+name,x-w/2,y-h/2,w,h,c);
  if (!color) return;
  const mask=worldArt['led-'+name];
  if (!mask?.naturalWidth) return;
  const key=name+color;
  if (!lights.has(key)) {
    const layer=document.createElement('canvas');
    layer.width=mask.naturalWidth;
    layer.height=mask.naturalHeight;
    const brush=layer.getContext('2d');
    brush.drawImage(mask,0,0);
    brush.globalCompositeOperation='source-in';
    brush.fillStyle=color;
    brush.fillRect(0,0,layer.width,layer.height);
    lights.set(key,layer);
  }
  c.save();
  c.globalCompositeOperation='lighter';
  c.drawImage(lights.get(key),Math.round(x-w/2),Math.round(y-h/2),w,h);
  c.restore();
}
function glow(c,x,y,r,color,opacity) {
  if (opacity<=0) return;
  c.save();
  c.globalCompositeOperation='lighter';
  c.globalAlpha=Math.min(1,opacity);
  const light=c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(.38,color+'65');
  light.addColorStop(1,color+'00');
  c.fillStyle=light;
  c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}
function contact(c,x,y,rx,ry) {
  c.save();c.translate(x,y);c.scale(rx,ry);
  const grad=c.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'#03060cda');grad.addColorStop(.54,'#04071291');grad.addColorStop(1,'#04071200');
  c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
}
function propShadow(o) {
  const width=o.width*(o.max?.36:.52);
  contact(ctx,o.x+6,o.y+8,width+5,Math.min(17,o.height*.21));
  if(o.height>70)contact(ctx,o.x+o.width*.12,o.y+11,width+9,13);
}
function drawBoardProp(o) {
  let name=o.kind;
  let w=o.width,h=o.height;
  if(name==='core-reactor'){name='reactor';w=198;h=145;}
  if(name==='energy'){
    name=o.hp===o.max?'box':o.hp>0?'cracked':o.broken<.35?'broken':'scrap';
    w=61;h=name==='scrap'?28:56;
  }
  const cy=o.y+11-h/2;
  if(name==='reactor'||name==='cap')glow(ctx,o.x,o.y,w*.72,tint,.22);
  board(ctx,name,o.x,cy,w,h,tint);
}
function drawBoardGate(){
  const light=cleared?'#9dfedb':'#ff716c';
  board(ctx,'open',914,315,84,86,tint);
  if(gate<1){
    ctx.save();ctx.globalAlpha=1-gate;
    board(ctx,'door',914,315,84,86,light);
    ctx.restore();
  }
  glow(ctx,914,319,37,light,.12+gate*.23);
  if(cleared)for(let i=0;i<3;i++){
    const x=863+i*12;
    const col=(Math.floor(elapsed*5)%3===i)?'#eefff3':'#71cab5';
    line(x,310,x+5,316,col,2);line(x+5,316,x,322,col,2);
  }
}

const roomGateArt = ['gate-server','gate-office'];
const roomGateApertures = [
  [[254,192],[290,155],[535,155],[570,191],[570,522],[254,522]],
  [[232,194],[269,158],[525,158],[567,191],[567,521],[232,521]],
];

function drawRoomGate(floor,open,clock){
  const image=worldArt[roomGateArt[floor]];
  if(!image?.naturalWidth)return;

  const left=832, width=126;
  const scale=width/image.naturalWidth;
  const height=image.naturalHeight*scale;
  const top=316-height/2;
  const aperture=roomGateApertures[floor].map(([x,y])=>[left+x*scale,top+y*scale]);
  const x1=aperture[0][0],x2=aperture[3][0],center=(x1+x2)/2,threshold=aperture[4][1];
  const color=floor===0?'#99f46e':'#64e7fa';

  contact(ctx,left+width/2,top+height-7,width*.61,12);
  ctx.drawImage(image,left,top,width,height);
  if(open<=0)return;

  // Clip the two moving halves to the door's inner contour.
  ctx.save();
  ctx.beginPath();
  aperture.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
  ctx.clip();
  const passage=ctx.createLinearGradient(0,top+22,0,threshold);
  passage.addColorStop(0,'#060c12');
  passage.addColorStop(.58,'#101c24');
  passage.addColorStop(1,floor===0?'#274333':'#184451');
  ctx.fillStyle=passage;
  ctx.fillRect(x1,top,x2-x1,height);
  ctx.fillStyle=color+'3a';
  for(let i=0;i<5;i++){
    const y=threshold-7-i*4;
    ctx.fillRect(x1,y,x2-x1,1);
  }
  ctx.fillStyle=color+'b0';
  ctx.fillRect(x1,threshold-2,x2-x1,2);
  glow(ctx,center,threshold-3,26,color,.45);
  const travel=open*(x2-x1)*.52;
  // Copy only the inner leaves, translated outwards behind the jambs.
  for(const [a,b,dir] of [[x1,center,-1],[center,x2,1]]){
    const shift=dir*travel;
    ctx.save();
    ctx.beginPath();
    ctx.rect(a+shift,top,b-a,height);
    ctx.clip();
    ctx.drawImage(image,left+shift,top,width,height);
    ctx.restore();
  }
  ctx.restore();

  for(let i=0;i<3;i++){
    const x=800+i*11;
    const highlight=Math.floor(clock*5)%3===i;
    const tint=highlight?'#e1fff3':color+'90';
    line(x,311,x+5,316,tint,2);
    line(x+5,316,x,321,tint,2);
  }
}
