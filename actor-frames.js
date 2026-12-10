'use strict';

// Visual reference lengths in source pixels. Use the head for the heroes,
// the shell for insects and the server casing for the boss. Arms, weapons,
// antennae and particle effects can extend beyond these measurements.
// In a disintegration sequence, null keeps the last intact body's scale.
const actorFrameMetrics = {
  sword: {
    reference: 49,
    head: {
      idle:    [50, 46, 47, 49],
      walk:    [49, 50, 48, 47, 50, 50, 49, 49],
      dash:    [39, 39, 39, 39, 39, 38],
      attack0: [42, 42, 44, 42, 42, 43],
      attack1: [46, 45, 44, 40, 43, 45],
      attack2: [43, 43, 43, 40, 42, 43],
    },
  },
  mage: {
    reference: 51,
    head: {
      idle: [52, 48, 51, 52],
      walk: [55, 53, 56, 55, 54, 53, 54, 55],
      cast: [36, 36, 36, 36, 36, 36, 36],
    },
  },
  bite: {
    reference: 24,
    shell: {
      walk:   [24, 24, 23, 23, 24, 23, 23],
      attack: [24, 24, 24, 25, 23, 23],
      hit:    [29, 29, 28],
      death:  [25, 24, 24, null, null, null],
    },
  },
  runner: {
    reference: 30,
    shell: {
      walk:   [30, 30, 29, 28, 29, 30, 28],
      attack: [31, 31, 30, 28, 30],
      hit:    [34, 34, 34],
      death:  [31, 30, 29, null, null, null],
    },
  },
  ram: {
    reference: 24,
    shell: {
      walk:   [25, 24, 24, 24, 22, 23, 23],
      attack: [25, 25, 25, 25, 27, 35],
      hit:    [27, 26, 28, 26],
      death:  [25, 25, 25, null, null, null, null],
    },
  },
  spit: {
    reference: 34,
    shell: {
      walk:   [36, 31, 34, 33, 32, 33, 34],
      attack: [36, 37, 36, 35],
      hit:    [39, 37, 38],
      death:  [39, 37, 34, null, null, null],
    },
  },
  boss: {
    reference: 58,
    shell: {
      idle:  [54, 54, 54, 54, 54, 54],
      walk:  [58, 57, 57, 55, 57, 56, 54, 56],
      rush:  [52, 52, 50, 49, 47, 47, 47, 45, 47],
      slam:  [51, 51, 54, 54, 55, 55, 56, 56, 56, 56, 55, 55],
      ring:  [54, 54, 54, 54, 54, 54, 54, 54, 54, 54, 54, 54],
      hit:   [59, 59, 59, 59],
      death: [57, 57, 57, 57, 57, 57, null, null, null, null, null, null],
    },
  },
};
function actorFrameScale(kind,clip,index){
  const metrics=actorFrameMetrics[kind];
  const frames=(metrics.head||metrics.shell)[clip];
  while(index>0&&frames[index]==null)index--;
  return metrics.reference/frames[index];
}

