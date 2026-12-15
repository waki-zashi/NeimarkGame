'use strict';

const entrance={
  name:'Вход в корпус',
  limits:{left:45,right:1006,top:312,bottom:493},
  start:{x:249,y:446},
  door:{x:682,y:210,width:53,height:106,left:689,right:727,inside:295},
  props:[],hazards:[],
  sceneryBoxes:[[88,323,93,33],[474,311,132,21],[776,311,194,22],[992,317,44,32]],
  enemies:[['bite',317,371],['bite',465,409],['runner',591,361],['runner',800,406],
    ['spit',887,361],['bite',664,461],['runner',402,461],['bite',936,460]],
  waves:[['bite','bite','runner','runner','spit']],
  easyWaves:[['bite','bite','runner']],
  mediumWaves:[['bite','bite','runner','spit']]
};
const entranceArt=new Image();
entranceArt.src='assets/scenes/entrance-courtyard.png';

function insideEntranceDoor(x){
  return x>=entrance.door.left&&x<=entrance.door.right;
}

function drawEntrance(){
  if(!entranceArt.naturalWidth)return;
  ctx.drawImage(entranceArt,0,58,canvas.width,canvas.height-58);
  const {x,y,width,height}=entrance.door;
  if(gate>0){
    // Use the glass and vestibule colors from the approved artwork for the moving leaf.
    const sx=entranceArt.naturalWidth/canvas.width,sy=entranceArt.naturalHeight/(canvas.height-58);
    const shift=Math.round(width*gate*.94);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x,y,width,height);
    ctx.clip();
    ctx.drawImage(entranceArt,685*sx,(224-58)*sy,42*sx,86*sy,x,y,width,height);
    const interior=ctx.createLinearGradient(x,y,x+width,y);
    interior.addColorStop(0,'#552921cf');
    interior.addColorStop(.24,'#ad623240');
    interior.addColorStop(.82,'#e88d4320');
    interior.addColorStop(1,'#56322da6');
    rect(x,y,width,height,interior);
    rect(x,y+height-13,width,12,'#ffc980');
    rect(x+1,y+height-7,width-2,3,'#ffdea2');
    rect(x,y+height-1,width,1,'#ad6d43');
    ctx.drawImage(entranceArt,x*sx,(y-58)*sy,width*sx,height*sy,x+shift,y,width,height);
    rect(x+shift,y,2,height,'#513830');
    ctx.restore();
  }
  rect(649,268,6,9,'#292632');
  rect(650,270,4,3,gate>.85?'#acffda':'#f08c62');
  if(gate>.85)rect(651,270,2,1,'#f1ffee');
}
