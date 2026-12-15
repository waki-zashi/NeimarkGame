'use strict';

const liftWaitingArt={
  mage:{
    image:new Image(),height:.514,footX:.35,footY:.987,
    thumb:{left:377,right:467,top:533,pivot:576,bottom:652},
    skin:'#f6bd90',lid:'#995f4c',
    eyes:[
      [[389,396],[435,389],[440,400],[436,414],[427,424],[411,421],[399,414]],
      [[478,384],[545,373],[549,384],[544,400],[532,414],[506,421],[490,410]]
    ],
    creases:[[[397,405],[410,409],[434,402]],[[485,396],[507,403],[540,388]]]
  },
  sword:{
    image:new Image(),height:.477,footX:.39,footY:.994,
    thumb:{left:396,right:482,top:505,pivot:548,bottom:622},
    skin:'#f6bd94',lid:'#9a624d',
    eyes:[
      [[421,355],[460,349],[466,353],[470,371],[468,387],[459,394],[445,391],[433,382]],
      [[517,345],[585,332],[587,337],[587,361],[578,374],[561,383],[533,387],[524,379]]
    ],
    creases:[[[428,368],[443,376],[466,367]],[[524,356],[546,367],[580,348]]]
  }
};
for(const [kind,{image}] of Object.entries(liftWaitingArt)){
  image.src='assets/scenes/lift-waiting-'+kind+'.png';
}

const liftInjuredArt={
  mage:{
    image:new Image(),
    frames:[[133,10,384,851],[649,69,432,790],[1198,280,493,584]]
  },
  sword:{
    image:new Image(),
    frames:[[117,8,354,867],[623,117,434,750],[1199,311,516,558]]
  }
};
for(const [kind,{image}] of Object.entries(liftInjuredArt)){
  image.src='assets/scenes/lift-waiting-'+kind+'-injured.png';
}

function drawLiftInjuredHero(x,y,size,hp){
  const {image,frames}=liftInjuredArt[hero];
  if(!image.naturalWidth)return false;
  const [sx,sy,sw,sh]=frames[hp<=2?2:hp<=4?1:0];
  const scale=size*liftWaitingArt[hero].height/frames[0][3];
  const w=Math.round(sw*scale),h=Math.round(sh*scale);
  const center=x+Math.round(size*.69),ground=y+Math.round(size*.915);
  contact(ctx,center,ground,w*.3,6);
  ctx.drawImage(image,sx,sy,sw,sh,center-Math.round(w/2),ground-h,w,h);
  return true;
}

function liftScrollFrame(art,strength){
  art.scrollFrames??=[];
  if(art.scrollFrames[strength])return art.scrollFrames[strength];
  const {image,thumb:{left,right,top,pivot,bottom}}=art;
  const frame=document.createElement('canvas');
  frame.width=image.naturalWidth/2;
  frame.height=image.naturalHeight/2;
  const c=frame.getContext('2d');
  c.imageSmoothingEnabled=false;
  c.scale(.5,.5);
  c.drawImage(image,0,0);
  // Warp narrow strips around the thumb. The phone and the lower palm stay put.
  for(let x=left;strength>0&&x<right;x+=5){
    const w=Math.min(5,right-x);
    const influence=Math.sin(Math.PI*(x+(w/2)-left)/(right-left));
    const moved=pivot-Math.round(8*strength*influence);
    c.drawImage(image,x,top,w,pivot-top,x,top,w,moved-top);
    c.drawImage(image,x,pivot,w,bottom-pivot,x,moved,w,bottom-moved);
  }
  art.scrollFrames[strength]=frame;
  return frame;
}

function drawLiftBlink(art,left,top,w,h,closure){
  if(closure<=0)return;
  ctx.save();
  ctx.translate(left,top);
  ctx.scale(w/art.image.naturalWidth,h/art.image.naturalHeight);
  ctx.globalAlpha*=closure;
  for(const eye of art.eyes){
    ctx.beginPath();
    ctx.moveTo(...eye[0]);
    for(const point of eye.slice(1))ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle=art.skin;
    ctx.fill();
  }
  ctx.strokeStyle=art.lid;
  ctx.lineWidth=7;
  for(const crease of art.creases){
    ctx.beginPath();
    ctx.moveTo(...crease[0]);
    for(const point of crease.slice(1))ctx.lineTo(...point);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLiftWaitingHero(x,y,size,time){
  const hp=elevator?.departureHp??player.hp;
  if(hp<=6&&drawLiftInjuredHero(x,y,size,hp))return;
  const art=liftWaitingArt[hero];
  const {image,height,footX,footY}=art;
  if(!image.naturalWidth)return;
  const h=Math.round(size*height);
  const w=Math.round(h*image.naturalWidth/image.naturalHeight);
  const left=x+Math.round(size*.56), ground=y+Math.round(size*.915);
  const top=ground-Math.round(h*footY);
  const motion=!reduced.matches;
  const scroll=(time+(floor%3)*.10+(hero==='mage'?.09:0))%1.12;
  const thumb=motion?Math.round(4*Math.max(0,Math.min((scroll-.10)/.27,(.79-scroll)/.30,1))):0;
  const blinkTime=(time+(floor%3)*.27+(hero==='mage'?.23:0))%1.92;
  const blink=motion?clamp(Math.min((blinkTime-1.10)/.04,(1.26-blinkTime)/.06),0,1):0;
  contact(ctx,left+Math.round(w*footX),ground,w*.24,6);
  ctx.drawImage(motion?liftScrollFrame(art,thumb):image,left,top,w,h);
  drawLiftBlink(art,left,top,w,h,blink);
}
