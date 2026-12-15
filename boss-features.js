'use strict';

const roofBossFeatures=(()=>{
  const tau=Math.PI*2;
  const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const eased=t=>t*t*(3-2*t);
  const polar=(p,a,r)=>({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
  const center=(x,y)=>({x:cap(x,90,870),y:cap(y,177,465)});
  const dot=(p,r,kind)=>({...p,shape:'dot',r,kind});
  const cable=(a,b,r,kind)=>({...a,b,shape:'cable',r,kind});
  const palette={eye:'#ff6658',web:'#71f4f3',cassette:'#ffcb73',armor:'#b6c6ff',burrow:'#ffab79',pincer:'#f78ce0'};
  const stance={
    eye:{crouch:9,lean:12,kick:15,tilt:.045},
    web:{crouch:18,lean:5,kick:9,tilt:.034},
    cassette:{crouch:-10,lean:6,kick:13,tilt:.04},
    armor:{crouch:-16,lean:3,kick:17,tilt:.025},
    burrow:{crouch:27,lean:5,kick:19,tilt:.05},
    pincer:{crouch:17,lean:17,kick:15,tilt:.065}
  };
  const eyeEnd=2.8, armorTurn=1.22;
  const webTimes=[.45,1.08,1.71,2.28], cassetteTimes=[.64,1.09,1.53,1.96];
  const burrowTimes=[.92,1.76,2.52], pincerTimes=[.28,1.58];
  const burrowLead=.72;
  function track(run,t,player){
    if(run.key==='burrow'){
      for(const [i,beat] of burrowTimes.entries()){
        if(!run.spots[i]&&t>=beat-burrowLead)run.spots[i]=center(player.x,player.y);
      }
    }
    if(run.key==='pincer'&&!run.jaws[1]&&t>=.95)run.jaws[1]=center(player.x,player.y);
  }

  const eyeRelease=.07,eyeDock=.09;
  function eyeDetached(t){return t>eyeRelease&&t<eyeEnd-eyeDock;}
  function eyePoint(run,t){
    const mount=run.eyeMount;
    const fly=eased(cap((t-eyeRelease)/(.37-eyeRelease),0,1));
    const returning=eased(cap((t-2.33)/(eyeEnd-eyeDock-2.33),0,1));
    const wave=cap((t-.37)/1.96,0,1);
    const target=center(run.target.x+run.side*Math.sin(wave*Math.PI*2)*161,run.target.y+Math.sin(wave*Math.PI*3)*112);
    return mix(mix(run.eyeLaunch??mount,target,fly),mount,returning);
  }
  function eyeSize(run,t){
    const lift=eased(cap((t-eyeRelease)/.35,0,1));
    const dock=eased(cap((eyeEnd-eyeDock-t)/.32,0,1));
    return run.eyeScale*(1+.12*lift*dock);
  }
  function eyeShapes(run,t){
    if(t<.32||t>2.47)return [];
    const end=eyePoint(run,t);
    return [cable(run.eyeMount,end,7,'eye'),{...dot(end,22*eyeSize(run,t),'eye'),ry:17*eyeSize(run,t)}];
  }
  function webShapes(run,t){
    return webTimes.flatMap((start,i)=>{
      const p=(t-start)/.53;
      if(p<0||p>=1)return [];
      const [a,b]=run.links[i];
      return [cable(mix(a,b,cap(p-.24,0,1)),mix(a,b,cap(p+.12,0,1)),8,'web')];
    });
  }
  function cassetteShapes(run,t){
    return run.ports.flatMap(({point,beat})=>t>=beat&&t<beat+.3?[dot(point,39,'cassette')]:[]);
  }
  function platePoint(run,i,t){
    const ray=i*tau/6+run.heading;
    const out=eased(cap(t/.83,0,1));
    const back=eased(cap((t-armorTurn)/1.11,0,1));
    return polar(run.origin,ray+back*(i%2===0?.73:-.73),36+(run.reach[i]-36)*out*(1-back));
  }
  function armorShapes(run,t){
    if((t<.14||t>=.83&&t<armorTurn)||t>2.28)return [];
    return run.reach.map((_,i)=>dot(platePoint(run,i,t),20,'armor'));
  }
  function burrowShapes(run,t){
    return burrowTimes.flatMap((beat,i)=>t>=beat&&t<=beat+.31?[dot(run.spots[i],60,'burrow')]:[]);
  }
  function pincerPoint(run,wave,sign,t){
    const point=run.jaws[wave], heading=run.heading+wave*Math.PI/2;
    const distance=156-138*eased(cap(t/.53,0,1));
    return {tip:polar(point,heading,distance*sign),back:polar(point,heading,(distance+43)*sign)};
  }
  function pincerShapes(run,t){
    const shapes=[];
    for(const [i,beat] of pincerTimes.entries()){
      const age=t-beat;
      if(age<.08||age>.66)continue;
      for(const sign of [-1,1]){
        const {tip,back}=pincerPoint(run,i,sign,age);
        shapes.push(cable(tip,back,20,'pincer'));
      }
    }
    return shapes;
  }

  const patterns={
    eye:{name:'Вылет глаза',prep:1.04,active:eyeEnd,rest:.82,cue:'robot-pulse',beats:[0,.95,1.78],
      setup:({target})=>({side:target.x>480?-1:1}),shapes:eyeShapes},
    web:{name:'Паучья сеть',prep:1.23,active:2.86,rest:.76,cue:'robot-cross',beats:webTimes,
      setup:()=>{const nodes=[{x:106,y:194},{x:850,y:222},{x:805,y:462},{x:145,y:435}];
        return {nodes,links:[[nodes[0],nodes[2]],[nodes[1],nodes[3]],[nodes[0],nodes[1]],[nodes[3],nodes[2]]]};},shapes:webShapes},
    cassette:{name:'Серверные кассеты',prep:1.18,active:2.32,rest:.72,cue:'robot-fan',beats:cassetteTimes,
      setup:({target})=>({ports:[center(target.x,target.y),center(target.x-169,target.y+109),
        center(target.x+168,target.y-92),center(target.x-36,target.y-136)]
        .map((point,i)=>({point,beat:cassetteTimes[i]}))}),shapes:cassetteShapes},
    armor:{name:'Броня на выброс',prep:1.04,active:2.36,rest:.94,cue:'robot-ring',beats:[0,armorTurn],
      setup:({target,origin})=>({reach:[235,204,238,216,224,210],heading:Math.atan2(target.y-origin.y,target.x-origin.x)}),shapes:armorShapes},
    burrow:{name:'Погоня под крышей',prep:1.02,active:2.94,rest:.91,cue:'robot-breach',beats:burrowTimes,
      setup:()=>({spots:[]}),shapes:burrowShapes},
    pincer:{name:'Двойной захват',prep:1.09,active:2.36,rest:.84,cue:'robot-slam',beats:pincerTimes,
      setup:({target,origin})=>({jaws:[center(target.x,target.y)],
        heading:Math.atan2(target.y-origin.y,target.x-origin.x)+Math.PI/2}),shapes:pincerShapes}
  };

  function circle(c,p,r,color,width=2){
    c.beginPath();c.arc(p.x,p.y,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function line(c,a,b,color,width=2){
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function pixel(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);}
  function polygon(c,points,color){
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function plate(c,p,a,color){
    c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(a);
    polygon(c,[[-17,-10],[-8,-17],[11,-17],[18,-8],[13,13],[-12,14],[-18,6]],'#191827');
    polygon(c,[[-14,-8],[-7,-14],[10,-14],[14,-7],[10,10],[-11,11],[-14,5]],'#6c718c');
    pixel(c,-9,-11,17,3,color);pixel(c,-9,4,14,2,'#30304b');
    pixel(c,-11,-4,3,3,'#ecad85');pixel(c,8,-4,3,3,'#ecad85');
    c.restore();
  }
  function claw(c,tip,back,color,frame){
    const fromRight=back.x<tip.x;
    const mount=mix(tip,back,.94);
    c.save();
    c.translate(Math.round(mount.x),Math.round(mount.y));
    c.rotate(Math.atan2(tip.y-back.y,tip.x-back.x)-Math.PI/2);
    roofBossAnimation.claw(c,fromRight?5:4,frame,56);
    pixel(c,-2,1,4,2,color);
    c.restore();
  }
  function crack(c,p,color,fraction){
    circle(c,p,60,color+'95');
    for(let i=0;i<6;i++){
      const a=i*tau/6+.19;
      const start=polar(p,a,8),joint=polar(p,a+.22,27*fraction),end=polar(p,a,53*fraction);
      line(c,start,joint,color,2);line(c,joint,end,color,2);
    }
  }
  function draw(c,run,t,warning){
    const key=run.key,color=palette[key],p=warning?cap(t/run.spec.prep,0,1):1;
    if(key==='eye'){
      const mount=run.eyeMount,tip=eyePoint(run,warning?.37:t);
      if(warning){
        c.setLineDash([6,8]);
        line(c,mount,tip,color+'aa',2);
        c.setLineDash([]);
        const width=26+12*(1-p),height=18+9*(1-p);
        for(const x of [-1,1])for(const y of [-1,1]){
          const xx=Math.round(tip.x+x*width),yy=Math.round(tip.y+y*height);
          pixel(c,xx+(x>0?-7:0),yy,8,2,color);
          pixel(c,xx,yy+(y>0?-7:0),2,8,color);
        }
      }else if(eyeDetached(t)){
        const active=t>=.32&&t<=2.47;
        line(c,mount,tip,'#231727',active?14:7);
        line(c,mount,tip,active?'#a14b4b':'#733845',active?10:4);
        line(c,mount,tip,active?'#f48b64':'#af6f70',2);
        const length=Math.hypot(tip.x-mount.x,tip.y-mount.y), joints=Math.floor(length/13);
        const a=Math.atan2(tip.y-mount.y,tip.x-mount.x);
        for(let i=1;i<joints;i++){
          const joint=mix(mount,tip,i/joints);
          const normal=a+Math.PI/2,ring=active?4:2;
          line(c,polar(joint,normal,ring),polar(joint,normal,-ring),'#422636',2);
          if(active&&(i+Math.floor(t*13))%4===0)pixel(c,joint.x-2,joint.y-1,4,2,'#ffd4a2');
        }
      }
    }else if(key==='web'){
      for(const [i,point] of run.nodes.entries()){
        const deploy=warning?eased(cap(p*1.7-i*.2,0,1)):1;
        const mount=mix(run.origin,point,deploy);
        if(warning&&deploy>0&&deploy<1)line(c,run.origin,mount,color+'85',2);
        plate(c,mount,t*.7,color);
      }
      for(const [i,[a,b]] of run.links.entries()){
        c.setLineDash([10,8]);line(c,a,b,color+(t>webTimes[i]&&!warning?'42':'8d'));c.setLineDash([]);
        if(warning||t<webTimes[i]){
          const spark=mix(a,b,(t*1.6+i*.13)%1);pixel(c,spark.x-2,spark.y-2,4,4,color);
        }
      }
    }else if(key==='cassette'){
      for(const [i,{point,beat}] of run.ports.entries()){
        if(!warning&&t>beat+.48)continue;
        const lift=54+i%2*13, hover={x:point.x,y:point.y-lift};
        const port=warning?mix({x:run.origin.x,y:run.origin.y-57},hover,eased(cap(p*1.65-i*.19,0,1))):hover;
        const charging=warning||t<beat;
        if(charging){
          circle(c,point,39,color+'88');
          circle(c,point,14+22*(warning?p:cap((t-beat+.55)/.55,0,1)),color+'bc',1);
        }else if(t<beat+.3){
          pixel(c,point.x-9,port.y,18,lift,color+'95');pixel(c,point.x-3,port.y,6,lift,'#fff2ca');
        }
        plate(c,port,0,charging?color:'#fff4d8');
      }
    }else if(key==='armor'){
      for(let i=0;i<run.reach.length;i++){
        const point=platePoint(run,i,warning?0:t);
        if(warning){
          const end=platePoint(run,i,.83);
          c.setLineDash([3,8]);line(c,point,end,color+'90');c.setLineDash([]);
        }else if(t>.03&&t<2.33){
          drawBossArmorPart(c,point,i*tau/6+t*3.1,i%2===1);
        }
      }
    }else if(key==='burrow'){
      for(const [i,beat] of burrowTimes.entries()){
        const age=t-beat;
        if(warning||!run.spots[i]||age>.43)continue;
        const point=run.spots[i];
        const from=i?run.spots[i-1]:roofBreach;
        const progress=cap(1+age/burrowLead,0,1);
        let last=from;
        for(let j=1;j<=Math.floor(progress*14);j++){
          const next=mix(from,point,j/14);
          if(j<14)next.y+=j%2?5:-5;
          line(c,last,next,'#211934',5);
          line(c,last,next,color,2);
          last=next;
        }
        crack(c,point,color,progress);
        if(age<0)circle(c,point,60*(1-progress),'#ffedc6',2);
        if(!warning&&age>=0&&age<.31){
          const lift=Math.sin(age/.31*Math.PI)*34;
          for(const sign of [-1,1]){
            const tip={x:point.x+sign*18,y:point.y-lift},base={x:point.x+sign*28,y:point.y+12};
            claw(c,tip,base,color,age<.13?1:2);
          }
        }
      }
    }else if(key==='pincer'){
      for(const [i,beat] of pincerTimes.entries()){
        const age=t-beat;
        if(!run.jaws[i]||(!warning&&age>.75))continue;
        for(const sign of [-1,1]){
          const twitch=warning&&sign<0?Math.max(0,Math.sin(p*Math.PI*5))*.09:0;
          const {tip,back}=pincerPoint(run,i,sign,warning?twitch:age);
          if(warning||age<.08){c.setLineDash([7,6]);line(c,tip,run.jaws[i],color+'b0');c.setLineDash([]);}
          const mount={x:run.origin.x+sign*56,y:run.origin.y-24};
          const deploy=warning?eased(cap((p-(sign>0?.14:0))/.72,0,1)):1;
          if(deploy>.3){
            const jaw=mix(mount,tip,deploy);
            const base=mix({x:mount.x+sign*41,y:mount.y},back,deploy);
            if(warning&&deploy<.98)line(c,mount,base,color+'83',2);
            claw(c,jaw,base,color,warning||age<.15?0:age<.42?1:age<.63?2:3);
          }
        }
      }
    }
  }
  function mode(run,t){
    return {submerged:run.key==='burrow'&&t<2.83,exposed:run.key==='armor'&&t>.21&&t<2.28};
  }
  function drawKitchen(c,boss,x,y){
    const fight=boss?.roofCombat;
    if(!boss?.submerged||fight?.run?.key!=='burrow')return;
    const time=fight.age/fight.run.timing;
    const cx=x-88+(time*92)%173;
    c.save();
    c.globalAlpha=.73;
    pixel(c,cx-17,y-13,34,17,'#23192a');
    pixel(c,cx-12,y-17,24,7,'#322434');
    for(let i=0;i<6;i++){
      const sign=i<3?-1:1,step=Math.sin(time*22+i*1.8)*5;
      line(c,{x:cx+sign*13,y:y-10+i%3*3},{x:cx+sign*(25+step),y:y+3+i%3*3},'#241d2c',4);
    }
    pixel(c,cx+9,y-5,4,4,'#ff7461');
    c.restore();
  }
  return {track,patterns,palette,stance,draw,mode,drawKitchen,eyeDetached,eyePoint,eyeSize};
})();
