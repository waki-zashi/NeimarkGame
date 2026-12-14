'use strict';

function circuitRoutes(){
  const [cx,originY]=roomMap.circuitNode;
  const cy=roomMap.room===3?originY-32:originY;
  const routes=[];
  for(const dir of [-1,1]){
    for(let i=0;i<5;i++){
      const y=cy+(i-2)*12;
      const end=dir<0?66:879;
      const link=cx+dir*Math.min(99+i*21,Math.abs(end-cx)-81);
      const start=cx+dir*(roomMap.room===3?72:22);
      const y2=Math.max(142,y+(i<2?-1:1)*(32+i*13));
      routes.push([[start,y],[link,y],[link+dir*38,y2],[end-dir*37,y2],[end,y2+dir*19]]);
    }
    for(let i=0;i<4;i++){
      const x=cx+dir*(8+i*(roomMap.room===3?14:7));
      const y=cy+12+i*2;
      const yy=455-i*14;
      routes.push([[x,y],[x,y+39],[x+dir*(67+i*16),y+105],[x+dir*(67+i*16),yy]]);
    }
  }
  return routes;
}
function traceLine(c,points,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.stroke();
}
function drawCircuitBase(c,routes){
  for(const path of routes){
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      const length=Math.hypot(u-x,v-y);
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
      for(let d=0;d<length;d+=33){
        const w=Math.min(33,length-d);
        board(c,'wire',d+w/2,0,w,6);
      }
      c.restore();
    }
    const [x,y]=path.at(-1);
    worldImage('core-room-glitch-fracture',x-8,y-6,16,12,c);
  }
}
function drawCircuitLight(routes){
  const boss=enemies.find(e=>e.kind==='boss');
  const speed=boss?(boss.hp<=boss.max/2?1.8:1.28):1;
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=cleared?.53:1;
  routes.forEach((points,i)=>{
    traceLine(ctx,points,tint+'10',9);
    traceLine(ctx,points,tint+'40',3);
    traceLine(ctx,points,tint+'90',1);
    if(reduced.matches)return;
    const segments=points.slice(1).map(([x,y],j)=>Math.hypot(x-points[j][0],y-points[j][1]));
    const length=segments.reduce((sum,n)=>sum+n,0);
    let at=length-(roomClock*82*speed+i*37)%length;
    for(let j=0;j<segments.length;j++){
      if(at>segments[j]){at-=segments[j];continue;}
      const [x,y]=points[j],[u,v]=points[j+1];
      const dx=(u-x)/segments[j],dy=(v-y)/segments[j],px=x+at*dx,py=y+at*dy;
      line(px,py,px+dx*6,py+dy*6,tint,2);
      glow(ctx,px,py,10,tint,.34);
      rect(Math.round(px),Math.round(py),2,2,'#fff2ff');break;
    }
  });
  ctx.restore();
  if(roomMap.room!==3){
    const [x,y]=roomMap.circuitNode;
    drawCoreChip(x,y,108,76);
  }
}
function drawCoreChip(x,y,width,height){
  glow(ctx,x,y,width*.56,tint,.22);
  worldImage('core-room-chip',x-width/2,y-height/2,width,height);
  paintLightMask(ctx,'core-room-chip-light',x,y,width,height,tint);
}
