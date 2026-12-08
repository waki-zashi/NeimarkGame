'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const art={}, floorNames=['Серверная','Кибер-офис','Цитадель ядра'];
const roomNames=[
 ['Коммутационный зал','Шинный узел','Холодный резерв'],
 ['Ночная смена','Диспетчерская','Архив проектов'],
 ['Контур памяти','Зал регистров','Тронный зал']
];
const assets=['sword','sword-strike','mage','bite','runner','ram','spit','boss','roza-lock','pavel-lock','roza-free','pavel-free','prop-0','prop-1','prop-2'];
for(let f=0;f<3;f++) for(let r=0;r<3;r++) assets.push('room-'+f+'-'+r);
for(const name of assets){const img=new Image();img.src='assets/'+name+'.png';art[name]=img;}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let passage=null,gate=0,shake=0,shock=null,spellIndex=0;
const spells=[['Σ','#ffcf69'],['sin x','#77dbff'],['x²','#e99aff']];
const keys=new Set(), held=new Set();
let hero='sword', captive='roza', screen='menu', row=0, floor=0, room=0, player, enemies=[], shots=[], sparks=[], cleared=false, paused=false, elapsed=0, tone, serial=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), rand=(a,b)=>a+Math.random()*(b-a);
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bounds={left:43,right:917,top:150,bottom:493};
function pane(id){screen=id;for(const name of ['menu','story','arena','result'])$('#'+name).hidden=name!==id;}
function menuUI(){
  document.querySelectorAll('[data-class]').forEach(b=>b.classList.toggle('chosen',b.dataset.class===hero));
  document.querySelectorAll('[data-target]').forEach(b=>b.classList.toggle('chosen',b.dataset.target===captive));
  $('#portrait').src='assets/'+captive+'-lock.png';
  document.querySelectorAll('.nav').forEach(b=>b.classList.remove('nav'));
  const focus=[$('[data-class="'+hero+'"]'),$('[data-target="'+captive+'"]'),$('#start')][row];focus.classList.add('nav');
}
document.querySelectorAll('[data-class]').forEach(b=>b.onclick=()=>{hero=b.dataset.class;row=0;menuUI();});
document.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{captive=b.dataset.target;row=1;menuUI();});
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});};
$('#again').onclick=()=>{row=0;pane('menu');menuUI();};
$('#start').onclick=start;
function start(){
 const who=captive==='roza'?'принцессу Розу':'короля Павла';
 $('#legend').textContent='В полночь погасли окна кампуса. В глубине третьего этажа Сервер сорвал с себя печать и заточил '+who+' в стеклянной капсуле. По кабелям хлынули баги. В ту ночь за ключом от темницы спустился программист. '+(hero==='mage'?'На его посохе горела последняя уцелевшая формула.':'В его руке горел клинок из единиц и нулей.');
 pane('story');
}
$('#deploy').onclick=deploy;
function deploy(){passage=null;shake=0;shock=null;spellIndex=0;floor=0;room=0;paused=false;elapsed=0;tone=['#cc72ed','#eb7862','#63dbe5','#82db79'][Math.floor(Math.random()*4)];player={hp:8,x:0,y:0,dx:1,dy:0,face:1,attack:0,cd:0,skill:0,guard:0,dash:0,inv:0,walk:false};pane('arena');enter();passage={age:.4,floorChange:true,changed:true};}
const stats={bite:[2,59,48],runner:[1,108,49],ram:[4,48,66],spit:[2,57,51],boss:[18,44,138]};
function spawn(kind,x,y){const [hp,speed,size]=stats[kind];return{kind,x,y,hp,max:hp,speed,size,phase:'hunt',time:rand(.3,.9),angle:0,seq:0,id:++serial,flash:0};}
function enter(){
  gate=0;shock=null;player.x=96;player.y=320;player.inv=.75;shots=[];sparks=[];cleared=false;
  const pools=[[['bite','runner'],['runner','bite','bite'],['runner','runner','bite']],[['ram','bite','runner'],['spit','ram','runner'],['spit','bite','ram','spit']],[['spit','ram','bite','runner'],['ram','spit','runner','runner'],['boss']]];
  const kinds=pools[floor][room];
  enemies=kinds.map((kind,i)=>{
    const y=kind==='boss'?330:190+i*79+rand(-14,14);
    let x=520+rand(0,200);
    if(obstructed(x,y,18))x=750;
    return spawn(kind,x,y);
  });
}
function finish(win){pane('result');$('#ending').textContent=win?(captive==='pavel'?'Павел спасён!':'Роза спасена!'):'Связь потеряна';
  $('#message').textContent=win?'Капсула открыта. Ядро снова под контролем.':'Баги захватили комнату. Попробуй ещё раз.';
  $('#endingArt').src='assets/'+captive+(win?'-free':'-lock')+'.png';}
