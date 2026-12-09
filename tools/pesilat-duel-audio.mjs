// Sound review only. The caller owns this audio instance and leaves the
// real player's hardware, save data, pack and mixer untouched.
import {beginReelAudio,tickReelAudio,finishReelAudio,reelAudioStats} from './reel-audio.mjs';
import {testEvent} from './pesilat-sound-cases.mjs';

export async function reviewDuel(audio,fx) {
  const events=[
    [5,0],[21,1],[37,2],[59,3],
    [94,4],[114,5],[151,6],[186,7],[207,8],[243,9],[266,10],
    [302,11],[325,12],[348,13],[371,14],
  ];
  await beginReelAudio(audio,{seed:1789});
  audio.setMusic('dungeon',2,'pura_senja');
  audio.boss('rangda');
  let cursor=0;
  for(let i=0;i<470;i++) {
    if(cursor<events.length && events[cursor][0]===i) {
      testEvent(fx,events[cursor++][1]);
      fx.reset();
    }
    if(i===105||i===240||i===355) audio.creature('rangda',-.4,1.09,'seals');
    if(i===209) audio.boss('rangda',2);
    if(i===406) audio.boss(null);
    tickReelAudio();
  }
  const bytes=await finishReelAudio({format:'bytes'});
  const stats=reelAudioStats();
  if(stats.calls.silatPulse!==3 || stats.calls.silatCounter!==1 || stats.calls.creature!==3 ||
     stats.peak>.876 || stats.peakVoices>56 || stats.rms<.06) throw Error('Duel sound metrics '+JSON.stringify(stats));
  return {bytes,stats};
}
