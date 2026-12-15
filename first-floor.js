'use strict';

const firstFloor={
  level:1,
  name:'Стеклянный атриум',
  limits:{left:43,right:917,top:234,bottom:493},
  start:{x:480,y:431},
  lift:{x:122,y:127,width:65,height:93,centerX:154,insideY:211},
  props:[],hazards:[],
  // The enclosure meets the back wall. Its two sides open onto the foreground.
  sceneryBoxes:[[367,215,217,79]],
  enemies:[
    ['bite',141,284],['bite',293,333],['runner',695,283],['spit',851,321],
    ['runner',190,440],['bite',337,466],['runner',660,442],['spit',841,466]
  ]
};

const firstFloorArt=new Image();
firstFloorArt.src='assets/scenes/first-floor-atrium.png';
let firstFloorBackdrop;

function drawAtriumFromAbove(c,sx,sy){
  // The footprint stays fixed. The front pane is shorter in this projection,
  // leaving room to show the top rim and the depth back to the wall.
  const left=362,right=598,frontTop=77,backTop=37,base=244;
  const frame=(corners,color)=>{
    c.beginPath();
    c.moveTo(...corners[0]);
    for(const point of corners.slice(1))c.lineTo(...point);
    c.closePath();
    c.fillStyle=color;
    c.fill();
  };
  c.save();
  c.beginPath();
  c.moveTo(370,frontTop);c.lineTo(590,frontTop);
  c.lineTo(590,218);c.lineTo(right,base);c.lineTo(left,base);
  c.lineTo(369,218);c.closePath();c.clip();
  c.drawImage(firstFloorArt,350*sx,109*sy,355*sx,262*sy,left,frontTop,right-left,base-frontTop+1);
  c.restore();

  const rearLeft=388,rearRight=572,nearLeft=369,nearRight=591;
  frame([[rearLeft,backTop],[rearRight,backTop],[nearRight,frontTop],[nearLeft,frontTop]],'#243947');
  // Sample the original glazing so its top catches the same blue light as the front.
  c.save();
  c.beginPath();
  c.moveTo(rearLeft+3,backTop+3);c.lineTo(rearRight-3,backTop+3);
  c.lineTo(nearRight-5,frontTop-4);c.lineTo(nearLeft+5,frontTop-4);c.closePath();c.clip();
  c.drawImage(firstFloorArt,426*sx,111*sy,46*sx,42*sy,nearLeft,backTop,nearRight-nearLeft,frontTop-backTop);
  c.fillStyle='#1933428a';c.fillRect(nearLeft,backTop,nearRight-nearLeft,frontTop-backTop);
  frame([[423,backTop+3],[433,backTop+3],[409,frontTop-4],[399,frontTop-4]],'#b2d8e92c');
  frame([[530,backTop+3],[536,backTop+3],[563,frontTop-4],[557,frontTop-4]],'#b2d8e935');
  c.restore();
  frame([[rearLeft,backTop],[rearRight,backTop],[rearRight+4,backTop+4],[rearLeft-4,backTop+4]],'#a0bbcb');
  frame([[rearLeft,backTop],[rearLeft+5,backTop+2],[nearLeft+7,frontTop],[nearLeft,frontTop]],'#b9d1da');
  frame([[rearRight-5,backTop+2],[rearRight,backTop],[nearRight,frontTop],[nearRight-7,frontTop]],'#748f9f');
  frame([[478,backTop+3],[482,backTop+3],[483,frontTop],[477,frontTop]],'#9bb5c5');
  c.fillStyle='#d2e0e5';c.fillRect(nearLeft,frontTop-2,nearRight-nearLeft,2);
  c.fillStyle='#607c8e';c.fillRect(nearLeft,frontTop,nearRight-nearLeft,3);
  c.fillStyle='#2e4554';c.fillRect(nearLeft+3,frontTop+3,nearRight-nearLeft-6,2);
}

