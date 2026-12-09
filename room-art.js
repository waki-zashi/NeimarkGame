'use strict';

function stoneCircuit(c,x,y,width,height){
  // The colored routes are drawn separately from the case and the floor.
  const led=tint;
  const x0=Math.round(x-width/2),y0=Math.round(y-height/2);
  c.fillStyle='#080d17';c.fillRect(x0-8,y0+10,width+16,height+9);
  c.fillStyle='#263042';c.fillRect(x0,y0,width,height);
  c.fillStyle='#4b5870';c.fillRect(x0,y0,width,4);
  c.fillStyle='#12192b';c.fillRect(x0+7,y0+9,width-14,height-16);
  for(let i=0;i<9;i++){
    const sx=x0+13+i*(width-22)/9;
    c.fillStyle='#807c76';c.fillRect(sx,y0-7,4,10);c.fillRect(sx,y0+height-2,4,10);
    c.fillStyle='#bc9968';c.fillRect(sx,y0-7,2,3);
  }
  const ix=Math.round(width*.17),iy=Math.round(height*.18);
  c.fillStyle='#313750';c.fillRect(x0+ix,y0+iy,width-ix*2,height-iy*2);
  c.fillStyle=led+'47';c.fillRect(x0+ix+4,y0+iy+4,width-ix*2-8,height-iy*2-8);
  c.strokeStyle=led;c.lineWidth=2;c.strokeRect(x0+ix+4,y0+iy+4,width-ix*2-8,height-iy*2-8);
  c.fillStyle=led+'2c';c.fillRect(x0+ix+8,y0+iy+8,width-ix*2-16,height-iy*2-16);
  for(const [sx,sy] of [[x0+5,y0+6],[x0+width-9,y0+6],[x0+5,y0+height-10],[x0+width-9,y0+height-10]]){
    c.fillStyle='#747786';c.fillRect(sx,sy,4,4);
  }
}

function circuitRoutes(){
  const [cx,cy]=roomMap.circuitNode;
  const routes=[];
  for(const dir of [-1,1]){
    for(let i=0;i<5;i++){
      const y=cy+(i-2)*12;
      const end=dir<0?66:879;
      const link=cx+dir*Math.min(99+i*21,Math.abs(end-cx)-81);
      const start=cx+dir*66;
      const y2=y+(i<2?-1:1)*(41+i*15);
      routes.push([[start,y],[link,y],[link+dir*38,y2],[end-dir*37,y2],[end,y2+dir*19]]);
    }
    for(let i=0;i<4;i++){
      const x=cx+dir*(15+i*19);
      const y=cy+38+i*9;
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
  for(const points of routes){
    traceLine(c,points,'#101624',8);
    traceLine(c,points,'#47536c',3);
    const [x,y]=points.at(-1);
    c.fillStyle='#161c2b';c.fillRect(x-14,y-7,28,14);
    c.fillStyle='#62697a';c.fillRect(x-12,y-5,24,2);
  }
}
function drawCircuitLight(routes){
  routes.forEach((points,i)=>{
    traceLine(ctx,points,tint+'37',6);
    traceLine(ctx,points,tint+'9d',1);
    const [x,y]=points.at(-1);rect(x-4,y-2,8,3,tint);
    if(reduced.matches||i%2)return;
    const t=(roomClock*.66+i*.28)%1;
    const index=Math.min(points.length-2,Math.floor(t*(points.length-1)));
    const u=t*(points.length-1)-index;
    const [x0,y0]=points[index],[x1,y1]=points[index+1];
    rect(Math.round(x0+(x1-x0)*u)-1,Math.round(y0+(y1-y0)*u)-1,3,3,'#ecfbff');
  });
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
