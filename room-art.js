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
  c.fillStyle='#161927';c.fillRect(0,58,960,482);
  for(let y=116;y<516;y+=49)for(let x=0;x<960;x+=49){
    const vent=(x/49+7*(y-116)/49+room*3)%29===4;
    board(c,vent?'vent':'panel',x+24,y+24,49,49);
  }
  c.fillStyle='#070b1f66';c.fillRect(0,112,960,408);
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
    board(c,'pad',x,y,15,12);
  }
  for(let x=0;x<960;x+=84){
    board(c,'wall',x+42,90,84,64);
    if(x%168===0)board(c,'pillar',x+3,98,22,78);
  }
  for(const [kind,x,y] of roomMap.wallProps){
    const [w,h]=props[kind];contact(c,x+3,y,w*.55,9);
    board(c,kind,x,y-h*.41,w,h*.84);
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
    board(ctx,'pad',x,y,91,67,tint);
    glow(ctx,x,y,44,tint,.18);
  }
}
function officeFloor(c){
  const [l,t,r,b]=roomMap.officeZone;
  // Glass partitions delineate the conference zone without hiding combat hazards.
  c.fillStyle='#19455070';c.fillRect(l,t,r-l,b-t);
  c.fillStyle='#122530';c.fillRect(l,t,r-l,12);c.fillRect(l,t,10,b-t);
  c.fillStyle='#4d8095';c.fillRect(l,t,r-l,2);c.fillRect(l,t,2,b-t);
  for(let x=l+39;x<r;x+=47){
    c.fillStyle='#79c3ce45';c.fillRect(x,t+2,2,10);
  }
  c.fillStyle='#36556b';c.fillRect(l,b-4,r-l,2);c.fillRect(r-3,t,2,b-t);
  const x=l+24,y=t+21;
  c.fillStyle='#9de3ec19';c.beginPath();c.moveTo(x,y);c.lineTo(x+31,y);c.lineTo(x+78,y+45);c.lineTo(x+56,y+45);c.closePath();c.fill();
  for(const [kind,x,y] of roomMap.floorFeatures){
    if(kind==='plant'){
      c.fillStyle='#081720a5';c.fillRect(x-9,y-2,23,10);
      c.fillStyle='#78564e';c.fillRect(x-6,y-9,12,11);
      c.fillStyle='#284944';c.fillRect(x-8,y-21,16,12);
      c.fillStyle='#579b73';
      for(let i=0;i<4;i++)c.fillRect(x-8+i*5,y-25+Math.abs(i-2)*4,4,14);
    }else{
      c.fillStyle='#101926';c.fillRect(x-28,y-16,56,19);
      c.fillStyle='#6d4d52';c.fillRect(x-25,y-21,50,13);
      c.fillStyle='#a57567';c.fillRect(x-25,y-20,50,3);
      c.fillStyle='#805a5f';c.fillRect(x-22,y-13,20,10);c.fillRect(x+2,y-13,20,10);
    }
  }
}
