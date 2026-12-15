'use strict';

// Floor artwork is sampled from the supplied System Core sheet.
const boardParts = ['pad','wire'];
const lights = new Map();
function boardReady() {
  return boardParts.every(name => worldArt['board-'+name]?.naturalWidth && worldArt['led-'+name]?.naturalWidth);
}
function board(c,name,x,y,w,h,color) {
  worldImage('board-'+name,x-w/2,y-h/2,w,h,c);
  if (!color) return;
  paintLightMask(c,'led-'+name,x,y,w,h,color);
}
function paintLightMask(c,asset,x,y,w,h,color){
  const mask=worldArt[asset];
  if(!mask?.naturalWidth)return;
  const key=asset+color;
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
  const {width:w,height:h}=furnitureFrame(o);
  const base=o.y+10;
  ctx.save();
  ctx.globalAlpha=.65;
  if(o.kind==='common-sofa'){
    contact(ctx,o.x-w*.15,base-h*.29,w*.4,9);
    contact(ctx,o.x+w*.32,base-2,w*.19,8);
  }else if(o.kind==='common-table'){
    contact(ctx,o.x,base-h*.24,w*.54,h*.28);
    const seats=roomMap.floor===1?[-.32,-.11,.1,.34]:[-.35,-.17,.02,.2,.4];
    for(const seat of seats)contact(ctx,o.x+seat*w,base-2,w*.085,5);
  }else{
    const narrow=['common-plant','common-tree','common-snowman'].includes(o.kind);
    contact(ctx,o.x,base-2,w*(narrow?.36:.55),Math.max(4,Math.min(11,h*.14)));
  }
  ctx.restore();
}
const roomGateArt = ['common-gate','infected-gate','core-room-gate'];
const roomGateApertures = [
  [[28,47],[39,37],[138,37],[149,48],[149,154],[28,154]],
  [[29,46],[42,32],[139,32],[153,46],[153,119],[29,119]],
  [[33,51],[46,38],[138,38],[151,51],[151,122],[33,122]],
];

function drawRoomGate(floor,open,clock){
  const image=worldArt[roomGateArt[floor]];
  if(!image?.naturalWidth)return;

  const width=floor===0?94:107;
  const left=floor===0?853:843;
  const scale=width/image.naturalWidth;
  const height=image.naturalHeight*scale;
  const top=316-height*.67;
  const aperture=roomGateApertures[floor].map(([x,y])=>[left+x*scale,top+y*scale]);
  const x1=aperture[0][0],x2=aperture[3][0],center=(x1+x2)/2,threshold=aperture[4][1];
  const color=floor===0?'#99f46e':floor===2?tint:'#fb75d1';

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
  passage.addColorStop(1,floor===0?'#274333':'#44203f');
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
