'use strict';
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const art={}, floorNames=['Серверная','Кибер-офис','Цитадель ядра'];
for(const name of ['sword','mage','bite','runner','ram','spit','boss','racks','desks','core','pavel-lock','roza-lock']){
  const img=new Image(); img.src='assets/'+name+(['sword','mage','bite','runner','ram','spit','boss'].includes(name)?'.png':'.jpg'); art[name]=img;
}
const keys=new Set(), held=new Set();
let hero='sword', captive='roza', screen='menu', row=0, floor=0, room=0, player, enemies=[], shots=[], sparks=[], cleared=false, paused=false, elapsed=0, tone, serial=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), rand=(a,b)=>a+Math.random()*(b-a);
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bounds={left:43,right:917,top:150,bottom:493};
function pane(id){screen=id;for(const name of ['menu','arena','result'])$('#'+name).hidden=name!==id;}
function menuUI(){
  document.querySelectorAll('[data-class]').forEach(b=>b.classList.toggle('chosen',b.dataset.class===hero));
  document.querySelectorAll('[data-target]').forEach(b=>b.classList.toggle('chosen',b.dataset.target===captive));
  $('#portrait').src='assets/'+captive+'-lock.jpg';
  document.querySelectorAll('.nav').forEach(b=>b.classList.remove('nav'));
  const focus=[$('[data-class="'+hero+'"]'),$('[data-target="'+captive+'"]'),$('#start')][row];focus.classList.add('nav');
}
document.querySelectorAll('[data-class]').forEach(b=>b.onclick=()=>{hero=b.dataset.class;row=0;menuUI();});
document.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{captive=b.dataset.target;row=1;menuUI();});
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});};
$('#again').onclick=()=>{row=0;pane('menu');menuUI();};
$('#start').onclick=start;
function start(){floor=0;room=0;paused=false;elapsed=0;tone=['#cc72ed','#eb7862','#63dbe5','#82db79'][Math.floor(Math.random()*4)];player={hp:8,x:0,y:0,dx:1,dy:0,face:1,attack:0,cd:0,skill:0,guard:0,dash:0,inv:0,walk:false};pane('arena');enter();}
const stats={bite:[2,59,48],runner:[1,108,49],ram:[4,48,66],spit:[2,57,51],boss:[18,44,138]};
function spawn(kind,x,y){const [hp,speed,size]=stats[kind];return{kind,x,y,hp,max:hp,speed,size,phase:'hunt',time:rand(.3,.9),angle:0,seq:0,id:++serial,flash:0};}
function enter(){
  player.x=96;player.y=320;player.inv=.75;shots=[];sparks=[];cleared=false;
  const pools=[[['bite','runner'],['runner','bite','bite']],[['ram','bite','runner'],['spit','ram','runner']],[['spit','ram','bite','runner'],['boss']]];
  const kinds=pools[floor][room];enemies=kinds.map((k,i)=>spawn(k,520+rand(0,200),k==='boss'?330:190+i*79+rand(-14,14)));
}
function finish(win){pane('result');$('#ending').textContent=win?(captive==='pavel'?'Павел спасён!':'Роза спасена!'):'Связь потеряна';
  $('#message').textContent=win?'Капсула открыта. Ядро снова под контролем.':'Баги захватили комнату. Попробуй ещё раз.';
  $('#endingArt').src='assets/'+captive+(win?'-free':'-lock')+'.jpg';}
