'use strict';

// Furniture sizes are in arena coordinates. Collisions use the
// footprint near the floor, so sprites can overlap actors in depth order.
const commonFurniture = {
  'common-lockers':[114,102,100,24],
  'common-table':[196,94,158,29],
  'common-sofa':[157,86,125,34],
  'common-coffee':[69,32,55,18],
  'common-pink':[54,57,38,22],
  'common-tree':[94,122,55,24],
  'common-plant':[35,44,21,15],
  'common-bins':[82,49,65,21],
  'common-snowman':[32,61,23,17],
  'common-crate':[49,50,33,26,2],
  'common-gifts':[56,44,38,19],
  'core-room-terminal':[55,60,37,24],
};
const commonRoomArt = [
  'tile-a','tile-b','tile-c','wall','globe','bulb','window','roomdoor','roomdoor-503',
  'gate','kitchen','fridge','bookshelf','tv','star','hearth','poster','clock',
  'banner','lights','python','crate-hit','crate-broken',
].map(name=>'common-'+name);

const infectedRoomArt = [
  'tile-a','tile-b','tile-c','tile-crack','wall','wall-light','wall-crack',
  'window','window-side','door','gate','kitchen','fridge','bins','table','sofa',
  'coffee','pink','lockers','bookshelf','tv','clock','poster','hearth','star',
  'tree','snowman','gifts','plant','crate','crate-hit','crate-broken',
  'corrupt-box','glitch','glitch-fracture',
].map(name=>'infected-'+name);

const coreRoomArt = [
  'tile-a','tile-b','tile-c','tile-crack','wall','wall-light','wall-crack',
  'gate','door','window','window-side','kitchen','fridge','bins','sofa',
  'coffee','table','pink','lockers','bookshelf','tv','rack','chip','chip-light',
  'star','tree','snowman','plant','crate','crate-hit','crate-broken',
  'corrupt-box','terminal','glitch','glitch-fracture',
].map(name=>'core-room-'+name);

const roomLooks = [
  { prefix:'common-', size:48, light:'#ffc079', intensity:.30, trim:'#d0966d' },
  { prefix:'infected-', size:32, light:'#ff3eb6', intensity:.29, trim:'#914c85' },
  { prefix:'core-room-', size:32, light:'#f740cd', intensity:.26, trim:'#a868a1' },
];

function drawRoomSprite(c,name,x,y,width,height,outline){
  const image=worldArt[name];
  if(!image?.naturalWidth)return;
  drawOutlinedFrame(c,image,0,0,image.naturalWidth,x,y,width,outline,image.naturalHeight,height);
}

