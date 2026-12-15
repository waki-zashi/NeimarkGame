'use strict';

// Each number is one row of a five-pixel glyph, read from left to right.
const pixelGlyphs={
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  А:'A', Б:[31,16,16,30,17,17,30], В:'B', Г:[31,16,16,16,16,16,16],
  Д:[6,10,10,10,10,31,17], Е:'E', Ё:[10,0,31,16,30,16,31],
  Ж:[21,21,14,4,14,21,21], З:[30,1,1,14,1,1,30], И:[17,17,19,21,25,17,17],
  Й:[10,4,17,19,21,25,17], К:'K', Л:[7,9,9,9,9,9,17], М:'M', Н:'H', О:'O', П:[31,17,17,17,17,17,17],
  Р:'P', С:'C', Т:'T', У:[17,17,17,15,1,1,30], Ф:[4,14,21,21,21,14,4], Х:'X',
  Ц:[17,17,17,17,17,31,1], Ч:[17,17,17,15,1,1,1], Ш:[21,21,21,21,21,21,31],
  Щ:[21,21,21,21,21,31,1], Ъ:[24,8,8,14,9,9,14], Ы:[17,17,17,29,21,21,29],
  Ь:[16,16,16,30,17,17,30], Э:[30,1,1,15,1,1,30], Ю:[18,21,21,29,21,21,18], Я:[15,17,17,15,5,9,17],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14],
  ' ':[0,0,0,0,0,0,0], '.':[0,0,0,0,0,12,12], ',':[0,0,0,0,0,12,8],
  ':':[0,12,12,0,12,12,0], ';':[0,12,12,0,12,8,0], '!':[4,4,4,4,4,0,4], '?':[14,17,1,2,4,0,4],
  '-':[0,0,0,14,0,0,0], '–':[0,0,0,31,0,0,0], '—':'–', '·':[0,0,0,4,0,0,0], '…':[0,0,0,0,0,0,21],
  '/':[1,1,2,4,8,16,16], '+':[0,4,4,31,4,4,0], '%':[17,2,4,8,16,17,0],
  '(':[2,4,8,8,8,4,2], ')':[8,4,2,2,2,4,8], '«':[0,5,10,20,10,5,0], '»':[0,20,10,5,10,20,0],
  '←':[0,4,8,31,8,4,0], '→':[0,4,2,31,2,4,0], '↑':[0,4,14,21,4,4,0], '↓':[0,4,4,21,14,4,0],
  '▧':[31,17,19,21,25,17,31], '▸':[16,24,28,30,28,24,16], '⛶':[27,17,0,0,0,17,27],
  '×':[0,17,10,4,10,17,0], '○':'O', '=':[0,0,31,0,31,0,0], "'":[4,4,0,0,0,0,0]
};

function pixelGlyph(character){
  const rows=pixelGlyphs[character.toUpperCase()]??pixelGlyphs['?'];
  return typeof rows==='string'?pixelGlyph(rows):rows;
}

function pixelText(ctx,value,x,y,size,color,align='left',maxWidth=Infinity){
  const characters=Array.from(String(value));
  const units=characters.reduce((sum,c)=>sum+(c===' '?4:6),0);
  const scale=Math.max(1,Math.min(Math.round(size/8),Math.floor(maxWidth/Math.max(1,units))));
  const width=(units-1)*scale;
  let left=Math.round(x-(align==='center'?width/2:align==='right'?width:0));
  const top=Math.round(y)-7*scale;
  ctx.fillStyle=color;
  for(const character of characters){
    for(const [row,mask] of pixelGlyph(character).entries()){
      for(let column=0;column<5;column++){
        if(mask&(16>>column))ctx.fillRect(left+column*scale,top+row*scale,scale,scale);
      }
    }
    left+=(character===' '?4:6)*scale;
  }
}

