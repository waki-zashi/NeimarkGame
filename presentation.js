'use strict';

const heroCards=[...document.querySelectorAll('[data-class]')];
let storyBeat=0;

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
    ? 'Сервер заточил '+victim+' в капсуле 404 на крыше. Пока ядро бьётся, замок не открыть. У тебя есть '+weapon+'. Поднимайся на крышу.'
    : 'Вечером во всём кампусе погас свет. На крыше вспыхнул алый индикатор. Сервер проснулся, и из каждого разъёма хлынули баги.';
  document.querySelector('#deploy-label').textContent=beat?'Войти в Неймарк →':'Дальше →';
  section.dataset.who=who;
  showCopy(section);
}
function paintSceneEffects(now,screen,reduce){
  const scene=document.querySelector('#'+screen);
  const c=scene.querySelector('canvas'),p=c.getContext('2d');
  p.clearRect(0,0,c.width,c.height);
  if(reduce)return;
  const time=now/1000;
  if(scene.dataset.ending?.startsWith('fall-')){
    for(let i=0;i<38;i++){
      const progress=(time*(.21+.047*(i%6))+i*.618)%1;
      const x=458+Math.cos(i*2.4)*(58+progress*150);
      const y=276-progress*290;
      p.globalAlpha=.72*Math.sin(progress*Math.PI);
      p.fillStyle=i%3?'#eb8dff':'#acdcff';
      p.fillRect(Math.round(x),Math.round(y),2,2+i%4);
    }
    p.globalAlpha=1;
    return;
  }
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
