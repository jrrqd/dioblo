// The four-beat cadence and Gong Langit share the same rising intervals.
// All transients go through the effects channel. Hits add a membrane and
// dry wood to the cloth and air heard on a miss. No extra sample bank.
const beats = [
  // air centre, end, duration, pitch, pitch decay, wood, drum, pan
  [1160,4640,.116,167,82,1.00,1.27,-.18],
  [1830,5920,.102,188,94,1.157,1.45,.18],
  [960,3380,.152,154,59,1.334,.91,-.12],
  [1960,410,.249,126,41,1.513,.73,0]
];

export const silatCues = [
  'silat1','silat2','silat3','silat4','silatWave','silatStep',
  'silatGuard','silatCounter','silatVortex','silatGong','silatPulse',
];

export function playSilat(name,options,variation,air,tone,sample) {
  const stage=options?.stage ?? 1;
  const index=silatCues.indexOf(name);
  if (index<4) {
    const [from,to,duration,high,low,wood,skin,side]=beats[index];
    const accent=index>=2, final=index===3;
    air(from,to,duration,accent?.39:.31,0,.024);
    if (!options?.hit) {
      air(to,660,duration*.88,.21,.023,.028);
      return;
    }
    tone(high*variation,low,final?.258:.128,accent?.172:index===0?.155:.129,.004);
    sample('bamboo',wood*variation,accent?.225:index===0?.194:.151,.012,side);
    sample(accent?'bedug':'drum',skin,final?.333:accent?.26:index===0?.243:.202,.006,-side);
    if (final) sample('kettle',.756,.145,.046,.22);
    return;
  }
  switch(name) {
    case 'silatWave':
      if(stage===1) {
        air(390,1970,.311,.25,0,.238);
        tone(162,328,.3,.081,0,'sine',.217);
        sample('kecapi',1.334,.114,.019,-.19);
      } else {
        tone(142,43,.29,.206);
        air(3330,320,.33,.39);
        sample('bedug',.95,.335,.014);
        sample('key',1.334,.105,.055,.23);
      }
      break;
    case 'silatStep':
      air(534,3280,.24,.34,0,.093);
      air(3150,410,.26,.23,.065,.063);
      sample('bamboo',1.513,.122,.018,-.33);
      sample('bamboo',2,.087,.145,.33);
      break;
    case 'silatGuard':
      sample('kecapi',1.334,.177,0,-.19);
      sample('key',1,.098,.045,.27);
      tone(242,327,.56,.065,.012,'sine',.105);
      air(810,2490,.44,.103,.01,.088);
      break;
    case 'silatCounter':
      sample('key',1.754,.158,0,-.28);
      sample('key',2,.106,.048,.31);
      air(4720,721,.16,.31);
      tone(314,65,.181,.142);
      sample('drum',1.15,.25,.019);
      break;
    case 'silatVortex':
      if(stage===1) {
        air(2700,272,.425,.32,0,.24);
        tone(326,111,.37,.085,0,'sine',.272);
        sample('kecapi',1.513,.139,.005,-.41);
        sample('kecapi',1.157,.126,.128,.41);
        sample('kecapi',.756,.109,.244,0);
      } else {
        sample('bedug',1.15,.314,0);
        tone(196,53,.238,.16);
        air(472,2690,.23,.29,0,.025);
      }
      break;
    case 'silatGong':
      // Leave the sub register empty until the first expanding wave.
      air(330,3820,.396,.32,0,.307);
      tone(164,328,.378,.102,0,'sine',.302);
      sample('kecapi',1,.2,0,-.29);
      sample('kecapi',1.334,.165,.116,.29);
      sample('kecapi',1.513,.14,.231,0);
      break;
    case 'silatPulse': {
      const pitch=stage===1?1:stage===2?1.334:1.513;
      const final=stage===3;
      // A single long gong blooms across all three pulses. Subsequent
      // beats articulate its overtones instead of stacking long bass tails.
      if(stage===1) sample('gong',1,.389,0);
      sample('bedug',final?.8:1.1,.34,0);
      sample('kettle',pitch,.21,.014,stage===1?-.24:stage===2?.24:0);
      tone(141,48,final?.34:.22,final?.183:.12,.018);
      air(1860,364,final?.47:.29,.31,.028,.036);
      if(final) sample('key',2,.137,.084,.27);
      break;
    }
  }
}