const combatHud=(()=>{
  const heart=[
    '011000110','122101221','123212221','122222221',
    '012222210','001222100','000121000','000010000'
  ];
  let previousHp,changedAt=0,hpBefore=0;
  function abilityTime(){
    if(hero==='sword'||difficulty===difficultyModes.easy)return 1.35;
    return difficulty===difficultyModes.medium?1.5:1.6;
  }
  function reset(){previousHp=undefined;}
  function block(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function gauge(c,x,y,w,value,color){
    block(c,x,y,w,8,'#50617a');
    block(c,x+2,y+2,w-4,4,'#080e1b');
    const fill=Math.round((w-4)*Math.max(0,Math.min(1,value)));
    if(fill>0){block(c,x+2,y+2,fill,4,color);block(c,x+2,y+2,fill,1,'#ffefd780');}
  }
  function drawHeart(c,x,y,value,flash,healing){
    const palette=healing?['','#091322',flash?'#fff5ce':'#77e4b7','#e8ffe9']:
      ['','#73445c',flash?'#fff5ce':'#f77080','#ffb8a6'];
    for(let row=0;row<heart.length;row++){
      for(let column=0;column<9;column++){
        const shade=Number(heart[row][column]);
        if(!shade)continue;
        const color=shade===1?(value>0?'#57233e':'#64738d'):
          value>0&&(value>=1||column<5)?palette[shade]:'#1d263b';
        block(c,x+column*2,y+row*2,2,2,color);
      }
    }
  }
  function draw(c,width,{player,hero,floor,location,rooftop,prologue,boss,rescue,clock,reduced,difficultyLabel}){
    if(previousHp===undefined){previousHp=player.hp;hpBefore=player.hp;}
    if(player.hp!==previousHp){hpBefore=previousHp;previousHp=player.hp;changedAt=clock;}
    block(c,0,0,width,58,'#10182b');
    block(c,0,0,width,3,'#334561');
    block(c,0,54,width,2,'#30435f');
    block(c,0,56,width,2,'#0a111f');
    block(c,width-255,9,2,38,'#30435f');
    block(c,width-254,10,1,37,'#18273f');
    pixelText(c,rooftop?'Крыша':prologue?'Пролог':'Уровень '+(floor+1),22,25,16,'#ffe6b7');
    pixelText(c,rooftop?'Неймарк':location,22,44,12,'#a8c6dc','left',326);
    if(boss){
      pixelText(c,'Босс-Сервер',488,17,12,'#ffe6b7','center',250);
      gauge(c,360,22,256,boss.hp/boss.max,'#f46b83');
      pixelText(c,(boss.hp+' / '+boss.max).replace('.',','),629,30,8,'#ecbac7');
    }
    if(rescue)pixelText(c,rescue,488,33,12,'#adebd5','center',320);
    pixelText(c,difficultyLabel,width-265,19,8,'#a8c6dc','right');
    if(hero==='mage'&&player.charging){
      const full=player.charge>=1,color=full?'#ffe5a0':'#72def4';
      pixelText(c,full?'Заряжено':'Заряд',298,20,8,color,'center');
      gauge(c,267,26,62,player.charge,color);
    }
    const heartsX=width-232, age=clock-changedAt;
    for(let i=0;i<8;i++){
      const affected=!reduced&&age<.48&&Math.max(player.hp,hpBefore)>i&&Math.min(player.hp,hpBefore)<i+1;
      const jiggle=affected?Math.round(Math.sin(age*46)*Math.max(0,2-age*5)):0;
      const flash=affected&&age<.2;
      const displayedHp=flash?Math.max(hpBefore,player.hp):player.hp;
      drawHeart(c,heartsX+i*23+jiggle,8,Math.min(1,Math.max(0,displayedHp-i)),flash,affected&&player.hp>hpBefore);
    }
    const active=hero==='mage'?player.guard:player.dash;
    const ready=player.skill<=0;
    const value=active>0?active/(hero==='mage'?barrierDuration():.16):1-player.skill/abilityTime();
    const name=hero==='mage'?'Барьер':'Рывок';
    const state=active>0?'Активен':ready?'Готов':Math.ceil(player.skill*10)/10+'с';
    pixelText(c,name,heartsX,44,8,'#c8d8eb');
    gauge(c,heartsX+47,36,81,value,active>0?'#73dbea':ready?'#89ebbd':'#d99e6d');
    pixelText(c,state,heartsX+137,44,8,active>0?'#9aefff':'#ffe6b7');
  }
  return {draw,reset,get abilityTime(){return abilityTime();}};
})();
