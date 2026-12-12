import { heroParts, printHero } from './hero-voices.js?v=heroes1';
import { creatures, printCall } from './wilds.js?v=wayang4';
// Original mono instruments. Render once at half the typical output sample rate,
// then let the audio thread transpose the finished takes during gameplay.
export const RATE = 24000;
const TAU = 2 * Math.PI;
const sine = phase => Math.sin(TAU * phase);

// Modal ratios and decay rates give each bronze instrument a different bloom.
function bronze(frequency, modes, roll) {
  return t => {
    let sum = 0;
    for (const [ratio, level, decay] of modes) {
      const pitch = frequency * ratio;
      sum += level * Math.exp(-decay*t) * sine(pitch*t + roll*(1-Math.exp(-5*t)));
    }
    return sum;
  };
}

const recipes = {
  // A loose skin falls in pitch immediately after the hand strikes.
  bedug: [.97,.004,(t,noise)=>{
    const wobble=1-Math.exp(-33*t);
    return .68*sine(62*t+1.2*wobble)*Math.exp(-5.8*t)
      +.19*sine(104*t+.75*wobble)*Math.exp(-10*t)+.11*noise*Math.exp(-78*t);
  }],
  // Bow pressure and vibrato grow after the attack.
  rebab: [1.83,.068,(t,noise)=>{
    const p=246*t-.33*(1-Math.exp(-15*t))+.088*sine(t*5.6)*Math.min(1,t*3);
    return (.45*sine(p)+.17*sine(p*2)+.12*sine(p*3)+.072*sine(p*5)+.022*noise)
      *(.91+.09*sine(3.8*t))*Math.min(1,(1.83-t)*1.5);
  }],
  kecapi: [1.47,.003,bronze(328,[
    [1,.46,3.8],[1.998,.21,6],[3.012,.13,8],[4.013,.08,14],[6.02,.07,19],[7.01,.04,24]
  ],.09)],
  gong: [5.8, .024, bronze(82, [
    [1,.39,.58],[1.014,.20,.76],[1.56,.13,.91],[2.08,.12,.98],
    [2.64,.07,1.5],[3.85,.055,2.6],[4.4,.036,4.1],[6.74,.06,9]
  ], -.74)],
  kettle: [2.05, .004, bronze(328, [
    [1,.43,2.6],[1.007,.18,2.95],[1.52,.09,3.8],[2.72,.17,5.7],
    [3.8,.09,9],[5.32,.05,15],[7.1,.045,28]
  ], .04)],
  key: [1.3, .002, bronze(656, [
    [1,.44,4.1],[1.005,.17,4.35],[2.3,.18,8],[3.45,.10,15],[5.17,.08,24]
  ], .025)],
  bamboo: [.57, .002, bronze(250, [
    [1,.52,10],[2.02,.12,15],[3.14,.17,21],[4.55,.10,30]
  ], .19)],
  drum: [.65, .003, t => {
    const bend = .91*(1-Math.exp(-32*t));
    return .61*sine(86*t + bend)*Math.exp(-9*t) + .25*sine(155*t + bend)*Math.exp(-16*t);
  }],
  suling: [2.96, .13, (t,noise) => {
    const phase = 492*t - .45*(1-Math.exp(-19*t)) + .058*sine(t*5.2);
    const air = .012*noise + .46*sine(phase) + .095*sine(phase*2) + .035*sine(phase*3);
    return air * (.86+.14*sine(t*2.25)) * Math.sin(Math.PI*t/2.96);
  }],
  choir: [7.6, .68, t => {
    const octave = sine(328*t+.07*sine(.31*t)) + sine(329.1*t);
    const lower = .28*sine(164*t+.25*sine(.33*t)) + .18*sine(163.4*t);
    return (lower+.085*octave+.08*sine(492.2*t)) * Math.sin(Math.PI*t/7.6);
  }],
};

export const instruments = Object.keys(recipes);
export const parts = [...instruments,...creatures,...heroParts];
export function renderInstrument(name) {
  if (name.startsWith('hero:')) return printHero(name,RATE);
  if (creatures.includes(name)) return printCall(name,RATE);
  const [duration,attack,sample] = recipes[name];
  const data = new Float32Array(Math.ceil(duration*RATE));
  let seed = 3121;
  for (let i=0; i<data.length; i++) {
    const t = i/RATE;
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    const envelope = Math.min(1,t/attack,(duration-t)/.055);
    data[i] = sample(t,seed/2147483648-1)*envelope;
  }
  return data;
}
