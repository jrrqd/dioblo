// Source/filter voice bank. Each take is printed once in the audio worker.
// Rest pitch, vocal tract frequency multiplier, rasp, duration, breath.
const profiles={
  satria: [124,.96,.27,1.04,.13],
  dukun:  [108,.94,.40,1.21,.26],
  pemburu:[145,1.02,.12,.94,.32],
  pesilat:[159,1.05,.18,.81,.18],
};
// Pitch contours and moving vowel resonances for effort, impact and calls.
const vowels={
  a:[820,1280,2660],o:[510,880,2510],u:[350,810,2270],
  i:[320,2180,2970],e:[570,1830,2590],m:[245,1120,2250],
};
// seconds, onset/peak/release pitch, vowels, aspiration
const takes={
  attack:[[.27,1.1,1.72,.79,'ia',.16],[.21,1.4,1.54,.68,'ao',.25],[.30,.9,1.84,.92,'ua',.11]],
  hurt:[[.26,1.58,1.22,.63,'am',.08],[.34,1.3,1.6,.58,'eo',.05],[.23,1.16,1.31,.72,'um',.13]],
  cast:[[.46,.91,1.86,.87,'ia',.19],[.42,.85,1.62,.77,'oa',.09],[.38,1.2,1.77,1.03,'ae',.18]],
  dash:[[.19,1.25,1.52,.85,'iu',.36],[.24,.93,1.37,.65,'uo',.3]],
  level:[[.56,.81,1.47,.93,'ma',.04],[.51,1.1,1.71,.79,'eo',.15],[.48,.97,1.59,1.08,'oi',.08]],
};
export const heroParts=[];
for(const cls of Object.keys(profiles))for(const gender of ['male','female'])
  for(const [cue,variants] of Object.entries(takes))
    variants.forEach((_,i)=>heroParts.push('hero:'+cls+':'+gender+':'+cue+':'+i));

export function printHero(name,rate){
  const [,cls,gender,cue,index]=name.split(':');
  const [base,tract,grit,tempo,air]=profiles[cls];
  const [duration,start,peak,end,pair,aspiration]=takes[cue][index];
  const female=gender==='female';
  const pitch=base*(female?1.57:1),formant=tract*(female?1.15:1);
  const out=new Float32Array(Math.ceil(duration*tempo*rate));
  const from=vowels[pair[0]],to=vowels[pair[1]];
  const filters=[95,138,205].map((bw,k)=>{
    const r=Math.exp(-Math.PI*bw/rate);
    return {r,prev:0,older:0,a:0,gain:(1-r)*[1,.57,.25][k]};
  });
  let phase=0,noise=0,cycle=0,jitter=0,max=.00001,seed=3721+Number(index)*283;
  for(let i=0;i<out.length;i++){
    const t=i/(out.length-1);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    noise+=.43*(white-noise);
    const v=Math.max(0,(t-aspiration)/(1-aspiration));
    const contour=v<.29?start+(peak-start)*v/.29:end+(peak-end)*((1-v)/.71)**1.6;
    phase+=pitch*contour*(1+jitter+.014*Math.sin(34*t))/rate;
    if(phase>=1){phase--;cycle++;jitter=noise*.12;}
    // An abrupt glottal closure excites the vocal tract. Alternate
    // pulse strength to add subharmonics on forceful low notes.
    const pulse=(phase<.36?Math.sin(phase*17.4533):0)*(cycle%2?1-grit:1);
    const voiced=Math.min(1,v*18,(1-v)*4);
    const source=pulse*voiced+noise*(air+.55*(1-voiced));
    let sum=0;
    for(let k=0;k<3;k++){
      const f=filters[k];
      if(!(i%16)){
        const blend=Math.min(1,v*2.35);
        const hz=formant*(from[k]+(to[k]-from[k])*blend)*(1-.08*v*v);
        f.a=2*f.r*Math.cos(2*Math.PI*hz/rate);
      }
      const value=f.gain*source+f.a*f.prev-f.r*f.r*f.older;
      f.older=f.prev;f.prev=value;
      sum+=value;
    }
    const envelope=Math.min(1,t*16,(1-t)*2.3);
    out[i]=Math.tanh(sum*3.6)*envelope;
    max=Math.max(max,Math.abs(out[i]));
  }
  for(let i=0;i<out.length;i++)out[i]*=.84/max;
  return out;
}

export function playHero(audio,char,cue){
  if(!audio.audible || audio.paused || !audio.mix.effects || audio.voices.size>=44 ||
     !Object.hasOwn(profiles,char?.cls) || !Object.hasOwn(takes,cue))return;
  const now=audio.now;
  if(now<(audio.heroReady??0) || now<(audio.lastSound.get('hero:'+cue)??-Infinity))return;
  const key='hero:'+char.cls+':'+(char.gender==='female'?'female':'male')+':'+cue+':';
  const count=takes[cue].length;
  const history=audio.heroHistory??=new Map();
  const last=history.get(key);
  const i=last===undefined?Math.floor(audio.random()*count):(last+1+Math.floor(audio.random()*(count-1)))%count;
  const sample=audio.samples.get(key+i);
  if(!sample)return;
  history.set(key,i);
  const rate=.95+.10*audio.random();
  audio.heroReady=now+sample.duration/rate+.14;
  const cooldown={attack:1.55,hurt:1.05,cast:1.4,dash:3.2,level:2};
  audio.lastSound.set('hero:'+cue,now+cooldown[cue]*(1+audio.random()*.8));
  audio.sample(key+i,rate,cue==='dash'?.15:cue==='attack'?.22:.27,0,now);
}
