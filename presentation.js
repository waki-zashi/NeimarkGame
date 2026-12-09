'use strict';

const heroCards=[...document.querySelectorAll('[data-class]')];
const scenePaints=new Map();
let storyBeat=0, previewAt=-Infinity, previewKind='sword';

function showCopy(section){
  const copy=section.querySelector('.scene-copy');
  copy.classList.remove('enter');
  requestAnimationFrame(()=>copy.classList.add('enter'));
}
function setStoryBeat(beat,who,chosenClass){
  storyBeat=beat;
  const section=document.querySelector('#story');
  section.dataset.beat=beat;
  document.querySelector('#story-number').textContent='ГЛАВА '+(beat+1)+' / 2';
  document.querySelector('#story-title').textContent=beat?'Капсула 404':'Ночь захвата';
  const victim=who==='pavel'?'короля Павла':'принцессу Розу';
  const weapon=chosenClass==='mage'?'формулы, способные остановить ядро':'клинок, выкованный из нулей и единиц';
  document.querySelector('#legend').textContent=beat
    ? 'Сервер заточил '+victim+' в капсуле 404. Пока ядро бьётся, замок не открыть. У тебя есть '+weapon+'. Спускайся.'
    : 'В полночь во всём кампусе погас свет. На третьем этаже вспыхнул алый индикатор. Сервер проснулся, и из каждого разъёма хлынули баги.';
  document.querySelector('#deploy').textContent=beat?'Войти в серверную →':'Дальше →';
  section.dataset.who=who;
  showCopy(section);
}
function playPreview(kind){
  previewKind=kind;
  previewAt=performance.now()/1000;
}
function paintSceneEffects(now,screen,reduce){
  const scene=document.querySelector('#'+screen);
  const c=scene.querySelector('canvas'),p=c.getContext('2d');
  p.clearRect(0,0,c.width,c.height);
  if(reduce)return;
  const time=now/1000;
  const rose=screen==='result'&&scene.dataset.ending==='roza';
  const success=screen==='result'&&scene.dataset.ending!=='loss';
  for(let i=0;i<24;i++){
    const r=(time*(10+i%6*5)+i*37)%233;
    const x=356+(i*61)%259+Math.sin(time*.7+i)*16;
    const y=rose?31+r:314-r;
    p.globalAlpha=.17+.36*Math.sin(r/233*Math.PI);
    p.fillStyle=rose?'#ff667e':success?'#ffd67d':'#fa885f';
    p.fillRect(Math.floor(x),Math.floor(y),rose?3:2,i%5?2:4);
  }
  p.globalAlpha=1;
}
function paintPresentation(now,screen,hero,captive,reduce){
  if(screen==='story'||screen==='result'){paintSceneEffects(now,screen,reduce);return;}
  if(screen!=='menu'||!worldArt['sword-idle'].naturalWidth||!worldArt['mage-idle'].naturalWidth)return;
  const time=reduce?0:now/1000;
  const key=[Math.floor(time*30),hero,previewAt].join('/');
  if(scenePaints.get(screen)===key)return;
  scenePaints.set(screen,key);
  for(const card of heroCards){
    const kind=card.dataset.class, selected=kind===hero, mage=kind==='mage';
    const p=card.querySelector('canvas').getContext('2d');
    p.clearRect(0,0,480,300);
    const color=mage?'#b894ff':'#54e6ff';
    glow(p,240,200,153,color,selected?.24:.11);
    contact(p,240,259,94,15);
    const phase=(time-previewAt)%3.8;
    const show=!reduce&&selected&&phase>=0&&phase<.62&&previewKind===kind;
    for(let i=0;i<20;i++){
      const t=(time*(.21+i%4*.04)+i*.381)%1;
      p.globalAlpha=Math.sin(t*Math.PI)*(selected?.8:.33);
      p.fillStyle=color;p.fillRect(66+(i*61)%346,262-208*t,2+i%3,2+i%3);
    }
    p.globalAlpha=1;
    const clip=show?(mage?'cast':'attack0'):'idle';
    const age=show?phase/.62*actorClips[kind][clip][0]:time;
    const face=mage&&show?-1:1;
    drawClip(kind,clip,age,240,245,206,face,p);
    if(show){
      p.font='bold 22px monospace';p.fillStyle=color;
      p.globalAlpha=Math.sin(phase/.62*Math.PI);
      for(let i=0;i<4;i++)p.fillText((mage?'Σπλ∫':'1010')[i],240+(mage?-1:1)*(112+phase*110+i*9),188-i*30);
      p.globalAlpha=1;
    }
  }
}
