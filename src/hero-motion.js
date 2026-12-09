import { heroPoses } from './hero-frames.js';
import { MOVE } from './config.js';

// The left-hand octants mirror the right-hand paintings. Front and back
// poses are shared, giving eight compass directions from five orientations.
export function heroDirection(face) {
  const sx=face.x-face.y, sy=(face.x+face.y)*.5;
  const row=Math.round(Math.atan2(Math.abs(sx),sy)*4/Math.PI);
  return {row,mirror:sx<0 && row!==0 && row!==4};
}

const pages=new Map();
const reference={};
for(const [key,poses] of Object.entries(heroPoses)){
  // Typical standing height guards against a raised staff shrinking an
  // entire sheet, and keeps a bent knee low to the ground.
  reference[key]=poses.map(p=>p[3]).sort((a,b)=>a-b)[18];
}
// Four sheets stay resident for the active character. The two remaining
// slots carry recent preview sheets when switching gender or class.
const PAGE_LIMIT=6;
let access=0;
function heroPage(key,retry=false){
  if(!Object.hasOwn(heroPoses,key)||typeof Image==='undefined')return null;
  let page=pages.get(key);
  if(page && !(retry && page.failed)){
    page.used=++access;
    return page;
  }
  if(!page && pages.size>=PAGE_LIMIT){
    let oldest=null;
    for(const entry of pages.values()){
      if(!oldest || entry.used<oldest.used)oldest=entry;
    }
    pages.delete(oldest.key);
  }
  const img=new Image();
  page={key,img,ready:false,failed:false,used:++access};
  pages.set(key,page);
  page.loaded=new Promise(resolve=>{
    const fail=()=>{page.failed=true;resolve(false);};
    img.onload=async()=>{
      try {
        if(img.decode)await img.decode();
        page.ready=true;
        resolve(true);
      } catch { fail(); }
    };
    img.onerror=fail;
  });
  img.decoding='async';
  img.src=new URL('../assets/painted/heroes-cinematic/'+key+'.webp',import.meta.url).href;
  return page;
}
export function heroKey(cls,gender){
  return gender==='female'?cls+'-female':cls;
}
export function warmHeroTravel(cls,gender){
  return heroPage('travel-'+heroKey(cls,gender),true)?.loaded ?? Promise.resolve(false);
}
export function warmHero(cls,gender){
  const id=heroKey(cls,gender);
  return Promise.all(['travel','battle','evade','cast'].map(action=>heroPage(action+'-'+id,true)?.loaded ?? false));
}

// Simulation time drives acting, including during low frame rates. The
// release signal comes from the actual projectile or skill event. A new
// gesture records its facing once so strafing cannot flip the character.
export function beginHeroCast(actor,id,lead=0,face=actor) {
  if(id==='panggil' && actor.heroCast && actor.heroCast.id!=='panggil')return;
  actor.heroCast={
    id,lead,age:0,released:lead<=0,
    face:{x:face.faceX??face.x,y:face.faceY??face.y},
  };
}

export function releaseHeroCast(actor,id) {
  const cast=actor.heroCast;
  if(cast?.id!==id || cast.released)return;
  cast.released=true;
  cast.age=0;
}

export function advanceHeroCast(actor,dt) {
  const cast=actor.heroCast;
  if(!cast)return;
  cast.age+=dt;
  if(cast.released && cast.age>=.26) {
    actor.heroCast=null;
    if(actor.anim==='cast')actor.anim='idle';
  }
}

function castColumn(cast) {
  if(!cast.released)return cast.age<cast.lead*.45?0:1;
  if(cast.age<.075)return 2;
  return cast.age<.16?3:4;
}

export function heroStage(state,frame,a){
  const tick=a?.animT??frame*3;
  const dash=a?.dashT??0;
  if(state==='dead')return null;
  if(dash>0||state==='dash')
    return ['evade',dash>MOVE.dashFrames*.78?0:dash>3?1:2];
  if(state==='hurt')return ['evade',3];
  if(a?.heroCast)return ['cast',castColumn(a.heroCast)];
  if(state==='cast')return ['cast',Math.min(4,Math.floor(tick/4))];
  if(state==='attack')return ['battle',tick<3?0:tick<7?1:tick<11?2:tick<15?3:4];
  if(state==='walk')return ['travel',1+(Math.floor(a?.stride??frame)&3)];
  return ['travel',0];
}

export function heroFrame(id,state,frame,face,a) {
  id=heroKey(id,a?.char?.gender ?? a?.game?.char?.gender);
  if(!Object.hasOwn(heroPoses,'travel-'+id))return null;
  const stage=state==='dead'?['evade',2]:heroStage(state,frame,a);
  if(!stage)return null;
  let [set,col]=stage;
  let key=set+'-'+id,page=heroPage(key);
  if(!page?.ready) {
    set='travel';col=0;key=set+'-'+id;page=heroPage(key);
    if(!page?.ready)return null;
  }
  let direction=face||{x:1,y:0};
  if(a?.dashT>0 && state!=='dead')direction={x:a.dashX,y:a.dashY};
  else if(stage[0]==='cast' && a?.heroCast)direction=a.heroCast.face;
  else if(state==='attack' && a?.swingFace)direction=a.swingFace;
  const {row,mirror}=heroDirection(direction);
  const index=row*5+col;
  const [sourceX,sourceY,sw,sh,hip]=heroPoses[key][index];
  const scale=32/reference[key];
  const steady=a?.game?.app?.data?.settings?.reducedMotion;
  let bob=0;
  if(!steady && set==='travel' && stage[0]==='travel'){
    if(col===0)bob=-.36*Math.sin((a?.animT??frame*8)*.049);
    else bob=-.9*Math.sin((a?.stride??frame)*Math.PI/2)**2;
  }
  return {sheet:page.img,sourceX,sourceY,sw,sh,dw:sw*scale,dh:sh*scale,pivot:.99,
    pivotX:hip/sw,bob,mirror,motion:state!=='dead',key:key+':'+index,index};
}