function drawCommonFloor(c){
  const {prefix,size:tileSize,light,intensity,trim}=roomLooks[roomMap.floor-1];
  c.fillStyle='#24232f';
  c.fillRect(0,58,960,482);
  for(let y=130;y<514;y+=tileSize){
    for(let x=14;x<946;x+=tileSize){
      // Low-contrast variations avoid a checkerboard of repeating tiles.
      const hash=(x*13+y*7+roomMap.room*19)%29;
      const tile=roomMap.floor===2&&hash===0?'crack':hash<4?'b':hash<9?'c':'a';
      worldImage(prefix+'tile-'+tile,x,y,tileSize,tileSize,c);
    }
  }

  c.fillStyle='#22203349';
  c.fillRect(14,132,932,378);
  const shadow=c.createLinearGradient(0,132,0,227);
  shadow.addColorStop(0,'#2d213a81');
  shadow.addColorStop(1,'#2d213a00');
  c.fillStyle=shadow;c.fillRect(14,132,932,95);
  for(const [x,y,radius] of roomMap.commonLights){
    c.save();c.translate(x,y);c.scale(1,.66);
    glow(c,0,0,radius,light,intensity);
    c.restore();
  }

  for(let x=14;x<946;x+=80)worldImage(prefix+'wall',x,58,80,87,c);
  let doorSlot=3;
  for(const [asset,x,y,width,height] of roomMap.commonDecor){
    if(asset==='kitchen'||asset==='fridge'){
      const base=roomMap.floor===3?161:171;
      const image=worldArt[prefix+asset];
      const h=Math.round(Math.min(base-60,width*image.naturalHeight/image.naturalWidth));
      const w=Math.round(h*image.naturalWidth/image.naturalHeight);
      const left=Math.round(x+(width-w)/2);
      c.save();
      c.globalAlpha=.55;
      contact(c,left+w/2,base+1,w*.59,7);
      c.restore();
      drawRoomSprite(c,prefix+asset,left,base-h,w,h,roomMap.floor===1?'#492f30':'#302036');
      continue;
    }
    worldImage(prefix+asset,x,y,width,height,c);
    if(asset==='door'||asset==='roomdoor'||asset==='roomdoor-503'){
      const plaque=asset.startsWith('roomdoor')?[.236,.284,.395,.126,'#ecd6c0']:
        prefix==='infected-'?[.211,.275,.421,.145,'#d7c6c5']:[.235,.296,.408,.144,'#c4a4b8'];
      const [left,top,w,h,color]=plaque;
      const px=Math.round(x+width*left),py=Math.round(y+height*top);
      const pw=Math.round(width*w),ph=Math.round(height*h);
      c.fillStyle=color;c.fillRect(px,py,pw,ph);
      const number=(roomMap.level??roomMap.floor)*100+doorSlot;
      const secretDoor=number===203;
      pixelText(c,secretDoor?205:number,px+pw/2,py+Math.round((ph+7)/2),8,'#251d29','center');
      if(secretDoor){
        const warning=['110 010 101 011 111 110','101 101 111 100 100 101','101 111 111 101 110 110','101 101 111 101 100 101','110 101 101 011 111 101'];
        const signX=Math.round(px+pw/2)-13,signY=py-9;
        c.fillStyle='#9f292e';c.fillRect(signX,signY,27,7);
        c.fillStyle='#ffffff';
        for(const [row,pixels] of warning.entries()){
          for(let col=0;col<pixels.length;col++)if(pixels[col]==='1')c.fillRect(signX+2+col,signY+1+row,1,1);
        }
      }
      doorSlot++;
    }
  }

  // Skirting and a dark cutaway edge frame the room.
  c.fillStyle='#312734';c.fillRect(0,58,14,470);c.fillRect(946,58,14,470);
  c.fillStyle='#544453';c.fillRect(10,58,4,451);c.fillRect(946,58,4,451);
  c.fillStyle=trim;c.fillRect(13,150,1,356);c.fillRect(946,150,1,356);
  c.fillStyle='#322b3b';c.fillRect(0,510,960,30);
  c.fillStyle='#766679';c.fillRect(0,510,960,5);
  c.fillStyle='#1c1c28';c.fillRect(0,522,960,4);
  for(let x=30;x<960;x+=48){
    c.fillStyle='#4b4055';c.fillRect(x,516,1,6);
  }
  const shade=c.createRadialGradient(480,288,175,480,288,510);
  shade.addColorStop(0,'#20192d00');shade.addColorStop(1,'#20192d71');
  c.fillStyle=shade;c.fillRect(0,58,960,482);
  if(roomMap.glitches){
    for(const [x,y,size,phase] of roomMap.glitches){
      glow(c,x,y,size*.84,'#ec2eb0',.18);
      const texture=prefix+(phase%3===0?'glitch':'glitch-fracture');
      const width=size*(phase%3===0?.85:.64);
      c.save();
      c.translate(x,y);
      c.scale(phase%2===0?-1:1,1);
      worldImage(texture,-width/2,-width*.30,width,width*.60,c);
      c.restore();
    }
  }
}

function drawInfectedGlints(){
  if(reduced.matches)return;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const [x,y,size,phase] of roomMap.glitches){
    const t=elapsed*1.6+phase;
    ctx.globalAlpha=.18+.2*(.5+.5*Math.sin(t));
    ctx.fillStyle='#ffc0f1';
    for(let i=0;i<4;i++){
      const dx=((i*19+phase*13)%31-15)*size/42;
      const dy=Math.sin(t*.8+i)*size*.15;
      ctx.fillRect(Math.round(x+dx),Math.round(y+dy),2+(i%2),2);
    }
  }
  ctx.restore();
}

function drawPinkSculpture(o){
  const sprite=worldArt['neimark-ribbon'];
  if(!sprite?.naturalWidth)return;
  const height=Math.round(o.width*sprite.naturalHeight/sprite.naturalWidth);
  ctx.save();
  if(roomMap.floor===2)ctx.filter='hue-rotate(-10deg) saturate(1.13)';
  if(roomMap.floor===3)ctx.filter='hue-rotate(-23deg) brightness(.9) saturate(1.1)';
  drawRoomSprite(ctx,'neimark-ribbon',o.x-o.width/2,o.y+10-height,Math.round(o.width),height,'#481c40');
  ctx.restore();
}

function furnitureFrame(o){
  let name=o.kind;
  let width=Math.round(o.width);
  let height=Math.round(o.height);
  if(name==='common-crate'){
    if(o.hp===0){name='common-crate-broken';height*=.82;}
    else if(o.hp<o.max)name='common-crate-hit';
  }
  if(roomMap.floor===2){
    name=name.replace('common-','infected-');
    if(name==='infected-crate'&&o.variant==='infected')name='infected-corrupt-box';
  }
  if(roomMap.floor===3){
    name=name.replace('common-','core-room-');
    if(name==='core-room-crate'&&o.variant==='infected')name='core-room-corrupt-box';
  }
  const image=worldArt[name];
  if(image?.naturalWidth&&o.kind!=='common-crate'&&o.kind!=='common-pink'){
    const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight);
    width=Math.round(image.naturalWidth*scale);
    height=Math.round(image.naturalHeight*scale);
  }
  return {name,width,height:Math.round(height)};
}

function drawCommonProp(o){
  if(o.kind==='common-pink'){drawPinkSculpture(o);return;}
  const {name,width,height}=furnitureFrame(o);
  const outline=roomMap.floor===1?'#392c38':'#291d37';
  drawRoomSprite(ctx,name,o.x-width/2,o.y+10-height,width,height,outline);
}