function advance(){if(!passage)passage={age:0,floorChange:room===2,changed:false};}
function tickPassage(dt){
 passage.age+=dt;
 if(!passage.changed&&passage.age>=.4){
   if(floor===2&&room===2){passage=null;finish(true);return;}
   if(++room===3){room=0;floor++;player.hp=Math.min(8,player.hp+3);}
   enter();passage.changed=true;
 }
 if(passage.age>=(passage.floorChange?2.15:.8))passage=null;
}
function command(key){
 if(screen==='menu'){if(key==='up'||key==='down')row=(row+(key==='up'?2:1))%3;
 else if(key==='left'||key==='right'){if(row===0)hero=hero==='mage'?'sword':'mage';if(row===1)captive=captive==='roza'?'pavel':'roza';}
 else if(key==='ok'){if(row===2){start();return;}row++;}menuUI();return;}
 if(screen==='story'){if(key==='ok')deploy();return;}
 if(screen==='result'){if(key==='ok')$('#again').click();return;}
 if(key==='pause'){paused=!paused;return;}if(paused||passage)return;
 if(key==='skill'&&player.skill<=0){player.skill=1.35;if(hero==='sword'){player.dash=.16;player.inv=.22;}else player.guard=.8;}
}
const bindings={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'ok',Space:'ok',KeyZ:'ok',KeyX:'skill',ShiftLeft:'skill',ShiftRight:'skill',Escape:'pause'};
onkeydown=e=>{const action=bindings[e.code];if(!action||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();keys.add(e.code);if(!e.repeat)command(action);};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{keys.clear();if(screen==='arena')paused=true;};
function pad(){let p;try{p=Array.from(navigator.getGamepads?.()||[]).find(x=>x?.connected);}catch{} const down=i=>!!p?.buttons[i]?.pressed;
 const axis=i=>Math.abs(p?.axes[i]||0)>.24?p.axes[i]:0;
 const x=axis(0)+Number(down(15))-Number(down(14)),y=axis(1)+Number(down(13))-Number(down(12));
 const state={left:x<-.45,right:x>.45,up:y<-.45,down:y>.45,ok:down(0),skill:down(1),pause:down(9)};
 for(const [k,v] of Object.entries(state)){if(v&&!held.has(k))command(k);if(v)held.add(k);else held.delete(k);}
 return{x,y,fire:state.ok};}
// One freestanding installation per room keeps both flanks open for a single-stick dodge.
const fixtures=[
 [[335,215,100,45],[410,326,154,35],[298,356,72,65]],
 [[354,300,142,48],[391,195,74,60],[343,355,160,40]],
 [[418,270,82,66],[323,355,142,34],null]
];
function fixture(){return fixtures[floor][room];}
function obstructed(x,y,pad=0){const box=fixture();return box&&x>box[0]-pad&&x<box[0]+box[2]+pad&&y>box[1]-pad&&y<box[1]+box[3]+pad;}
function slide(o,angle,speed,dt){
 const dx=Math.cos(angle)*speed*dt,dy=Math.sin(angle)*speed*dt;
 const x=clamp(o.x+dx,bounds.left,bounds.right),y=clamp(o.y+dy,bounds.top,bounds.bottom);
 if(!obstructed(x,o.y,9))o.x=x;
 if(!obstructed(o.x,y,9))o.y=y;
}
function pursuit(e){
 const box=fixture();if(!box)return aim(e,player);
 if(e.corner&&dist(e,e.corner)<12)e.corner=null;
 if(e.corner)return aim(e,e.corner);
 const d=dist(e,player),steps=Math.ceil(d/12);
 for(let i=1;i<steps;i++){
  const t=i/steps;if(!obstructed(e.x+(player.x-e.x)*t,e.y+(player.y-e.y)*t,10))continue;
  const [x,y,w,h]=box;
  const corners=[{x:x-18,y:y-18},{x:x+w+18,y:y-18},{x:x-18,y:y+h+18},{x:x+w+18,y:y+h+18}];
  const visible=corners.filter(c=>{if(dist(e,c)<14)return false;const n=Math.ceil(dist(e,c)/10);for(let j=1;j<n;j++){if(obstructed(e.x+(c.x-e.x)*j/n,e.y+(c.y-e.y)*j/n,9))return false;}return true;});
  visible.sort((a,b)=>dist(e,a)+dist(a,player)-dist(e,b)-dist(b,player));
  e.corner=visible[0];break;
 }
 return e.corner?aim(e,e.corner):aim(e,player);
}
function burst(o,color){for(let i=0;i<8;i++)sparks.push({x:o.x,y:o.y,vx:rand(-90,90),vy:rand(-110,45),t:.35,color});}
function damage(e){e.hp--;e.flash=.13;burst(e,'#9bfae4');}
function hurt(){if(player.inv>0||player.guard>0)return;player.hp--;shake=Math.max(shake,5);player.inv=1;burst(player,'#ff836e');if(player.hp<=0)finish(false);}
function shoot(o,angle,friendly,speed,color){const type=friendly?spellIndex++%spells.length:-1;shots.push({type,age:0,hits:new Set(),x:o.x,y:o.y,angle,friendly,speed,color:friendly?spells[type][1]:color,t:2.6});}
function attack(){
 let angle=Math.atan2(player.dy,player.dx);const near=enemies.filter(e=>e.hp>0).sort((a,b)=>dist(player,a)-dist(player,b))[0];
 if(near&&dist(player,near)<(hero==='mage'?360:100))angle=aim(player,near);
 player.swing=angle;player.face=Math.cos(angle)>=0?1:-1;player.attack=.19;player.cd=hero==='mage'?.33:.28;
 if(hero==='mage')shoot(player,angle,true,410,'#72fce7');else for(const e of enemies)if(dist(player,e)<65+e.size*.25&&Math.cos(aim(player,e)-angle)>.12)damage(e);
}
function enemyAI(e,dt){
 const d=dist(e,player), a=aim(e,player);e.time-=dt;e.flash-=dt;e.strike=Math.max(0,(e.strike||0)-dt);
 if(e.phase==='rest'){if(e.time<=0)e.phase='hunt';return;}
 if(e.phase==='rush'){const oldX=e.x,oldY=e.y;slide(e,e.angle,480,dt);if(dist(e,player)<e.size*.32+13)hurt();if(Math.hypot(e.x-oldX,e.y-oldY)<dt*100||e.time<=0||e.x<=43||e.x>=917||e.y<=150||e.y>=493){e.phase='rest';e.time=1.05;burst(e,'#ffc177');}return;}
 if(e.phase==='warn'){if(e.time>0)return;
   if(e.move==='rush'){e.phase='rush';e.time=1.25;return;}
   if(e.move==='spit')shoot(e,e.angle,false,178,'#abff72');
   if(e.move==='ring')for(let i=0;i<10;i++)shoot(e,e.angle+i*Math.PI/5,false,136,'#ff9762');
   if(e.move==='slam'){shake=9;shock={x:e.x,y:e.y,t:.34};}
   if(e.move==='slam'||e.move==='bite'){if(d<(e.move==='slam'?108:49))hurt();burst(e,'#ffc277');}
   e.strike=.20;e.phase='rest';e.time=e.kind==='boss'?.85:.58;return;}
 const trigger={bite:39,runner:41,ram:285,spit:310,boss:350}[e.kind];
 if(d<trigger&&e.time<=0){
   e.move={bite:'bite',runner:'bite',ram:'rush',spit:'spit'}[e.kind];
   if(e.kind==='boss'){const list=e.hp<=e.max/2?['rush','slam','ring']:['rush','slam'];e.move=list[e.seq%list.length];if(e.move==='slam'&&d>104){slide(e,a,102,dt);return;}e.seq++;}
   e.angle=a;e.phase='warn';e.time=e.kind==='runner'?.24:e.kind==='boss'?.85:.52;return;}
 slide(e,pursuit(e)+(e.kind==='runner'?.65*Math.sin(elapsed*8+e.id):0)+(e.kind==='spit'&&d<155?Math.PI:0),e.speed,dt);
}
function update(dt,input){
 if(passage){tickPassage(dt);return;}
 elapsed+=dt;shake=Math.max(0,shake-30*dt);if(shock){shock.t-=dt;if(shock.t<=0)shock=null;}
 if(cleared)gate=Math.min(1,gate+dt*2.7);
 for(const k of ['attack','cd','skill','guard','dash','inv'])player[k]=Math.max(0,player[k]-dt);
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=input.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),y=input.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
 player.walk=Math.hypot(x,y)>.1;
 if(player.walk&&player.dash<=0){const a=Math.atan2(y,x);player.dx=Math.cos(a);player.dy=Math.sin(a);if(Math.abs(x)>.1)player.face=Math.sign(x);}
 if(player.walk||player.dash>0)slide(player,Math.atan2(player.dy,player.dx),player.dash>0?570:204,dt);
 if((input.fire||keys.has('KeyZ')||keys.has('Space'))&&player.cd<=0)attack();
 for(const e of enemies){if(e.hp>0)enemyAI(e,dt);if(screen!=='arena')return;}
 for(const s of shots){s.age+=dt;s.t-=dt;const drift=s.type===1?Math.cos(s.age*18)*110*dt:0;s.x-=Math.sin(s.angle)*drift;s.y+=Math.cos(s.angle)*drift;s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;
 if(obstructed(s.x,s.y)){s.t=0;continue;}
 if(s.friendly){const hit=enemies.find(e=>e.hp>0&&!s.hits.has(e.id)&&dist(e,s)<e.size*.33+6);if(hit){damage(hit);s.hits.add(hit.id);if(s.type!==2||s.hits.size>=2)s.t=0;}}
 else if(dist(s,player)<20){hurt();s.t=0;if(screen!=='arena')return;}}
 shots=shots.filter(s=>s.t>0&&s.x>28&&s.x<933&&s.y>130&&s.y<507);enemies=enemies.filter(e=>e.hp>0);
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;}sparks=sparks.filter(p=>p.t>0);
 if(!enemies.length&&!cleared){cleared=true;shots=[];}
 if(cleared&&gate>.85&&player.x>893&&Math.abs(player.y-316)<39)advance();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(x,y,xx,yy,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function circle(x,y,r,color,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();}}
