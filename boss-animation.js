'use strict';

const roofBossAnimation=(()=>{
  // Each attack has its own row of complete, registered poses.
  const sheets={
    signal:{columns:4,keys:['scan','spiral','ping']},
    systems:{columns:4,keys:['web','cassette','blocks']},
    impact:{columns:4,keys:['armor','burrow','core']},
    precision:{columns:6,keys:['eye','pincer']},
    vortex:{columns:4}
  };
  const tracks={};
  for(const [name,layout] of Object.entries(sheets)){
    loadWorldImage('boss-animation-'+name);
    layout.keys?.forEach((key,row)=>{tracks[key]={name,columns:layout.columns,row};});
  }
  loadWorldImage('boss-animation-claws');
  const cell=256;
  const foot=168, center=128;

  function sprite(target,name,columns,index,x,y,w,h=w){
    const sheet=worldArt['boss-animation-'+name];
    if(!sheet?.naturalWidth)return false;
    target.drawImage(sheet,index%columns*cell,Math.floor(index/columns)*cell,cell,cell,x,y,w,h);
    return true;
  }
  const optics={
    scan:[[221,262],[250,262],[274,262],[248,262]],
    spiral:[[253,262],[252,262],[253,262],[251,262]],
    ping:[[250,262],[267,262],[261,262],[247,262]],
    web:[[244,262],[247,262],[244,262],[246,262]],
    cassette:[[245,262],[246,262],[246,262],[245,262]],
    blocks:[[245,262],[247,262],[247,262],[247,262]],
    armor:[[248,262],[244,262],[243,262],[244,262]],
    burrow:[[246,262],[243,262],[246,262],[244,262]],
    core:[[246,262],[245,262],[244,262],[239,262]],
    pincer:[[244,262],[244,262],[244,262],[244,262],[244,262],[245,262]],
    eye:[[245,262],[246,262],[242,289],[249,262],[249,262],[245,262]]
  };
  function optic(key,frame){
    const point=optics[key]?.[frame];
    return point?{x:point[0],y:point[1]}:bossEyeAnchor;
  }
  function frame(key,phase,t,progress,recovery,recoil,release,side){
    if(key==='scan'){
      if(phase==='COOLDOWN')return 3;
      return side<-.32?0:side>.32?2:1;
    }
    if(key==='eye'){
      if(phase==='TELEGRAPH')return progress<.3?0:progress<.76?1:2;
      if(phase==='ATTACK')return release?(t<1.6?3:4):t<.12?2:5;
      return recovery>.46?5:0;
    }
    if(key==='pincer'){
      if(phase==='TELEGRAPH')return progress<.32?0:progress<.72?1:2;
      if(phase==='ATTACK'){
        const strike=t<1.18?t-.28:t-1.22;
        if(strike<.04)return 2;
        if(strike<.23)return 3;
        return strike<.5?4:5;
      }
      return recovery>.35?5:0;
    }
    if(phase==='TELEGRAPH')return progress<.23?0:progress<.68?1:key==='burrow'?2:1;
    if(phase==='ATTACK'){
      if(key==='burrow')return 3;
      if(key==='armor'&&t>.08&&t<2.25)return 2;
      if(key==='core'&&t<2.55)return recoil>.18?2:1;
      return t<.24||recoil>.24?2:3;
    }
    if(key==='web')return recovery>.68?3:recovery>.35?1:0;
    return recovery>.42?3:0;
  }
  function body(target,boss,size,pose){
    const track=tracks[pose.key];
    if(!track)return false;
    const scale=bossSpriteScale(size)*2;
    const side=cell*scale;
    target.save();
    target.translate(Math.round(boss.x)+pose.lean*scale/2,Math.round(boss.y+12)+pose.crouch*scale/2);
    target.rotate(pose.tilt);
    const drawn=sprite(target,track.name,track.columns,track.row*track.columns+pose.frame,
      -center*scale,-foot*scale,side);
    target.restore();
    return drawn;
  }
  function vortexFrame(warn,progress,count,returning){
    if(warn)return progress<.26?0:progress<.66?1:2;
    if(!count)return returning?11:2;
    if(count<6)return count+2;
    return returning?10:8+Math.floor(progress*4)%2;
  }
  function vortex(target,boss,size,index){
    const scale=bossSpriteScale(size)*2;
    return sprite(target,'vortex',4,index,Math.round(boss.x-center*scale),
      Math.round(boss.y+12-foot*scale),cell*scale);
  }
  function claw(target,index,frame,pixelSize=72){
    const front=index>=4,flip=index%2===1;
    target.save();
    if(flip)target.scale(-1,1);
    // The coupling is at the top quarter, so departure and docking share one point.
    const drawn=sprite(target,'claws',4,Number(front)*4+frame,-pixelSize/2,-pixelSize*.26,pixelSize);
    target.restore();
    return drawn;
  }
  return {frame,optic,body,vortex,vortexFrame,claw};
})();
