// All layers share one spatial output and the existing effects/reverb graph.
// The source pool, effects slider and pause cancellation still own every voice.
const traps=['fire','spores','storm'];
const materials=['stone','wood','ceramic'];

export function playEnvironment(audio,name,{type,volume=1,pan=0,remaining=2}={}){
  const warning=name==='ventWarning', debris=name==='break';
  if(audio.paused || !audio.mix.effects || !(volume>0) ||
     !(debris?materials:traps).includes(type) || (warning && !(remaining>.15)))return;
  const now=audio.now,ctx=audio.ctx;
  // Collapse cascades without preventing a vent and a collapsing wall from
  // being heard together. Reserve the last few voices for the hero and score.
  if(audio.voices.size>=43 || now-(audio.lastSound.get(name)??-Infinity)<(debris?.065:.12))return;
  audio.lastSound.set(name,now);
  const bus=audio.busFor('cueBus',audio.sfxGain);
  const out=ctx.createGain();
  out.gain.value=Math.min(1,volume);
  audio.route(out,bus,Math.max(-.85,Math.min(.85,pan||0)));
  const pitch=.93+.14*audio.random();
  const speed=warning?Math.min(1,remaining/2):1;

  // One looped excitation can carry an entire scatter of embers, droplets
  // or shards. Accents share the filter sweep, but each gets a new attack.
  function layer(mode,from,to,duration,level,delay=0,attack=.004,accents){
    const at=now+delay*speed,span=duration*speed;
    const air=typeof mode==='number';
    const source=air?ctx.createBufferSource():ctx.createOscillator();
    let node=source;
    if(air){
      source.buffer=audio.noise;
      source.loop=true;
      source.playbackRate.value=pitch;
      node=ctx.createBiquadFilter();
      node.type='bandpass';
      node.Q.value=mode;
      source.connect(node);
    }else source.type=mode;
    node.frequency.setValueAtTime(from*pitch,at);
    node.frequency.exponentialRampToValueAtTime(to*pitch,at+span*.84);
    const env=ctx.createGain();
    node.connect(env);
    env.connect(out);
    const gain=env.gain;
    if(accents){
      for(let i=0;i<accents.length;i++){
        const start=at+span*accents[i],end=at+span*(accents[i+1]??1);
        gain.setValueAtTime(0,start);
        gain.linearRampToValueAtTime(level*(.76+.24*audio.random())*(1-i*.55/accents.length),
          start+Math.min(attack*speed,(end-start)*.2));
        gain.exponentialRampToValueAtTime(.0001,end-.0001);
      }
    }else{
      gain.setValueAtTime(0,at);
      gain.linearRampToValueAtTime(level,at+attack*speed);
      gain.exponentialRampToValueAtTime(.0001,at+span);
    }
    audio.start(source,bus,at,at+span,air?audio.random():undefined);
  }

  if(warning){
    // Keep the last fraction of the countdown quiet so the impact reads.
    // A player entering late hears a compressed cue, never a delayed blast.
    switch(type){
      case 'fire':
        layer(.65,190,1250,1.79,.21,0,1.51);
        layer('triangle',61,128,1.69,.07,0,1.36);
        layer(1,1700,4200,1.51,.17,.23,.002,[0,.29,.52,.71,.81,.9,.94]);
        break;
      case 'spores':
        layer(2.5,650,2460,1.75,.19,0,1.36);
        layer('sine',192,460,1.59,.094,.04,.02,[0,.35,.62,.81,.92]);
        layer(4,510,990,1.63,.28,.06,.03,[0,.35,.62,.81,.92]);
        break;
      case 'storm':
        layer('sine',294,588,1.79,.047,0,1.56);
        layer('sine',297,606,1.79,.041,0,1.56);
        layer(1,2000,5400,1.48,.20,.31,.001,[0,.07,.43,.68,.72,.83,.9,.95]);
        break;
    }
    return;
  }

  switch(type){
    case 'fire':
      // Compression, ignition, pressure release and the backwash of sparks.
      layer('triangle',152,43,.65,.25);
      layer(.53,260,1250,.8,.63,0,.074);
      layer(.76,1510,165,1,.53,.106,.19);
      layer(1,4650,1450,.84,.30,.03,.001,[0,.035,.12,.23,.26,.41,.64,.7,.89]);
      break;
    case 'spores':
      layer('sine',285,62,.24,.20);
      layer(.72,740,3200,.82,.37,0,.064);
      layer(1.5,3610,620,.88,.26,.18,.21);
      layer('sine',548,183,.62,.119,.03,.006,[0,.11,.32,.47,.73]);
      layer(4,1290,380,.67,.4,.033,.006,[0,.11,.32,.47,.73]);
      break;
    case 'storm':
      // Forked cracks precede the heavier rolling thunder.
      layer(.56,4980,1640,.19,.48,0,.001,[0,.16,.56]);
      layer('triangle',845,68,.12,.131);
      layer(.54,1130,161,.77,.61,.033,.009);
      layer('sine',117,39,.92,.21,.048,.024);
      layer(.78,392,107,1.2,.56,.166,.052,[0,.29,.46]);
      break;
    case 'stone':
      layer(.64,1730,310,.36,.48);
      layer('triangle',137,49,.46,.22);
      layer(.8,563,178,.85,.52,.07,.018,[0,.17,.41,.54,.78]);
      layer(1.2,2940,1190,.67,.26,.03,.001,[0,.09,.14,.32,.51,.64,.71,.91]);
      break;
    case 'wood':
      layer(.98,2920,920,.28,.43,0,.001,[0,.15,.43]);
      layer('triangle',414,186,.16,.115);
      layer('sine',203,110,.43,.18,.026,.002,[0,.45,.72]);
      layer(1.8,980,403,.42,.46,.024,.003,[0,.45,.72]);
      break;
    case 'ceramic':
      layer(.82,4680,1260,.30,.41,0,.001);
      layer('sine',870,825,.2,.103);
      layer('sine',2010,1980,.13,.061);
      layer('sine',2860,1720,.48,.071,.056,.001,[0,.13,.38,.55,.79]);
      layer(2,3880,2330,.54,.35,.047,.001,[0,.14,.23,.37,.56,.82]);
      break;
  }
}