function label(str,x,y,size,color='#e7f2ef',align='left'){ctx.font='bold '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);}
function drawImg(name,x,y,w,h){const im=art[name];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x,y,w,h);}
function sprite(name,x,y,h,face=1,bob=0,tilt=0,stride=0){const im=art[name];if(!im?.naturalWidth)return;const w=h*im.naturalWidth/im.naturalHeight;
 ctx.save();ctx.translate(Math.round(x),Math.round(y+bob));ctx.rotate(tilt);ctx.scale(face,1);const cut=Math.floor(im.height*.76),split=Math.floor(im.width/2);
 ctx.drawImage(im,0,0,im.width,cut,-w/2,-h*.7,w,h*cut/im.height);
 for(let leg=0;leg<2;leg++){const sx=leg*split,sw=leg?im.width-split:split,step=Math.round(stride*(leg?-1:1)*2);
 ctx.drawImage(im,sx,cut,sw,im.height-cut,-w/2+w*sx/im.width+step,-h*.7+h*cut/im.height,w*sw/im.width,h*(1-cut/im.height)-Math.abs(step));}ctx.restore();}
function roomArt(){
 drawImg('room-'+floor+'-'+room,0,0,960,540);
 const box=fixture();if(box){const [x,y,w,h]=box;rect(x+5,y+5,w,h,'#10172288');rect(x-2,y-2,w+4,h+4,'#0c1821');drawImg('prop-'+floor,x,y,w,h);}
 // Retracting steel shutters reveal an illuminated passage beyond the east wall.
 const lift=room===2,final=floor===2&&lift;
 rect(893,262,52,108,'#09111c');rect(898,267,44,98,'#25404a');
 if(final)drawImg(captive+(cleared?'-free':'-lock'),856,190,84,66);
 for(let i=0;i<5;i++){const x=900+i*8;line(x,268+i*2,x,361-i*2,'#38606a');}
 const open=Math.round(gate*46);
 for(const y of [267-open,316+open]){
   ctx.save();ctx.beginPath();ctx.rect(897,267,46,98);ctx.clip();
   rect(897,y,46,49,'#41515b');rect(900,y+4,37,40,'#303e4b');for(let i=0;i<3;i++)line(904,y+9+i*11,933,y+9+i*11,'#62717a',2);
   ctx.restore();
 }
 const light=cleared?'#9cffe0':'#ed775d';
 for(const y of [259,368]){rect(886,y,59,6,'#17202b');rect(889,y+1,49,3,light);}
 if(cleared){for(let i=0;i<3;i++){const x=850+i*16;const c=(Math.floor(elapsed*4)%3===i)?'#dbfff0':'#54a39a';line(x,309,x+7,316,c,3);line(x+7,316,x,323,c,3);}}
 if(lift&&!final){line(909,297,918,287,light);line(918,287,927,297,light);}

}
function enemyCue(e){if(e.phase!=='warn')return;const c='#ff9473';
 if(e.move==='rush'||e.move==='spit'){const len=e.move==='rush'?600:320;line(e.x,e.y,e.x+Math.cos(e.angle)*len,e.y+Math.sin(e.angle)*len,'#ff815750',e.move==='rush'?24:4);}
 else circle(e.x,e.y,e.move==='slam'?108:e.move==='ring'?75:44,c);}
