'use strict';

const liftCabinReference=new Image();
liftCabinReference.src='assets/scenes/first-floor-lift.png';
let liftCabinArt;

function buildLiftCabinArt(){
  const art=document.createElement('canvas');
  art.width=112;art.height=112;
  const c=art.getContext('2d');
  c.imageSmoothingEnabled=false;
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const sample=(sx,sy,sw,sh,x,y,w,h)=>{
    const scale=liftCabinReference.naturalWidth/1254;
    c.drawImage(liftCabinReference,sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h);
  };
  box(0,0,112,112,'#141a26');
  box(4,4,104,104,'#546174');
  if(liftCabinReference.naturalWidth){
    // The sample rectangles contain only material. The cabin geometry is built in plan.
    c.save();
    c.beginPath();c.rect(12,39,88,65);c.clip();
    for(let row=0;row<3;row++){
      for(let col=0;col<4;col++){
        sample(320+(col%3)*194,1025+(row%2)*16,180,180,12+col*24,39+row*24,24,24);
      }
    }
    c.restore();
    sample(255,730,742,244,10,8,92,32);
    sample(395,300,464,268,22,12,68,17);
  }else{
    box(12,39,88,65,'#a8a6ad');
    box(10,8,92,32,'#697586');
    box(22,12,68,17,'#34445a');
  }
  box(12,39,88,3,'#21293880');
  box(12,42,88,10,'#21293830');
  box(12,100,88,3,'#32384955');
  box(20,10,72,2,'#acb8c5');
  box(20,12,2,17,'#232a36');box(90,12,2,17,'#232a36');
  box(22,29,68,2,'#c2d0db');
  box(42,14,30,1,'#c6ebff50');
  box(25,34,62,4,'#293347');
  box(26,34,60,2,'#b3c5d6');
  box(26,34,7,1,'#e1f3ff');box(74,34,8,1,'#e1f3ff');
  for(const x of [6,100]){
    box(x,7,6,97,'#758598');
    box(x+1,7,2,97,'#a0afbd');
    box(x+5,9,1,93,'#293445');
  }
  box(93,16,6,18,'#283344');
  box(94,17,4,4,'#265aa1');
  box(95,18,2,1,'#9bdeff');
  for(let y=23;y<=31;y+=2)box(95,y,2,1,y===29?'#7ce4bc':'#c3cad4');
  box(4,3,104,4,'#a5b1bf');
  box(7,3,98,1,'#d4dfe8');
  box(4,104,104,4,'#84909e');
  box(7,105,98,1,'#c1cbd4');
  box(7,108,98,1,'#354152');
  return art;
}

function drawLiftCabin(x,y,w,h){
  if(!liftCabinArt&&liftCabinReference.naturalWidth)liftCabinArt=buildLiftCabinArt();
  if(liftCabinArt)ctx.drawImage(liftCabinArt,x,y,w,h);
  else rect(x,y,w,h,'#4c5766');
}

function drawElevator(){
  const {x,y,size,doorX}=lift;
  const open=liftOpening();
  const top=y+10, bottom=y+size-10;
  rect(bounds.right,top,x-bounds.right+5,bottom-top,'#353640');
  rect(bounds.right,top,x-bounds.right,2,'#8e8992');
  rect(bounds.right,bottom-2,x-bounds.right,2,'#1c202b');
  for(let rail=doorX+9;rail<x;rail+=4)rect(rail,top+3,1,bottom-top-6,'#53525b');

  drawLiftCabin(x-3,y-3,size+6,size+6);
  rect(doorX-4,top-5,17,bottom-top+10,'#242a34');
  rect(doorX-2,top-2,13,bottom-top+4,'#3f4959');
  rect(doorX,top,2,bottom-top,'#727f8f');
  rect(doorX+5,top,1,bottom-top,'#84909e');
  const leaf=Math.round((bottom-top)/2*(1-open));
  if(leaf>0){
    for(const start of [top,bottom-leaf]){
      rect(doorX, start, 8, leaf, '#666d78');
      rect(doorX+1,start,2,leaf,'#b0b8c1');
      rect(doorX+3,start,2,leaf,'#939ba7');
      rect(doorX+7,start,1,leaf,'#282e3a');
    }
    rect(doorX,top+leaf-1,8,1,'#d4d8df');
    rect(doorX,bottom-leaf,8,1,'#3a414e');
  }
  for(const edge of [top-4,bottom]){
    rect(doorX-4,edge,17,4,'#828d9d');
    rect(doorX-3,edge,15,1,'#cad6de');
  }
  rect(doorX-14,top-4,7,14,'#323b48');
  rect(doorX-13,top-3,5,1,'#aab5bf');
  rect(doorX-12,top+2,3,3,open>.85?'#84eacb':'#528bce');
}

function drawLiftRide(age){
  if(age<lift.closeTime)return;
  const time=age-lift.closeTime, progress=clamp(time/lift.rideTime,0,1);
  const size=canvas.height-102;
  const x=Math.round((canvas.width-size)/2), y=80;
  rect(0,58,canvas.width,canvas.height-58,'#101722ed');
  const center=x+size/2;
  const bump=reduced.matches?0:Math.round(Math.sin(time*8)*(
    .75+1.4*Math.max(0,1-time/.42)+1.4*Math.max(0,1-(lift.rideTime-time)/.42)
  ));
  ctx.save();
  ctx.translate(0,bump);
  rect(x-5,y-5,size+10,size+10,'#303d4e');
  rect(x-2,y-2,size+4,size+4,'#a4b5c5');
  if(liftCabinReference.naturalWidth){
    ctx.drawImage(liftCabinReference,x,y,size,size);
    const panelY=y+Math.round(size*.144);
    const firstTrip=roomMap===firstFloor;
    if(firstTrip)label(progress<.80?'1':'2',center-10,panelY,16,'#c8ebff','center');
    const arrowX=center+(firstTrip?11:0);
    for(let row=0;row<5;row++)rect(arrowX-row,panelY-11+row,1+row*2,1,'#a6d9fd');
    rect(arrowX-1,panelY-6,3,4,'#a6d9fd');
  }else{
    rect(x,y,size,size,'#263141');
  }
  drawLiftWaitingHero(x,y,size,time);
  ctx.restore();
  rect(x,y+size+7,size,3,'#253346');
  rect(x,y+size+7,Math.floor(size*progress),3,'#82c4ff');
}