function buildFirstFloorBackdrop(){
  const layer=document.createElement('canvas');
  layer.width=960;
  layer.height=482;
  const c=layer.getContext('2d');
  c.imageSmoothingEnabled=false;
  // Keep the architecture at two thirds of its original scale, using the
  // stretches of plain wall between fixtures to retain the room's width.
  const source=[0,86,236,255,350,705,732,844,864,1043,1056];
  const target=[12,97,197,299,362,598,662,737,792,911,948];
  const sx=firstFloorArt.naturalWidth/1056, sy=firstFloorArt.naturalHeight/482;
  const scale=.66, wallBottom=164, wallCap=22;
  for(let i=1;i<source.length;i++){
    const x=target[i-1], w=target[i]-x;
    const atriumBay=x===362;
    const from=(atriumBay?237:source[i-1])*sx;
    const width=(atriumBay?17:source[i]-source[i-1])*sx;
    c.drawImage(firstFloorArt,from,wallCap/scale*sy,width,(wallBottom-wallCap)/scale*sy,
      x,wallCap,w,wallBottom-wallCap);
  }
  // The exposed wall cap replaces the ceiling, as on the kitchen floors.
  c.fillStyle='#282734';c.fillRect(12,0,936,wallCap);
  c.fillStyle='#61606d';c.fillRect(12,3,936,9);
  c.fillStyle='#858391';c.fillRect(12,3,936,2);
  c.fillStyle='#444353';c.fillRect(12,13,936,4);
  c.fillStyle='#242330';c.fillRect(12,19,936,3);
  for(let x=58;x<948;x+=60){
    c.fillStyle='#343342';c.fillRect(x,5,1,7);
    c.fillStyle='#74707c';c.fillRect(x+1,5,1,7);
  }

  // Sample an unlit patch of the original terrazzo at the same scale as the
  // fixtures. Mirror alternate patches to continue the texture at the seams.
  const tile=64;
  c.save();
  c.beginPath();c.rect(12,wallBottom,936,298);c.clip();
  for(let y=wallBottom,row=0;y<462;y+=tile,row++){
    for(let x=12,col=0;x<948;x+=tile,col++){
      c.save();
      c.translate(x+(col%2)*tile,y+(row%2)*tile);
      c.scale(col%2?-1:1,row%2?-1:1);
      c.drawImage(firstFloorArt,895*sx,373*sy,97*sx,97*sy,0,0,tile,tile);
      c.restore();
    }
  }
  for(let y=wallBottom+43;y<451;y+=43){
    c.fillStyle='#3c344714';c.fillRect(12,y,936,1);
    c.fillStyle='#ffffff10';c.fillRect(12,y+1,936,1);
    const offset=Math.round((y-wallBottom)/43)%2?20:70;
    for(let x=12+offset;x<948;x+=100){
      c.fillStyle='#3c344714';c.fillRect(x,y-42,1,42);
    }
  }
  for(const [x,color] of [[91,'#ffc38638'],[154,'#a4d6ff36'],[324,'#ffd09234'],
    [480,'#afdfff40'],[681,'#ffca8a32'],[867,'#ffca8732']]){
    c.save();
    c.translate(x,wallBottom+10);
    c.scale(1,1.52);
    const glow=c.createRadialGradient(0,0,0,0,0,72);
    glow.addColorStop(0,color);
    glow.addColorStop(1,'#ffffff00');
    c.fillStyle=glow;
    c.fillRect(-72,-72,144,144);
    c.restore();
  }
  c.restore();
  drawAtriumFromAbove(c,sx,sy);
  c.save();
  c.beginPath();
  c.moveTo(117,wallBottom);c.lineTo(191,wallBottom);
  c.lineTo(194,177);c.lineTo(115,177);c.closePath();c.clip();
  c.drawImage(firstFloorArt,86*sx,0,150*sx,269*sy,97,0,100,178);
  c.restore();
  for(const x of [12,936]){
    c.fillStyle='#33323f';c.fillRect(x,4,12,458);
    c.fillStyle='#6d6877';c.fillRect(x+1,5,7,456);
    c.fillStyle='#928894';c.fillRect(x+2,5,2,454);
    c.fillStyle='#221e2c';c.fillRect(x+10,18,2,443);
  }
  c.fillStyle='#403e4c';c.fillRect(12,451,936,14);
  c.fillStyle='#605964';c.fillRect(12,451,936,3);
  c.fillStyle='#232331';c.fillRect(12,463,936,4);
  return layer;
}

function insideFirstLift(x){
  const {centerX,width}=firstFloor.lift;
  return Math.abs(x-centerX)<=width/2-9;
}

function firstLiftLeafShift(open){
  return Math.round(firstFloor.lift.width*.5*open);
}

function drawFirstFloor(){
  const artTop=58;
  if(!firstFloorArt.naturalWidth)return;
  firstFloorBackdrop??=buildFirstFloorBackdrop();
  ctx.drawImage(firstFloorBackdrop,0,artTop);
  const {x,y,width,height,centerX}=firstFloor.lift;
  const open=liftOpening();
  if(cleared)rect(105,178,3,3,'#9bffe6');
  if(open<=0)return;

  const shift=firstLiftLeafShift(open);
  const half=Math.floor(width/2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,width,height);
  ctx.clip();
  if(liftCabinReference.naturalWidth){
    ctx.drawImage(liftCabinReference,x,y,width,height);
    rect(x,y,width,height,'#131d2b32');
  }else rect(x,y,width,height,'#323b49');
  for(const [left,w,offset] of [[x,half,-shift],[x+half,width-half,shift]]){
    ctx.drawImage(firstFloorBackdrop,left,y-artTop,w,height,left+offset,y,w,height);
  }
  rect(centerX-shift-1,y,2,height,'#262d39');
  rect(centerX+shift,y,2,height,'#262d39');
  ctx.restore();
}
