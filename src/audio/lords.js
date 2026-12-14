import { BOSS_MOVES } from '../boss-moves.js';

// Repeated contours teach the same defensive response across encounters.
// A fall resolves inward for a safe centre, a rise signals retreat. Lateral
// movement and projectile dodges use different materials and stereo motion.
const tells = {
  inward:  ['kecapi',1.75,1.33,.88],
  outward: ['drum',.8,1.15,1.8],
  step:    ['bamboo',1.5,.85,1.5],
  weave:   ['key',1.1,1.67,1.33],
};
const actions = {
  ring:'inward', eclipse:'inward',
  disc:'outward', stones:'outward', blink:'outward', seals:'outward', pools:'outward', leap:'outward',
  rush:'step', wave:'step', sector:'step', cross:'step',
  spokes:'weave', garden:'weave', fan:'weave', wings:'weave', wheel:'weave', tide:'weave',
};
export const warnings = new Map();
for (const move of Object.values(BOSS_MOVES).flat()) {
  warnings.set(move.kind,{...move,action:actions[move.shape],cue:tells[actions[move.shape]]});
}

// Eight bars per encounter. Each line is a sequence of eighth notes.
// Upper-case accents are the open skin, lower-case the rim. A second
// percussionist enters on the offbeats when the guardian changes phase.
export const lords = {
  buto_ijo: {
    tempo:88, lead:'bamboo', reply:'rebab', bend:.72, signal:'bedug',
    roots:[-2,-2,0,-2, -3,-1,0,-2],
    melody:['0..0.3..','0..0..1.','3.5..3..','1..0....','0..0.3..','4..3..1.','3.5.6.3.','0...0...'],
    drums:['B..bB.b.','B..BB..b'], answer:[2,3,5,2, 1,4,3,0]
  },
  sundel_bolong: {
    tempo:98, lead:'rebab', reply:'key', bend:1.28, signal:'suling',
    roots:[0,-1,-3,-2, 0,-1,1,-2],
    melody:['5.....3.','4..3....','1...0...','..3..1..','5....7..','6..4....','3..5..1.','0.......'],
    drums:['B...b..b','..b.B.b.'], answer:[8,7,5,6, 8,9,7,5]
  },
  rangda: {
    tempo:121, lead:'key', reply:'kettle', bend:1.53, signal:'key',
    roots:[-2,0,-1,-2, 1,0,-1,-2],
    melody:['0.3.5..3','7..56.3.','4.3..2.1','0..30.5.','5.3..5.7','8..76.5.','3.1.2..1','0...0...'],
    drums:['B.b..Bb.','B..b.B.b'], answer:[5,7,6,5, 8,7,4,3]
  },
  bujang_ganong: {
    tempo:129, lead:'kecapi', reply:'bamboo', bend:1.12, signal:'bamboo',
    roots:[0,2,-1,0, 0,3,2,0],
    melody:['3.5.3..2','0..3..5.','7.5..3.2','3..20...','3.5.3..5','7..6..8.','7.3..2.1','0..3.0..'],
    drums:['B.bB..bb','B.bB.bB.'], answer:[5,3,7,5, 7,8,5,3]
  },
  nyai_roro_kidul: {
    tempo:96, lead:'kettle', reply:'suling', bend:.89, signal:'kecapi',
    roots:[-1,1,2,0, -1,1,3,0],
    melody:['1..3..5.','6..5..3.','2..5..7.','5..3..0.','1..3..5.','6..8..6.','7..5..3.','2..1..0.'],
    drums:['B..b..b.','B..b.B..'], answer:[6,8,9,7, 6,8,10,5]
  },
  batara_kala: {
    tempo:111, lead:'kettle', reply:'rebab', bend:.56, signal:'gong',
    roots:[-3,-3,-2,-3, -1,-3,0,-3],
    melody:['0.0.1..0','..0.3.1.','0.0.1..3','1...0...','0.0.1..4','..1.0.3.','5.4.3.1.','0..0..0.'],
    drums:['B.B.b..B','B.B..bB.'], answer:[0,1,2,0, 4,1,3,0]
  }
};

// Ambush music shares the conductor, outside the six practice guardians.
export const encounters={...lords,
  kumbookarno:{
    tempo:116,lead:'rebab',reply:'kettle',bend:.53,signal:'gong',
    roots:[-4,-4,-1,-3,-4,-2,-1,-4],
    melody:['0..0..3.','1.0.....','3..3..5.','1..0.1..','0..0..3.','1.0.3...','5.3..1..','0.......'],
    drums:['B..B.bB.','B.bB..bb'],answer:[0,1,3,0,3,5,1,0]
  }
};

export function battleScore(id,phase,step,strike,note) {
  const part=encounters[id], bar=Math.floor(step/8)%8, beat=step%8;
  const root=part.roots[bar], phrase=part.melody[bar], degree=phrase[beat];
  const span=30/(part.tempo+6*(phase-1));
  const alternating=Math.floor(step/64)%2;
  if (beat===0) {
    if (bar%4===0) note('gong',root-5,.45);
    if (bar%2===0) note('choir',root,.26,alternating?.19:-.19);
    if (bar%2===1 || alternating) {
      note(part.reply,part.answer[bar]+2,.158,.31,.038);
    }
  }
  if (degree!=='.') {
    const register=part.lead==='key' ? 7 : part.lead==='rebab' ? 2 : 4;
    note(part.lead,Number(degree)+register,.223,-.28,beat%2?.016:0);
  }
  const drum=part.drums[bar%2][beat];
  if (drum==='B') strike('bedug',.94+root*.038,.46,-.07,0);
  if (drum==='b') strike('drum',beat%2 ? 1.62 : 1.16,.32,.15,.009);
  if (phase>=2 && (beat===1 || beat===4 || beat===7)) {
    note('kecapi',part.answer[bar]+(beat===4?2:5),.16,beat===1?-.44:.44,span*.49);
    if (beat===7) strike('drum',1.84,.21,.23,span*.51);
  }
  if (phase>=3 && beat%2===0) {
    note('bamboo',root+(beat===2 ? 6 : 3),.25,.18,.012);
    if (beat===0) note('rebab',root+3,.138,-.46,.031);
  }
  return span;
}