function advance(){if(floor===2&&room===1){finish(true);return;}room++;if(room===2){room=0;floor++;player.hp=Math.min(8,player.hp+3);}enter();}
function command(key){
 if(screen==='menu'){if(key==='up'||key==='down')row=(row+(key==='up'?2:1))%3;
 else if(key==='left'||key==='right'){if(row===0)hero=hero==='mage'?'sword':'mage';if(row===1)captive=captive==='roza'?'pavel':'roza';}
 else if(key==='ok'){if(row===2){start();return;}row++;}menuUI();return;}
 if(screen==='result'){if(key==='ok')$('#again').click();return;}
 if(key==='pause'){paused=!paused;return;}if(paused)return;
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
function slide(o,angle,speed,dt){o.x=clamp(o.x+Math.cos(angle)*speed*dt,bounds.left,bounds.right);o.y=clamp(o.y+Math.sin(angle)*speed*dt,bounds.top,bounds.bottom);}
function burst(o,color){for(let i=0;i<8;i++)sparks.push({x:o.x,y:o.y,vx:rand(-90,90),vy:rand(-110,45),t:.35,color});}
function damage(e){e.hp--;e.flash=.13;burst(e,'#9bfae4');}
function hurt(){if(player.inv>0||player.guard>0)return;player.hp--;player.inv=1;burst(player,'#ff836e');if(player.hp<=0)finish(false);}
function shoot(o,angle,friendly,speed,color){shots.push({x:o.x,y:o.y,angle,friendly,speed,color,t:2.6});}
function attack(){
 let angle=Math.atan2(player.dy,player.dx);const near=enemies.filter(e=>e.hp>0).sort((a,b)=>dist(player,a)-dist(player,b))[0];
 if(near&&dist(player,near)<(hero==='mage'?360:100))angle=aim(player,near);
 player.swing=angle;player.face=Math.cos(angle)>=0?1:-1;player.attack=.19;player.cd=hero==='mage'?.33:.28;
 if(hero==='mage')shoot(player,angle,true,410,'#72fce7');else for(const e of enemies)if(dist(player,e)<65+e.size*.25&&Math.cos(aim(player,e)-angle)>.12)damage(e);
}
function enemyAI(e,dt){
 const d=dist(e,player), a=aim(e,player);e.time-=dt;e.flash-=dt;
 if(e.phase==='rest'){if(e.time<=0)e.phase='hunt';return;}
 if(e.phase==='rush'){slide(e,e.angle,480,dt);if(dist(e,player)<e.size*.32+13)hurt();if(e.time<=0||e.x<=43||e.x>=917||e.y<=150||e.y>=493){e.phase='rest';e.time=1.05;burst(e,'#ffc177');}return;}
 if(e.phase==='warn'){if(e.time>0)return;
   if(e.move==='rush'){e.phase='rush';e.time=1.25;return;}
   if(e.move==='spit')shoot(e,e.angle,false,178,'#abff72');
   if(e.move==='ring')for(let i=0;i<10;i++)shoot(e,e.angle+i*Math.PI/5,false,136,'#ff9762');
   if(e.move==='slam'||e.move==='bite'){if(d<(e.move==='slam'?108:49))hurt();burst(e,'#ffc277');}
   e.phase='rest';e.time=e.kind==='boss'?.85:.58;return;}
 const trigger={bite:39,runner:41,ram:285,spit:310,boss:350}[e.kind];
 if(d<trigger&&e.time<=0){
   e.move={bite:'bite',runner:'bite',ram:'rush',spit:'spit'}[e.kind];
   if(e.kind==='boss'){const list=e.hp<=e.max/2?['rush','slam','ring']:['rush','slam'];e.move=list[e.seq%list.length];if(e.move==='slam'&&d>104){slide(e,a,102,dt);return;}e.seq++;}
   e.angle=a;e.phase='warn';e.time=e.kind==='runner'?.24:e.kind==='boss'?.85:.52;return;}
 slide(e,a+(e.kind==='runner'?.65*Math.sin(elapsed*8+e.id):0)+(e.kind==='spit'&&d<155?Math.PI:0),e.speed,dt);
}
function update(dt,input){
 elapsed+=dt;for(const k of ['attack','cd','skill','guard','dash','inv'])player[k]=Math.max(0,player[k]-dt);
 const pressed=(a,b)=>Number(keys.has(a)||keys.has(b));
 const x=input.x+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),y=input.y+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp');
 player.walk=Math.hypot(x,y)>.1;
 if(player.walk&&player.dash<=0){const a=Math.atan2(y,x);player.dx=Math.cos(a);player.dy=Math.sin(a);if(Math.abs(x)>.1)player.face=Math.sign(x);}
 if(player.walk||player.dash>0)slide(player,Math.atan2(player.dy,player.dx),player.dash>0?570:204,dt);
 if((input.fire||keys.has('KeyZ')||keys.has('Space'))&&player.cd<=0)attack();
 for(const e of enemies){if(e.hp>0)enemyAI(e,dt);if(screen!=='arena')return;}
 for(const s of shots){s.t-=dt;s.x+=Math.cos(s.angle)*s.speed*dt;s.y+=Math.sin(s.angle)*s.speed*dt;
 if(s.friendly){const hit=enemies.find(e=>e.hp>0&&dist(e,s)<e.size*.33+6);if(hit){damage(hit);s.t=0;}}
 else if(dist(s,player)<20){hurt();s.t=0;if(screen!=='arena')return;}}
 shots=shots.filter(s=>s.t>0&&s.x>28&&s.x<933&&s.y>130&&s.y<507);enemies=enemies.filter(e=>e.hp>0);
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;}sparks=sparks.filter(p=>p.t>0);
 if(!enemies.length&&!cleared){cleared=true;shots=[];}
 if(cleared&&player.x>875&&Math.abs(player.y-316)<61)advance();
}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(x,y,xx,yy,color,w=2){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();}
function circle(x,y,r,color,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=color;ctx.fill();}else{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();}}
function label(str,x,y,size,color='#e7f2ef',align='left'){ctx.font='bold '+size+'px system-ui';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);}
function drawImg(name,x,y,w,h){const im=art[name];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x,y,w,h);}
function sprite(name,x,y,h,face=1,bob=0,tilt=0){const im=art[name];if(!im?.naturalWidth)return;const w=h*im.naturalWidth/im.naturalHeight;
 ctx.save();ctx.translate(Math.round(x),Math.round(y+bob));ctx.rotate(tilt);ctx.scale(face,1);ctx.drawImage(im,-w/2,-h*.7,w,h);ctx.restore();}
