import {warmPesilat} from './pesilat-gear.js';
import {warmDukun} from './dukun-gear.js';
import {warmSatria} from './satria-gear.js';
import {warmRimba} from './rimba.js';
import {replacesBow} from './hunter-weapon-base.js';
import { attackSheet } from './attack-poses.js';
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
// Remote players use compact texture copies. A full party can show eight
// appearances at once, so their sheets must not evict the local hero.
const peerPages=new Map();
// Compare crown-to-chin, shoulder span and collar-to-belt distance
// against travel art. Wide stances and foreshortened dash paintings
// otherwise enlarge the upper body. Scale around the feet uniformly,
// including any limb passes in the padded attack atlas.
const bodyScale={
  //                   strike, cast, dash, hurt
  satria:              [.96, 1,   .78, .89],
  'satria-female':     [.98, 1,   .76, .87],
  dukun:               [.97, .98, .81, .90],
  'dukun-female':      [.98, 1,   .81, .90],
  pemburu:             [.97, 1,   .77, .88],
  'pemburu-female':    [.98, 1,   .80, .89],
  pesilat:             [.78, .90, .75, .83],
  'pesilat-female':    [.82, .93, .76, .85],
};
function poseScale(id,set,col){
  const body=bodyScale[id];
  if(set==='battle')return body[0];
  if(set==='cast')return body[1];
  if(set==='evade')return body[col===3?3:2];
  return 1;
}
const reference={};
for(const [key,poses] of Object.entries(heroPoses)){
  // Match standing height across facings. Travel frames are upright.
  // Keep one scale through a whole strike or cast so raised weapons
  // and bent knees cannot resize the body during the action.
  const evade=poses.map(p=>p[3]).sort((a,b)=>a-b)[18];
  reference[key]=poses.map((pose,i)=>{
    if(key.startsWith('travel-') || key.startsWith('battle-pemburu'))return pose[3];
    if(key.startsWith('evade-'))return evade;
    return poses[i-i%5][3];
  });
}
// Four sheets stay resident for the active character. The two remaining
// slots carry recent preview sheets when switching gender or class.
const PAGE_LIMIT=6;
let access=0;
function heroPage(key,retry=false,remote=false){
  const cache=remote?peerPages:pages;
  if(!Object.hasOwn(heroPoses,key)||typeof Image==='undefined')return null;
  let page=cache.get(key);
  if(page && !(retry && page.failed)){
    page.used=++access;
    return page;
  }
  if(!remote && !page && cache.size>=PAGE_LIMIT){
    let oldest=null;
    for(const entry of pages.values()){
      if(!oldest || entry.used<oldest.used)oldest=entry;
    }
    pages.delete(oldest.key);
  }
  const img=new Image();
  page={key,img,ready:false,failed:false,used:++access};
  cache.set(key,page);
  page.loaded=new Promise(resolve=>{
    const fail=()=>{page.failed=true;resolve(false);};
    img.onload=async()=>{
      try {
        if(img.decode)await img.decode();
        page.attack=attackSheet(img,key,heroPoses[key],reference[key],remote);
        if(page.attack){
          if(key.startsWith('battle-pemburu'))page.rawHunter=img;
          page.img=page.attack.canvas;
        }
        else if(remote && typeof document!=='undefined'){
          const tile=document.createElement('canvas');
          tile.width=Math.round(img.width*.375);
          tile.height=Math.round(img.height*.375);
          const ctx=tile.getContext('2d');
          if(ctx){
            ctx.imageSmoothingQuality='high';
            ctx.drawImage(img,0,0,tile.width,tile.height);
            page.scaleX=tile.width/img.width;
            page.scaleY=tile.height/img.height;
            page.img=tile;
          }
        }else if(!remote && typeof createImageBitmap==='function'){
          // Decoded <img> objects can be discarded and decoded again by
          // Canvas and WebGL on a first dash/cast. Keep one immutable source
          // in its place. Straight alpha matches the GL sprite shader.
          try { page.img=await createImageBitmap(img,{premultiplyAlpha:'none'}); }
          catch { /* Older browsers still have the decoded image. */ }
        }
        img.onload=img.onerror=null;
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
  const pages=Promise.all(['travel','battle','evade','cast'].map(action=>heroPage(action+'-'+id,true)?.loaded ?? false));
  if(cls==='pesilat')return Promise.all([pages,warmPesilat()]).then(([poses])=>poses);
  if(cls==='dukun')return Promise.all([pages,warmDukun()]).then(([poses])=>poses);
  if(cls==='satria')return Promise.all([pages,warmSatria()]).then(([poses])=>poses);
  return cls==='pemburu'?Promise.all([pages,warmRimba()]).then(([poses])=>poses):pages;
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

// The actor only turns visually. Hit tests, aim and projectile origins
// always use the authoritative face, including on the first attack frame.
export function advanceHeroPose(actor,dt,steady=false,aiming=false){
  actor.poseTime=(actor.poseTime||0)+dt;
  actor.poseSteady=steady;
  if(actor.networkPose){
    actor.networkPose.tick+=dt*60;
    if(actor.dead || actor.networkPose.tick>=actor.networkPose.duration)actor.networkPose=null;
  }
  const active=actor.networkPose||actor.anim==='attack'||actor.anim==='cast'||actor.dashT>0||actor.heroCast;
  actor.guardTime=active?1.35:Math.max(0,(actor.guardTime||0)-dt);
  const {row,mirror}=heroDirection({x:actor.faceX,y:actor.faceY});
  const target=mirror?8-row:row;
  if(steady || aiming || active || actor.poseOctant==null){
    actor.poseOctant=target;
    actor.turnDelay=0;
    return;
  }
  actor.turnDelay=Math.max(0,actor.turnDelay-dt);
  if(!actor.turnDelay && actor.poseOctant!==target){
    const diff=(target-actor.poseOctant+8)%8;
    actor.poseOctant=(actor.poseOctant+(diff>4?7:1))%8;
    actor.turnDelay=.033;
  }
}

const acting={
  satria:{breath:2.4,weight:.44,step:.65,reach:1.7},
  pemburu:{breath:2.9,weight:.32,step:.82,reach:-.68},
  dukun:{breath:1.9,weight:.51,step:.45,reach:.78},
  pesilat:{breath:3.6,weight:.68,step:.94,reach:1.96},
};

export function heroStage(state,frame,a){
  const action=a?.networkPose;
  if(action && state!=='dead'){
    state=action.state;
    if(state==='dash')return ['evade',action.tick<3?0:action.tick<9?1:2];
  }
  const tick=action?.tick??a?.animT??frame*3;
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
  const style=acting[id];
  id=heroKey(id,a?.char?.gender ?? a?.game?.char?.gender);
  if(!Object.hasOwn(heroPoses,'travel-'+id))return null;
  const stage=state==='dead'?['evade',2]:heroStage(state,frame,a);
  if(!stage)return null;
  let [set,col]=stage;
  let key=set+'-'+id,page=heroPage(key,false,a?.remoteHero);
  if(!page?.ready) {
    set='travel';col=0;key=set+'-'+id;page=heroPage(key,false,a?.remoteHero);
    if(!page?.ready)return null;
  }
  let direction=face||{x:1,y:0};
  if(a?.networkPose && state!=='dead')direction=a.networkPose;
  else if(a?.dashT>0 && state!=='dead')direction={x:a.dashX,y:a.dashY};
  else if(stage[0]==='cast' && a?.heroCast)direction=a.heroCast.face;
  else if(state==='attack' && a?.swingFace)direction=a.swingFace;
  let {row,mirror}=heroDirection(direction);
  if(a?.poseOctant!=null && stage[0]==='travel' && state!=='dead'){
    mirror=a.poseOctant>4;
    row=mirror?8-a.poseOctant:a.poseOctant;
  }
  const index=row*5+col;
  const [sourceX,sourceY,sw,sh,hip]=heroPoses[key][index];
  const body=poseScale(id,set,col);
  const scale=32*body/reference[key][index];
  const steady=a?.poseSteady ?? a?.game?.app?.data?.settings?.reducedMotion;
  let height=sh*scale,lean=0,bob=0;
  if(!steady && state!=='dead'){
    const time=a?.poseTime??(a?.animT??frame*8)/60;
    const side=Math.sin(row*Math.PI/4);
    if(set==='travel' && !col){
      // Shift weight over planted feet without stretching the sprite.
      const breath=time*style.breath+(a?.poseOffset||0);
      const ready=Math.min(1,(a?.guardTime||0)/.35);
      lean=style.weight*Math.sin(breath*.5)+side*(.22*Math.sin(breath)+ready*1.1);
    }else if(set==='travel'){
      const phase=(a?.stride??frame)*Math.PI*.5;
      bob=-style.step*Math.sin(phase)**2;
      lean=.56*Math.cos(phase)+side*.52;
    }else if(set==='battle'){
      const tick=a?.networkPose?.tick??a?.animT??frame*3;
      const strike=Math.max(0,1-Math.abs(tick-8)/6);
      lean=side*style.reach*strike;
    }else if(set==='cast'){
      lean=side*(col===2?1.05:col===3?.52:0);
    }else if(set==='evade' && col===3)lean=-side*1.2;
  }
  // The bow pass includes an extra arm and a flying arrow. Use the
  // corresponding directional body directly for the other weapons.
  if(page.rawHunter && replacesBow(a?.char||a?.game?.char)){
    return {sheet:page.rawHunter,sourceX,sourceY,sw,sh,dw:sw*scale,dh:height,
      pivotX:hip/sw,pivot:1,bob,lean,mirror,motion:true,key:key+':'+index,index};
  }
  if(page.attack){
    const {canvas,frames,pivot,extent}=page.attack;
    const cell=frames[index],dh=extent*body;
    return {sheet:canvas,sourceX:cell.sourceX,sourceY:cell.sourceY,sw:cell.sw,sh:cell.sh,
      dw:dh*cell.aspect,dh,pivot,pivotX:cell.pivotX,bob,lean,mirror,motion:true,key:key+':'+index,index};
  }
  const sx=page.scaleX||1,sy=page.scaleY||1;
  return {sheet:page.img,sourceX:sourceX*sx,sourceY:sourceY*sy,sw:sw*sx,sh:sh*sy,dw:sw*scale,dh:height,pivot:1,
    pivotX:hip/sw,bob,lean,mirror,motion:state!=='dead',key:key+':'+index,index};
}
