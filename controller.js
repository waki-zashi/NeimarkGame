'use strict';

const padStatus=document.querySelector('#pad-status');
const padSetup=document.querySelector('#pad-setup');
const padDialog=document.querySelector('#pad-dialog');
const padStep=document.querySelector('#pad-step');
const padActions=[
  ['left','Отклоните стик влево или нажмите ← на крестовине'],
  ['right','Отклоните стик вправо или нажмите → на крестовине'],
  ['up','Отклоните стик вверх или нажмите ↑ на крестовине'],
  ['down','Отклоните стик вниз или нажмите ↓ на крестовине'],
  ['ok','Нажмите кнопку подтверждения и атаки'],
  ['skill','Нажмите кнопку способности'],
  ['pause','Нажмите кнопку паузы'],
];
const emptyPadInput={x:0,y:0,fire:false};
let currentPad=null, padProfile=null, calibration=null;
let padEdges={}, waitPadRelease=false, padApiBlocked=false, padWasConnected=false;

function profileKey(pad){
  return 'neimark:pad:v1:'+pad.id+':'+pad.buttons.length+':'+pad.axes.length;
}
function readPadProfile(pad){
  try{return JSON.parse(localStorage.getItem(profileKey(pad)));}catch{return null;}
}
function padLabels(pad){
  if(padProfile){
    const button=action=>'Кнопка '+(padProfile[action].index+1);
    return {move:'Геймпад',ok:button('ok'),skill:button('skill'),pause:button('pause')};
  }
  if(/054c|dualsense|dualshock|playstation|wireless controller \(standard gamepad vendor: 054c/i.test(pad.id)){
    return {move:'Стик / крестовина',ok:'×',skill:'○',pause:'Options'};
  }
  if(/057e|nintendo|joy-con/i.test(pad.id)){
    return {move:'Стик / крестовина',ok:'Нижняя кнопка (B)',skill:'Правая кнопка (A)',pause:'+'};
  }
  return {move:'Стик / крестовина',ok:'A (нижняя)',skill:'B (правая)',pause:'Start / Menu'};
}
function updatePadHints(){
  const ready=currentPad&&(padProfile||currentPad.mapping==='standard');
  const controls=ready?padLabels(currentPad):{
    move:'WASD / стрелки',ok:'Enter',skill:'X / Shift',pause:'Esc'
  };
  document.querySelectorAll('[data-pad-action="ok"]').forEach(el=>{el.textContent=controls.ok;});
  document.querySelector('#menu-hint').textContent=ready
    ? '← → выбор героя · ↑ ↓ выбор действия · '+controls.ok+' подтвердить'
    : '← → выбор героя · ↑ ↓ выбор действия · Enter подтвердить';
  const arenaControls={move:controls.move,attack:ready?controls.ok:'Z / пробел',
    skill:controls.skill,pause:controls.pause};
  for(const key of document.querySelectorAll('[data-control]'))key.textContent=arenaControls[key.dataset.control];
  document.querySelector('#resume-key').textContent=controls.pause;
  padSetup.hidden=!currentPad;
  padStatus.dataset.connected=String(Boolean(currentPad));
  padStatus.textContent=ready?'Геймпад подключён':currentPad?'Геймпад найден · настройте кнопки':
    padApiBlocked?'Геймпад недоступен в этом окне':
    padWasConnected?'Геймпад отключён · нажмите кнопку после подключения':
    'Геймпад? Нажмите любую кнопку';
}
updatePadHints();

function padIsDown(pad,index){
  const button=pad.buttons[index];
  return Boolean(button&&(button.pressed||button.value>.55));
}
function getConnectedPad(){
  try{
    if(!navigator.getGamepads){padApiBlocked=true;return null;}
    const pads=Array.from(navigator.getGamepads()).filter(pad=>pad?.connected);
    return pads.find(pad=>pad.index===currentPad?.index&&pad.id===currentPad.id)||
      pads.find(pad=>pad.mapping==='standard')||pads[0]||null;
  }catch{padApiBlocked=true;return null;}
}

padSetup.onclick=()=>{
  if(!currentPad)return;
  pauseArenaQuietly();
  calibration={bindings:{},axes:Array.from(currentPad.axes),wait:true};
  padStep.textContent='Отпустите все кнопки и стик';
  padDialog.showModal();
};
padDialog.addEventListener('close',()=>{
  calibration=null;
  waitPadRelease=true;
  padEdges={};
});
function readCalibration(pad){
  const {bindings,axes}=calibration;
  const step=Object.keys(bindings).length;
  const button=pad.buttons.findIndex((_,index)=>padIsDown(pad,index));
  const axis=pad.axes.findIndex((value,index)=>Math.abs(value-axes[index])>.60);
  if(calibration.wait){
    if(button<0&&axis<0){
      calibration.wait=false;
      padStep.textContent=padActions[step][1];
    }
    return;
  }
  if(button<0&&(axis<0||step>=4))return;
  const binding=button>=0?{index:button}:{
    index:axis,sign:Math.sign(pad.axes[axis]-axes[axis]),center:axes[axis]
  };
  if(Object.values(bindings).some(other=>other.index===binding.index&&other.sign===binding.sign)){
    padStep.textContent='Этот ввод уже назначен. Отпустите его и попробуйте снова.';
    calibration.wait=true;
    return;
  }
  bindings[padActions[step][0]]=binding;
  if(step+1<padActions.length){
    calibration.wait=true;
    padStep.textContent='Отпустите кнопку или стик';
    return;
  }
  padProfile=bindings;
  try{localStorage.setItem(profileKey(pad),JSON.stringify(bindings));}catch{}
  updatePadHints();
  padDialog.close();
}

function pollController(){
  const blocked=padApiBlocked;
  const pad=getConnectedPad();
  if(pad?.index!==currentPad?.index||pad?.id!==currentPad?.id){
    if(currentPad){
      waitPadRelease=true;
      pauseArenaQuietly();
    }
    if(padDialog.open)padDialog.close();
    currentPad=pad;
    padProfile=pad&&readPadProfile(pad);
    padEdges={};
    padWasConnected||=Boolean(pad);
    updatePadHints();
  }else if(blocked!==padApiBlocked)updatePadHints();
  else currentPad=pad;
  if(!pad||document.hidden||!document.hasFocus())return emptyPadInput;
  if(padDialog.open){
    if(calibration)readCalibration(pad);
    return emptyPadInput;
  }
  if(!padProfile&&pad.mapping!=='standard')return emptyPadInput;

  const standardAxis=i=>Math.abs(pad.axes[i]||0)>.24?pad.axes[i]:0;
  let x,y,state;
  if(padProfile){
    const down=action=>{
      const b=padProfile[action];
      return b.sign===undefined?padIsDown(pad,b.index):(pad.axes[b.index]-b.center)*b.sign>.45;
    };
    x=Number(down('right'))-Number(down('left'));
    y=Number(down('down'))-Number(down('up'));
    state={left:x<0,right:x>0,up:y<0,down:y>0,ok:down('ok'),skill:down('skill'),pause:down('pause')};
  }else{
    x=standardAxis(0)+Number(padIsDown(pad,15))-Number(padIsDown(pad,14));
    y=standardAxis(1)+Number(padIsDown(pad,13))-Number(padIsDown(pad,12));
    state={left:x<-.45,right:x>.45,up:y<-.45,down:y>.45,ok:padIsDown(pad,0),skill:padIsDown(pad,1),pause:padIsDown(pad,9)};
  }
  if(waitPadRelease){
    if(!Object.values(state).some(Boolean)&&!x&&!y)waitPadRelease=false;
    return emptyPadInput;
  }
  for(const [action,pressed] of Object.entries(state)){
    if(pressed&&!padEdges[action])command(action);
  }
  padEdges=state;
  return {x,y,fire:state.ok};
}