function roomArt(){
 const accent=floor===2?tone:floor===1?'#70c6df':'#8be2bd';
 rect(0,0,960,540,'#0b1720');rect(22,63,916,451,'#344956');rect(27,68,906,439,['#25383c','#293642','#251f35'][floor]);
 for(let x=28;x<935;x+=42)line(x,128,x,505,'#14212b',1);
 for(let y=128;y<509;y+=42)line(27,y,933,y,'#14212b',1);
 for(let i=0;i<9;i++){const x=32+i*100;drawImg(['racks','desks','core'][floor],x,70,94,58);rect(x+10,129,71,2,accent);}
 for(let i=0;i<7;i++){const x=90+i*118;rect(x,481,40,13,'#17222a');for(let j=0;j<6;j++)rect(x+3+j*6,484,2,7,'#40505a');}
 if(floor===2){for(let i=0;i<9;i++){const x=46+i*102;line(x,465,x+36,429,tone+'66');line(x+36,429,x+36,412,tone+'66');circle(x+36,410,3,tone);}
 if(room===1)drawImg(captive+'-lock',849,196,81,69);}
 rect(917,263,18,104,'#0b1720');rect(921,269,6,92,cleared?'#8affcf':'#f27770');
 if(cleared){label('→',890,325,32,'#acffe2','center');label(floor===2&&room===1?'К капсуле →':'Выход →',899,252,16,'#a2ffe1','right');}
}
function enemyCue(e){if(e.phase!=='warn')return;const c='#ff9473';
 if(e.move==='rush'||e.move==='spit'){const len=e.move==='rush'?600:320;line(e.x,e.y,e.x+Math.cos(e.angle)*len,e.y+Math.sin(e.angle)*len,'#ff815750',e.move==='rush'?24:4);}
 else circle(e.x,e.y,e.move==='slam'?108:e.move==='ring'?75:44,c);}
function render(){
 ctx.imageSmoothingEnabled=false;roomArt();for(const e of enemies)enemyCue(e);
 const actors=[...enemies,player].sort((a,b)=>a.y-b.y);
 for(const o of actors){const isHero=o===player;const name=isHero?hero:o.kind,h=isHero?63:o.size;
 ctx.save();ctx.fillStyle='#06121970';ctx.beginPath();ctx.ellipse(o.x,o.y+h*.23,h*.35,h*.105,0,0,7);ctx.fill();
 if((isHero&&player.inv>0&&Math.floor(elapsed*16)%2)||(!isHero&&o.flash>0))ctx.globalAlpha=.6;
 const moving=isHero?player.walk:o.phase==='hunt'||o.phase==='rush';
 const wave=moving?Math.sin(elapsed*(isHero?14:11)+(o.id||0)):Math.sin(elapsed*3)*.3;
 sprite(name,o.x,o.y,h,isHero?(hero==='sword'?-player.face:player.face):(o.kind==='boss'?1:player.x>o.x?1:-1),-Math.abs(wave)*2,wave*.035);ctx.restore();
 if(!isHero&&o.kind!=='boss'&&o.hp<o.max){rect(o.x-13,o.y-h*.76,26,3,'#16252c');rect(o.x-13,o.y-h*.76,26*o.hp/o.max,3,'#f28a78');}}
 if(player.guard>0){circle(player.x,player.y,37,'#72eadf');circle(player.x,player.y,34,'#72eadf26',true);}
 if(player.attack>0&&hero==='sword'){ctx.beginPath();ctx.arc(player.x,player.y,57,player.swing-.95,player.swing+.95);ctx.strokeStyle='#a5fff0';ctx.lineWidth=5;ctx.stroke();}
 for(const s of shots){circle(s.x,s.y,8,s.color+'55',true);circle(s.x,s.y,4,s.color,true);}
 for(const p of sparks)rect(p.x,p.y,4,4,p.color);
 label('0'+(floor+1)+'   /   '+floorNames[floor],27,39,24);label('Комната '+(room+1)+' / 2',345,37,17,'#a2b9c3');
 for(let i=0;i<8;i++)rect(693+i*29,23,24,13,i<player.hp?'#f78378':'#314453');
 label(hero==='mage'?'Барьер':'Рывок',693,54,13);rect(765,44,154,6,'#344957');rect(765,44,154*(1-player.skill/1.35),6,'#82e1cb');
 const boss=enemies.find(e=>e.kind==='boss');if(boss){rect(288,515,384,13,'#314450');rect(290,517,380*boss.hp/boss.max,9,'#ff775f');label('БОСС-СЕРВЕР',480,509,13,'#fff','center');}
 if(paused){rect(0,0,960,540,'#08131be8');label('Пауза',480,263,48,'#ecfff7','center');label('Esc / Start — продолжить',480,302,18,'#b3c9cf','center');}
}
menuUI();let last=performance.now();
function frame(now){const dt=Math.min(.034,(now-last)/1000);last=now;const input=pad();if(screen==='arena'){if(!paused)update(dt,input);if(screen==='arena')render();}requestAnimationFrame(frame);}
requestAnimationFrame(frame);