function render(){
 ctx.imageSmoothingEnabled=false;ctx.save();if(shake&&!reduced.matches)ctx.translate(Math.round(rand(-shake,shake)),Math.round(rand(-shake,shake)));roomArt();for(const e of enemies)enemyCue(e);
 const actors=[...enemies,player].sort((a,b)=>a.y-b.y);
 for(const o of actors){const isHero=o===player;const name=isHero?(hero==='sword'&&player.attack>0?'sword-strike':hero):o.kind,h=isHero?63:o.size;
 ctx.save();ctx.fillStyle='#06121970';ctx.beginPath();ctx.ellipse(o.x,o.y+h*.23,h*.35,h*.105,0,0,7);ctx.fill();
 if((isHero&&player.inv>0&&Math.floor(elapsed*16)%2)||(!isHero&&o.flash>0))ctx.globalAlpha=.6;
 const moving=isHero?player.walk:o.phase==='hunt'||o.phase==='rush';
 const wave=moving?Math.sin(elapsed*(isHero?14:11)+(o.id||0)):Math.sin(elapsed*3)*.3;
 const wind=!isHero&&o.phase==='warn', hit=isHero?player.inv>.81:o.flash>0;
 const recoil=hit?-4:wind?-3:!isHero&&o.strike>0?Math.sin(o.strike/.2*Math.PI)*9:0;
 const lean=wind?-.11:!isHero&&o.phase==='rush'?.17:isHero&&player.attack>0?.09:0;
 if(hit)ctx.filter='brightness(1.7)';
 sprite(name,o.x+recoil*(isHero?player.face:Math.sign(player.x-o.x)),o.y,h,isHero?(hero==='sword'?-player.face:player.face):(o.kind==='boss'?1:player.x>o.x?1:-1),-Math.abs(wave)*2,wave*.045+lean,moving?wave:0);ctx.restore();
 if(!isHero&&o.kind!=='boss'&&o.hp<o.max){rect(o.x-13,o.y-h*.76,26,3,'#16252c');rect(o.x-13,o.y-h*.76,26*o.hp/o.max,3,'#f28a78');}}
 if(player.guard>0){circle(player.x,player.y,37,'#72eadf');circle(player.x,player.y,34,'#72eadf26',true);}
 if(player.attack>0&&hero==='sword'){
 const sweep=player.swing-1.17+2.34*(1-player.attack/.19);
 ctx.save();ctx.translate(player.x,player.y);ctx.rotate(sweep);
 for(let i=1;i<=5;i++){const a=-i*.16;label(i%2?'1':'0',Math.cos(a)*(46+i),Math.sin(a)*(46+i),11,i%2?'#9effed':'#eec676');}
 line(7,0,53,0,'#1b3853',9);line(9,0,52,0,'#57dacf',6);line(14,-1,55,-1,'#e1fff0',2);line(12,-7,12,7,'#ffc177',4);ctx.restore();}
 for(const s of shots){if(s.friendly){line(s.x,s.y,s.x-Math.cos(s.angle)*15,s.y-Math.sin(s.angle)*15,s.color+'77',3);label(spells[s.type][0],s.x,s.y+5,18,s.color,'center');}else{circle(s.x,s.y,8,s.color+'55',true);circle(s.x,s.y,4,s.color,true);}}
 if(shock)circle(shock.x,shock.y,15+(1-shock.t/.34)*100,'#ffc38f');
 for(const p of sparks)rect(p.x,p.y,4,4,p.color);
 ctx.restore();rect(0,0,960,58,'#101a27');label('Этаж '+(floor+1)+' — Комната '+(room+1),26,29,21);label(roomNames[floor][room],27,49,14,'#adcac7');
 for(let i=0;i<8;i++)rect(693+i*29,23,24,13,i<player.hp?'#f78378':'#314453');
 label(hero==='mage'?'Барьер':'Рывок',693,54,13);rect(765,44,154,6,'#344957');rect(765,44,154*(1-player.skill/1.35),6,'#82e1cb');
 const boss=enemies.find(e=>e.kind==='boss');if(boss){rect(288,515,384,13,'#314450');rect(290,517,380*boss.hp/boss.max,9,'#ff775f');label('БОСС-СЕРВЕР',480,509,13,'#fff','center');}
 if(passage){const t=passage.age,end=passage.floorChange?2.15:.8;
 const opacity=Math.min(1,t/.4,(end-t)/.4);ctx.save();ctx.globalAlpha=clamp(opacity,0,1);rect(0,0,960,540,'#0c1522');
 if(passage.floorChange&&passage.changed){label('ЭТАЖ '+(floor+1),480,225,18,'#ffb888','center');label(floorNames[floor],480,287,50,'#fff1d5','center');line(424,316,536,316,'#77c9be');}ctx.restore();}
 if(paused){rect(0,0,960,540,'#08131be8');label('Пауза',480,263,48,'#ecfff7','center');label('Esc / Start — продолжить',480,302,18,'#b3c9cf','center');}
}
menuUI();let last=performance.now();
function frame(now){const dt=Math.min(.034,(now-last)/1000);last=now;const input=pad();if(screen==='arena'){if(!paused)update(dt,input);if(screen==='arena')render();}requestAnimationFrame(frame);}
requestAnimationFrame(frame);

