'use strict';

const floorWaves = [
  [
    ['bite','bite','bite'],
    ['bite','runner','runner','leaper'],
    ['bite','bite','runner','runner','spit','leaper','hook']
  ],[
    ['bite','bite','runner','runner'],
    ['runner','runner','spit','spit','shield'],
    ['runner','runner','spit','spit','ram','shield','quill']
  ],[
    ['bite','bite','runner','ram'],
    ['ram','ram','runner','runner','mortar'],
    ['ram','ram','runner','runner','spit','spit','mortar','slime']
  ],[
    ['spit','spit','spit','bite','bite'],
    ['spit','spit','spit','runner','runner','runner','coil'],
    ['spit','spit','spit','runner','runner','ram','ram','coil','weaver']
  ],[
    ['ram','ram','spit','spit','runner'],
    ['ram','ram','spit','spit','spit','runner','drill'],
    ['ram','ram','spit','spit','spit','runner','drill','split','runner','runner']
  ],[
    ['ram','ram','spit','spit','runner','runner'],
    ['ram','ram','ram','spit','spit','runner','runner','sync'],
    ['ram','ram','spit','spit','runner','runner','sync','core','ram','spit','runner']
  ]
];

const waves = (() => {
  function rounds(){return roomMap.waves??floorWaves[floor];}
  function arrivalTime(){return .85*difficulty.warning+.34;}
  function roster(){
    const kinds=[...rounds()[index-1]];
    if(difficulty===difficultyModes.hard)return kinds;
    if(difficulty===difficultyModes.easy&&roomMap.easyWaves)return [...roomMap.easyWaves[index-1]];
    if(difficulty===difficultyModes.medium&&roomMap.mediumWaves)return [...roomMap.mediumWaves[index-1]];
    const trimmedWaves=difficulty===difficultyModes.medium?index-2:index-1;
    for(let i=0;i<trimmedWaves;i++){
      const extra=kinds.findIndex((kind,j)=>!infectedKinds[kind]&&kinds.lastIndexOf(kind)>j);
      if(extra>=0)kinds.splice(extra,1);
    }
    return kinds;
  }
  let initialGroupSize, index, pause, pending, reinforcements, reinforcementDelay;
  function reset(){
    index=1;
    pause=.4;
    pending=[];
    reinforcements=[];
    reinforcementDelay=0;
  }
  function spawnClearance(p,occupied){
    return Math.min(dist(p,player),...occupied.map(e=>dist(p,e)));
  }
  function queue(kinds){
    const points=roomMap.enemies.map(([,x,y])=>({x,y}));
    // Extra positions are needed on the busiest waves, and when props or the hero block a point.
    for(const y of [180,251,324,398,474]){
      if(y<bounds.top+12)continue;
      for(let x=162;x<=860;x+=73)points.push({x,y});
    }
    const occupied=[...enemies,...pending];
    for(const [i,kind] of kinds.entries()){
      const available=points.filter(p=>dist(p,player)>105&&!obstacleAt(p.x,p.y,25)&&
        !traps.some(t=>dist(t,p)<40)&&occupied.every(e=>dist(e,p)>59));
      const fallback=points.filter(p=>!obstacleAt(p.x,p.y,12)&&!traps.some(t=>dist(t,p)<35));
      const point=available.length?available[Math.floor(Math.random()*available.length)]:
        fallback.reduce((best,p)=>spawnClearance(p,occupied)>spawnClearance(best,occupied)?p:best, fallback[0]??points[0]);
      const enemy=spawn(kind,point.x,point.y);
      enemy.speed*=1+(index-1)*.055;
      enemy.time=.6+(enemy.id%5)*.11;
      const arrival=floorBurst.create(enemy,arrivalTime(),i%5*.055);
      pending.push(arrival);
      occupied.push(arrival);
    }
    gameAudio.cue('world/floor-transition.ogg',.23);
  }
  function startWave(kinds){
    const easy=difficulty===difficultyModes.easy;
    const hard=difficulty===difficultyModes.hard;
    const later=(kind,count,delay)=>{
      for(let i=0;i<count;i++){
        const pos=kinds.lastIndexOf(kind);
        if(pos>=0)reinforcements.push(...kinds.splice(pos,1));
      }
      reinforcementDelay=delay;
    };
    if(floor===-1&&!easy&&!hard)later('spit',2,1.5);
    if(floor===0&&index===3&&hard)later('hook',2,1.5);
    if(floor===1&&index===2&&!hard)later('shield',2,1.2);
    if(floor===3&&index===1)later('spit',3,easy?1.5:.4);
    if(floor===4&&index===3&&hard)later('runner',3,2.8);
    if(floor===5&&index===3){
      for(const kind of ['sync','core','ram','runner','runner','spit'])later(kind,1,5);
    }
    initialGroupSize=kinds.length;
    queue(kinds);
  }
  function update(dt){
    if(cleared)return;
    if(pause>0){
      pause-=dt;
      if(pause>0)return;
      const rosterKinds=roster();
      const kinds=rosterKinds.concat(rosterKinds);
      startWave(kinds);
    }
    if(reinforcements.length){
      reinforcementDelay-=dt;
      const sixDefeated=floor===5&&enemies.length+pending.length<=initialGroupSize-6;
      if(reinforcementDelay<=0||sixDefeated){
        queue(reinforcements);
        reinforcements=[];
      }
    }
    pending=pending.filter(arrival=>{
      if(!floorBurst.update(arrival,dt))return true;
      enemies.push(arrival.enemy);
      return false;
    });
    if(enemies.length||pending.length||reinforcements.length)return;
    shots=[];
    infectedCombat.reset();
    if(index===rounds().length){
      cleared=true;
      gameAudio.cue('world/room-cleared.ogg',.42);
    }else{
      index++;
      pause=difficulty.waveBreak;
      player.hp=Math.min(8,player.hp+difficulty.waveHeal);
      gameAudio.cue('world/room-cleared.ogg',.30);
    }
  }
  function drawGround(){
    for(const arrival of pending)floorBurst.drawGround(arrival);
  }
  function arriving(){return pending;}
  return {reset,update,drawGround,arriving};
})();
