import { BOSS_MOVES } from './boss-moves.js';
import { poses, rituals } from './motion-frames.js';

// Keep only nearby cast sheets resident. Browsing the field guide should not
// pin 26 decoded 6MB images or their GPU textures for the life of the tab.
const sheets=new Map();
const capacity=10;
const attacks=new Map();
const rows=Object.fromEntries(Object.entries(BOSS_MOVES).map(([id,moves])=>[id,
  Object.fromEntries(moves.map((m,i)=>[m.kind,i]))]));
const heights={
  buto_ijo:42,rangda:42,sundel_bolong:37,bujang_ganong:38,nyai_roro_kidul:41,batara_kala:47,
  pocong:31,genderuwo:36,kuntilanak:33,babi_ngepet:20,hantu_jeruk_purut:33,
  kuyang:23,palasik:22,banaspati:22,leak:32,orang_bati:28,ahool:25,cindaku:32,
  tuyul:19,jenglot:21,penanggalan:23,mamat:30,sintren:31,susuk:30,wewe_gombel:34,keong_emas:20,
};
const airborne=new Set(['sundel_bolong','kuntilanak','banaspati','kuyang','palasik','ahool','orang_bati','penanggalan']);
const anchored=new Set(['buto_ijo','batara_kala','genderuwo','keong_emas']);

let serial=0;
function request(id,folder,pool,limit) {
  let entry=pool.get(id);
  if(entry){entry.used=++serial;return entry;}
  if(pool.size>=limit) {
    let victim,oldest=Infinity;
    for(const [key,value] of pool)if(value.used<oldest){oldest=value.used;victim=key;}
    pool.delete(victim);
  }
  const img=new Image();
  entry={used:++serial,img,ready:false};
  pool.set(id,entry);
  entry.loaded=new Promise(resolve=>{
    img.onload=()=>{entry.ready=true;resolve(true);};
    img.onerror=()=>resolve(false);
  });
  img.decoding='async';
  img.src=new URL('../assets/painted/'+folder+'/'+id+'.webp',import.meta.url).href;
  return entry;
}
export function loadMotion(id) {
  if(typeof Image==='undefined'||!Object.hasOwn(poses,id))return null;
  return request(id,'motion',sheets,capacity);
}
export function loadRitual(id){
  if(typeof Image==='undefined'||!Object.hasOwn(rituals,id))return null;
  return request(id,'rituals',attacks,2);
}
export function motionReady(id){return !!sheets.get(id)?.ready;}
export function ritualReady(id){return !!attacks.get(id)?.ready;}
export function warmFloor(enemies) {
  const cast=new Set(enemies.map(e=>e.type));
  const jobs=[];
  for(const id of [...cast].slice(0,capacity)){
    jobs.push(loadMotion(id)?.loaded);
    if(rows[id])jobs.push(loadRitual(id)?.loaded);
  }
  return Promise.all(jobs);
}

// Each row is a separate move. Frame 2 is held through a physical charge.
// A cancelled move goes straight to recovery, never signalling a false hit.
export function ritualIndex(id,a) {
  if(!a || a.dead || !a.cast?.boss)return -1;
  const row=rows[id]?.[a.cast.kind];
  if(row==null)return -1;
  if(a.cast.cancelled)return row*4+3;
  if(a.state==='wind')return row*4+Number(a.wind<a.cast.windup*.57);
  if(a.state==='charge')return row*4+2;
  if(a.state==='attack'){
    if(a.recovery<.12)return -1;
    return row*4+(a.animT<11 && a.cast.shape!=='rush'?2:3);
  }
  return -1;
}

// Combat uses simulation ticks. A cast held by a slow, pause, or hit-stop
// cannot drift past its collision frame. Remaining indices form a guide loop.
export function motionIndex(id,state,frame,face,actor) {
  if(actor?.dead || state==='dead')return (actor?.deadT??frame*5)<6?14:15;
  if(actor?.state==='charge')return 10;
  if(actor?.state==='wind'){
    const duration=actor.cast?.windup || actor.def?.attack?.windup || 1;
    const progress=1-actor.wind/duration;
    return progress<.32?8:progress<.84?9:actor.cast?.finisher?13:9;
  }
  if(actor?.state==='attack')return actor.animT<9?10:actor.animT<22?11:12;
  if(actor?.hurtT>5 || state==='hurt')return 14;
  if(actor?.isBoss){
    const cue=actor.game?.bossCue;
    if(cue?.id===id && cue.kind!=='victory' && actor.game.floorT-cue.at<.56)return 13;
  }
  if(state==='attack'||state==='cast')return [8,8,9,9,10,10,11,12][frame&7];
  const back=face && face.x+face.y<-.42;
  if(state==='walk'){
    const step=actor?.stride!=null?Math.floor(actor.stride)&3:frame&3;
    return back?step+4:step;
  }
  return back?4:12;
}

export function motionFrame(id,state,frame,flip,face,size,actor) {
  let entry=loadMotion(id);
  if(!entry?.ready)return null;
  let index=ritualIndex(id,actor);
  const special=index>=0 && loadRitual(id)?.ready;
  if(special)entry=attacks.get(id);
  else index=motionIndex(id,state,frame,face,actor);
  const row=special?rituals[id]:poses[id];
  const [sourceX,sourceY,sw,sh,anchor]=row[index];
  // The guide reserves a capture box for all four poses, not just the idle.
  // Preserve horizontal reach and the height change on a crouch.
  const base=special?ritualHeight[id]:row[12][3];
  const scale=size ? size/(special?ritualBox[id]:guideBox[id]) : (heights[id]||32)/base;
  const direction=actor?.cast && !actor.dead?actor.cast:face;
  const mirror=direction ? (direction.dx??direction.x)<(direction.dy??direction.y) : flip;
  const still=actor?.game?.app?.data?.settings?.reducedMotion;
  const t=actor?.game?.floorT ?? frame*.1;
  const offset=actor?.sway??0;
  let bob=0;
  if(special || index<14) {
    if(airborne.has(id))bob=-3-(still?0:1.45*Math.sin(t*4.5+offset));
    else if(!still && !special && index<8){
      const stride=actor?.stride??frame;
      const hop=Math.sin(stride*Math.PI*.25)**2;
      bob=id==='pocong'?-6*hop:-.65*Math.sin(stride*Math.PI)**2;
    }
    else if(!still && !special && index===12)bob=-.45*Math.sin(t*3+offset);
  }
  if(actor?.leapHeight)bob-=13*actor.leapHeight;
  const pivotX=anchor/sw-(!special && index===10 && !anchored.has(id)?.055:0);
  return {sheet:entry.img,sourceX,sourceY,sw,sh,dw:sw*scale,dh:sh*scale,pivot:.99,pivotX,bob,
    mirror,motion:true,special:!!special,index,key:(special?'ritual:':'motion:')+id+':'+index+':'+(size||0)};
}

function measure(table,metric) {
  return Object.fromEntries(Object.entries(table).map(([id,frames])=>[id,Math.max(...frames.map(metric))]));
}
const previewExtent=([x,y,w,h,p])=>Math.max(h,1.54*Math.max(p,w-p));
// Use the tallest pose to normalize two independently packed atlases.
const guideBox=measure(poses,previewExtent);
const ritualBox=measure(rituals,previewExtent);
const ritualHeight=measure(rituals,frame=>frame[3]);
