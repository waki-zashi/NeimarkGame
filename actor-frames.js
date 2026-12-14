'use strict';

// The sword sheets use original frame dimensions. Match their head to the 49px reference.
const swordHeadSizes = {
  idle:    [50, 46, 47, 49],
  walk:    [49, 50, 48, 47, 50, 50, 49, 49],
  dash:    [39, 39, 39, 39, 39, 38],
  attack0: [42, 42, 44, 42, 42, 43],
  attack1: [46, 45, 44, 40, 43, 45],
  attack2: [43, 43, 43, 40, 42, 43],
};
function actorFrameScale(clip,index){
  return 49/swordHeadSizes[clip][index];
}
