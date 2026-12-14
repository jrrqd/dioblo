import { battleScore, encounters } from './lords.js';
// "Abu Kadhaton" — four 8-bar strains. Numbers are scale degrees and a dot
// lets the previous strike ring. The second half of each strain answers the first.
const score = {
  title: {
    tempo: 65, roots: [0,3,2,0, 0,3,4,0],
    bronze: ['0...2.3.', '5.....3.', '2...1...', '0.......',
             '0.2...3.', '5...7.5.', '4.3.1...', '2...0...'],
    flute: [null,7,6,null, null,8,7,5]
  },
  hub: {
    tempo: 80, roots: [0,2,3,0, 0,4,3,0],
    bronze: ['0.2.3..5', '2..1.0..', '3.5..7..', '5...3.2.',
             '0.5.3..2', '4..7.6..', '3.2.1..3', '2...0...'],
    flute: [5,null,8,7, null,9,8,5]
  },
  dungeon: {
    tempo: 75, roots: [-2,-2,0,-1, -2,0,-1,-2],
    bronze: ['0.....3.', '..1.....', '2...5...', '4..1....',
             '0.....3.', '..2...5.', '4..3..1.', '0.......'],
    flute: [null,null,5,null, null,null,4,null]
  },
  lord: {
    tempo: 104, roots: [-2,-1,-2,0, -2,1,0,-2],
    bronze: ['0..30.3.', '1.4..3.1', '0..30.5.', '2.5.7.5.',
             '0..35..3', '1.4.3..6', '5..3.2.1', '0.3.0...'],
    flute: [null,6,null,7, null,8,6,null]
  }
};

// A slendro-inspired tuning, with a slightly stretched upper register.
const ratios = [1,1.157,1.334,1.513,1.754];
function pitch(degree) {
  return 164 * 2**Math.floor(degree/5) * ratios[(degree%5+5)%5];
}
const roots = {gong:82, drum:86, bamboo:250, kettle:328, key:656, suling:492, choir:164, rebab:246, kecapi:328};

// Local phrases replace the lead line, keeping the polyphony budget fixed.
// In a lord encounter the region becomes the answering voice instead.
const regions = {
  makam_jeruk_purut: {
    tempo: 62, roots: [-3,-1,-3,-2, -3,0,-1,-3],
    bronze: ['1.......','..3...1.','0.....2.','..1.....','1...4...','..5...4.','3..1....','0.......'],
    flute: [8,null,null,5, 8,null,7,null],
  },
  hutan_larangan: {
    tempo: 86, roots: [-2,0,1,-2, 0,1,0,-2],
    bronze: ['0..2..3.','5.3...2.','..1.3..2','0.......','2..3..5.','7.5...3.','..2.1..2','0...3...'],
    flute: [null,7,8,null, null,9,null,5],
  },
  kawah_bara: {
    tempo: 94, roots: [-3,-3,-2,-3, -3,-1,-2,-3],
    bronze: ['0..10.3.','0..10...','1..21.4.','0...3...','0..10.5.','3..43..1','2..1..3.','0...0...'],
    flute: [null,null,null,4, null,null,6,null],
  },
  pura_senja: {
    tempo: 111, roots: [-2,0,-1,-2, -2,1,0,-2],
    bronze: ['0.3.5..3','7..56.3.','4.3..2.1','0..30.5.','5.3..5.7','8..76.5.','3.1.2..1','0...0...'],
    flute: [7,null,5,null, 9,null,7,5],
  },
};

export function arrange(track, step, heat, strike, region, guardian, phase=1) {
  const local = regions[region];
  const section = (track==='dungeon' && local) || score[track] || score.title;
  const bar = Math.floor(step/8)%8, beat = step%8;
  const cycle = Math.floor(step/64)%4;
  const root = section.roots[bar], degree = section.bronze[bar][beat];
  const battle = track==='lord' || heat > .24;
  const weight = track==='lord' ? 1 : heat;
  const note = (name, d, gain, pan=0, delay=0) => strike(name, pitch(d)/roots[name], gain, pan, delay);

  if (encounters[guardian]) return battleScore(guardian,phase,step,strike,note);

  if (beat===0) {
    if (bar%4===0) note('gong',root-5,.50);
    if (bar%2===0) note('choir',root,.35,bar===0 ? -.22 : .22);
    const melody = section.flute[bar];
    if (melody!==null && !battle && (cycle!==2 || bar===7)) {
      note('suling',melody+2,.16,.29,.081);
    }
  }
  if (degree!=='.') {
    const d = Number(degree) + (bar%2 && cycle===3 ? 3 : 0);
    const lead = region==='hutan_larangan' && bar%2===0 ? 'bamboo' : 'kettle';
    note(lead,d+3,beat===0 ? .30 : .215,-.22,beat%2 ? .012 : 0);
    if (beat===0 && bar%2===0) note('kettle',d+8,.078,.36,.023);
  }
  if (track==='hub' || battle || (cycle===1 && bar>=4)) {
    if (beat===3 || beat===7 || (battle && beat===5)) {
      const answer = track==='lord' && local
        ? Number(local.bronze[bar].replaceAll('.','')[0])+5+Number(beat===5)*2
        : beat===3 ? 8 : beat===5 ? 10 : 7;
      note('key',root+answer,.116,beat===3 ? -.48 : .48,.01);
    }
  }
  if (track==='dungeon' || track==='lord') {
    if (beat===0 || (battle && (beat===3 || beat===6))) {
      strike('drum',beat===3 ? 1.53 : 1,.26+.36*weight,-.08,0);
    }
    if (battle && (beat===2 || beat===5 || (bar%2===1 && beat===7))) {
      note('bamboo', root+(beat===2?4:6),.20+.12*weight,.31,.008);
    }
    if (track==='lord' && beat===7 && bar%2===1) {
      strike('drum',1.73,.21,.22,.132);
    }
  }
  const tempo = track==='lord' && local ? local.tempo+10 : section.tempo;
  return 30/tempo;
}
