'use strict';

const floorBurst=(()=>{
  loadWorldImage('bug-floor-burst');
  loadWorldImage('bug-floor-dust');

  const cell=128,columns=4;
  const rupture=.40,rise=.46,land=.82;
  const floorFrames=[0,.10,.26,.35,.40,.48,.56,.63,.70,.79,.88,.95];
  const debrisColors=[
    ['#503d37','#896c59','#c2a48b','#dfc8b3'],
    ['#393448','#6d575a','#998386','#c7adab'],
    ['#312b43','#554759','#8e7389','#b895a3']
  ];

  function create(enemy,duration,delay){
    const tier=clamp(Math.floor(floor/2),0,debrisColors.length-1);
    return {
      x:enemy.x,y:enemy.y,enemy,age:-delay,duration,
      size:76+enemy.size*.72,tier,face:player.x<enemy.x?-1:1,
      flying:Array.from({length:enemy.size>=60?14:10},(_,i)=>({
        angle:i*2.39996+rand(-.24,.24),reach:rand(19,63),height:rand(12,46),
        delay:rand(0,.085),life:rand(.30,.57),size:i<3?rand(6,10):rand(2,6),
        spin:rand(-2.2,2.2),layer:i%3
      }))
    };
  }
  function progress(arrival){return clamp(arrival.age/arrival.duration,0,1);}
  function update(arrival,dt){
    const before=progress(arrival);
    arrival.age+=dt;
    const after=progress(arrival);
    if(before<rupture&&after>=rupture){
      const large=arrival.enemy.size>=58;
      gameAudio.cue('world/prop-explosion.ogg',large?.32:.21,125,'floor-rupture');
      if(!reduced.matches)shake=Math.max(shake,large?3:2);
    }
    if(before<land&&after>=land){
      gameAudio.cue('world/metal-break.ogg',.22,150,'floor-settle');
    }
    if(after>=1)arrival.enemy.animationAge=(1-rise)*1.5;
    return after>=1;
  }
  function atlas(name,frame,x,y,size,alpha=1){
    const art=worldArt[name];
    if(!art?.naturalWidth)return false;
    ctx.save();
    ctx.globalAlpha*=alpha;
    ctx.drawImage(art,(frame%columns)*cell,Math.floor(frame/columns)*cell,cell,cell,
      Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));
    ctx.restore();
    return true;
  }
  function drawGround(arrival){
    if(arrival.age<0)return;
    const {x,y,size,tier}=arrival;
    const p=progress(arrival);
    let frame=0;
    for(let i=1;i<floorFrames.length&&p>=floorFrames[i];i++)frame=i;
    const alpha=clamp((1-p)/.12,0,1);
    ctx.save();
    // Floor assets are independent decals. The room canvas and collision boxes are never edited.
    ctx.beginPath();
    ctx.rect(bounds.left-22,bounds.top-14,bounds.right-bounds.left+45,bounds.bottom-bounds.top+30);
    ctx.clip();
    if(!atlas('bug-floor-burst',frame,x,y+7,size,alpha)){
      ctx.globalAlpha*=alpha;
      const radius=size*(.09+Math.min(p,.55)*.32);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        const tip={x:x+Math.cos(a)*radius,y:y+7+Math.sin(a)*radius*.48};
        const joint={x:x+(tip.x-x)*.58+3,y:y+7+(tip.y-y-7)*.4};
        line(x,y+7,joint.x,joint.y,debrisColors[tier][0],2);
        line(joint.x,joint.y,tip.x,tip.y,debrisColors[tier][0],1);
      }
    }
    if(tier===2&&p>.30&&p<.87){
      const flash=Math.sin((p-.30)/.57*Math.PI);
      ctx.globalAlpha=flash*.63;
      const radius=(.18+.15*flash)*size;
      for(let i=0;i<7;i++){
        const a=i*2.39;
        const xx=Math.round(x+Math.cos(a)*radius), yy=Math.round(y+7+Math.sin(a)*radius*.43);
        rect(xx,yy,3+i%2,2,i%2?'#e98df9':'#8c438e');
      }
    }
    ctx.restore();
  }
  function drawDebris(arrival,front){
    const {x,y,tier,flying}=arrival;
    const age=arrival.age-arrival.duration*rupture;
    if(age<0)return;
    const colors=debrisColors[tier];
    for(const shard of flying){
      const {angle,reach,height,delay,life,size,spin,layer}=shard;
      const p=(age-delay)/life;
      if(p<0||p>=1)continue;
      const below=Math.sin(angle)>.02;
      if(front!==below)continue;
      const travel=p<.68?p/.68*.89:.89+(p-.68)/.32*.11;
      const lift=p<.67?Math.sin(p/.67*Math.PI)*height:Math.sin((p-.67)/.33*Math.PI)*height*.17;
      const xx=Math.round(x+Math.cos(angle)*reach*travel);
      const yy=Math.round(y+8+Math.sin(angle)*reach*.52*travel);
      ctx.save();
      ctx.globalAlpha=clamp((1-p)/.27,0,1);
      rect(xx-2,yy-1,Math.max(3,Math.round(size)),2,'#241c2a77');
      ctx.translate(xx,yy-Math.round(lift));
      ctx.rotate(reduced.matches?0:Math.round((angle+spin*p)*4)/4);
      rect(-size/2,-size*.3,size,size*.8,colors[0]);
      rect(-size/2,-size*.35,size-1,size*.53,colors[1+layer]);
      rect(-size/2,-size*.37,Math.max(2,size*.61),1,colors[3]);
      ctx.restore();
    }
  }
  function dust(arrival,front){
    const p=progress(arrival);
    if(p<rupture+.035)return;
    const {x,y,size}=arrival;
    const time=clamp((p-rupture-.035)/.55,0,.999);
    const frame=Math.floor(time*8);
    const alpha=(front?.58:.57)*clamp((1-p)/.18,0,1);
    atlas('bug-floor-dust',frame,x,y+(front?14:4),size*(front?1.06:1.16),alpha);
  }
  function drawActor(arrival){
    const p=progress(arrival);
    if(arrival.age<0||p<rupture)return;
    const {enemy,x,y,face}=arrival;
    dust(arrival,false);
    drawDebris(arrival,false);
    if(p>=rise){
      const phase=clamp((p-rise)/(land-rise),0,1);
      const entrance=phase*phase*(3-2*phase);
      const bounce=p<land?-8*Math.sin(entrance*Math.PI):0;
      const lower=Math.round((1-entrance)*enemy.size*.94+bounce);
      const pivot=Math.round(y+12);
      ctx.save();
      if(p<land){
        ctx.beginPath();
        ctx.rect(Math.round(x-100),Math.round(y-115),200,pivot-Math.round(y-115));
        ctx.clip();
      }
      ctx.translate(Math.round(x),pivot+lower);
      ctx.scale(1+(1-entrance)*.08,1-(1-entrance)*.09);
      ctx.translate(-Math.round(x),-pivot);
      const step=Math.max(0,p-rise)*1.5;
      if(infectedKinds[enemy.kind])infectedCombat.drawEnemy(enemy,face,Math.floor(step*9)%4);
      else drawClip(enemy.kind,'walk',step,x,y,enemy.size*1.39,face);
      ctx.restore();
    }
    drawDebris(arrival,true);
    dust(arrival,true);
  }
  return {create,update,drawGround,drawActor};
})();
