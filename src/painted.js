import {dress} from './wardrobe.js';
import { SKILL_FILES, skillTile } from './skill-art.js';
import { keraPreview } from './kera-preview.js';
import { heroDirection, heroFrame } from './hero-motion.js';
import { motionFrame } from './monster-motion.js';
import { cast, spiritFrame } from './nusantara-art.js';
// Source atlas stays untouched. All slicing is described here, never inferred per frame.
export const ACTORS = Object.fromEntries(['satria','pemburu','dukun','pocong','genderuwo'].map((id,row)=>[id,{row, cols:8, rows:5, height:id==='genderuwo'?38:33, pivot:[0.5,0.98]}]));
const extraSheets = new Map();
const heroColumns = { satria: 0, pemburu: 2, dukun: 4, pesilat: 6 };
let idleHeroes = null;
const packs = [
  {file:'kera-companion.webp',cols:3,rows:1,ids:['kera']},
  ...cast.map((ids,i)=>({file:'nusantara-'+i+'.webp',cols:4,rows:3,ids})),
  {file:'bestiary-a.webp',cols:6,rows:6,ids:['tuyul','jenglot','penanggalan','mamat','sintren','susuk']},
  {file:'bestiary-b.webp',cols:6,rows:6,ids:['wewe_gombel','keong_emas','sundel_bolong','bujang_ganong','nyai_roro_kidul','batara_kala']},
  {file:'npc.webp',cols:4,rows:6,ids:['empu','kiai','lumbung','kitab','pintujelajah','gema']},
];
for(const pack of packs) pack.ids.forEach((id,row)=>ACTORS[id]={row,cols:pack.cols,rows:pack.rows,height:['tuyul','jenglot'].includes(id)?22:id==='batara_kala'?45:34,pivot:[0.5,0.98],file:pack.file});
cast.flat().forEach((id,spirit)=>{ACTORS[id].spirit=spirit;});
function fetchImage(file, decode=false) {
  if(typeof Image==='undefined')return Promise.resolve(null);
  return new Promise(resolve=>{
    const img=new Image(); let done=false;
    if(decode){img.fetchPriority='high';img.decoding='async';}
    const timer=setTimeout(()=>finish(null),60000);
    function finish(value){if(done)return;done=true;clearTimeout(timer);resolve(value);}
    img.onload=async()=>{
      try {
        if(decode && img.decode)await img.decode();
        finish(img);
      } catch { finish(null); }
    };
    img.onerror=()=>finish(null);
    img.src=new URL('../assets/painted/'+file,import.meta.url).href;
  });
}
let lobbySheet=null, lobbyRest=null, lobbyGreetings=null, lobbyLoad=null;
export function loadLobbyIdles() {
  if(lobbySheet && lobbyGreetings)return Promise.resolve(lobbySheet);
  return lobbyLoad ||= Promise.all([
    lobbyRest || fetchImage('kraton-attendants.webp',true).then(image=>lobbyRest=image),
    lobbyGreetings || fetchImage('kraton-greetings.webp').then(image=>lobbyGreetings=image),
    lobbySheet || fetchImage('kraton-role-idles.webp',true).then(image=>lobbySheet=image),
  ]).then(()=>lobbySheet).finally(()=>{lobbyLoad=null;});
}
export async function loadCast() {
  const results=await Promise.all(packs.map(async pack=>{
    const img=await fetchImage(pack.file,pack.ids[0]==='kera');if(img)extraSheets.set(pack.file,img);return !!img;
  }));return results.every(Boolean);
}
export const assets={ready:false,error:false,status:'idle',image:null,completed:0,total:4+packs.length};
export async function loadAllAssets() {
  actorFrameCache.clear();assets.ready=false;assets.error=false;assets.status='loading';assets.completed=0;
  if(typeof Image==='undefined'){assets.ready=true;assets.status='headless';return;}
  const jobs=[
    fetchImage('cinematic-idle.webp',true).then(img=>{
      if(!img || img.width!==1024 || img.height!==480)return false;
      idleHeroes=img;
      return true;
    }),
    fetchImage('characters-master.webp').then(img=>{if(img)assets.image=img;return !!img;}),
    ...packs.map(async pack=>{const img=await fetchImage(pack.file,pack.ids[0]==='kera');if(img)extraSheets.set(pack.file,img);return !!img;}),

    loadEnvironment(),loadProps()
  ];
  const result=await Promise.all(jobs.map(p=>p.then(ok=>{assets.completed++;assets.status=`loading ${assets.completed}/${assets.total}`;return ok;})));
  assets.ready=true;assets.error=result.some(ok=>!ok);assets.status=assets.error?'error':'ready';
}
const actorFrameCache = new Map();
export function paintedFrame(id,state,frame,flip=false,face=null,size=null,actor=null) {
  if((lobbySheet || lobbyRest) && actor?.idleRow!=null){
    const greeting=lobbyGreetings && actor.greetingFrame!=null;
    const sheet=greeting?lobbyGreetings:lobbySheet || lobbyRest, row=actor.idleRow;
    const columns=greeting?11:lobbySheet?12:3, cell=sheet.width/columns;
    const col=greeting?actor.greetingFrame:lobbySheet?frame%12:row%3;
    const line=greeting?row:lobbySheet?row*2+Math.floor(frame/12):Math.floor(row/3);
    const height=size || actor.drawHeight || 34;
    return {sheet,sourceX:col*cell,sourceY:line*cell,sw:cell,sh:cell,
      dw:height,dh:height,pivot:.98,pivotX:.5,bob:0,mirror:false,motion:true};
  }
  if(Object.hasOwn(heroColumns,id)) {
    if(!size) {
      const active=heroFrame(id,state,frame,face,actor);
      if(active)return dress(active,actor?.char || actor?.game?.char);
    }
    if(!idleHeroes)return false;
    const gender=actor?.char?.gender ?? actor?.game?.char?.gender;
    const column=heroColumns[id]+Number(gender==='female');
    let facing=face || (flip?{x:0,y:1}:{x:1,y:0});
    if(actor?.dashT>0 && state!=='dead')facing={x:actor.dashX,y:actor.dashY};
    else if(actor?.heroCast && state!=='dead' && state!=='hurt')facing=actor.heroCast.face;
    else if(state==='attack' && actor?.swingFace)facing=actor.swingFace;
    const {row,mirror}=heroDirection(facing);
    // The sheet holds 80px standing figures, all grounded at (64, 92).
    const scale=(size||32)/80;
    return dress({
      sheet:idleHeroes,sourceX:column*128,sourceY:row*96,sw:128,sh:96,
      dw:128*scale,dh:96*scale,pivotX:.5,pivot:92/96,
      mirror,bob:0,key:'idle:'+id+':'+column+':'+row+':'+scale,
      motion:state!=='dead',
    },actor?.char || actor?.game?.char);
  }
  if(id==='kera'){
    const sheet=extraSheets.get('kera-companion.webp') || keraPreview();
    const col=state==='attack'?2:state==='walk'?frame%2:0;
    const sw=sheet.width/3,sh=sheet.height,dh=size||23;
    return {sheet,sourceX:col*sw,sourceY:0,sw,sh,dw:dh*sw/sh,dh,pivotX:.5,pivot:.94,
      mirror:face?face.x<face.y:flip,bob:0,motion:true};
  }
  const motion=motionFrame(id,state,frame,flip,face,size,actor);
  if(motion)return motion;
  const a=ACTORS[id];
  const sheet=a?.file?extraSheets.get(a.file):assets.image;
  if(!a || !sheet)return false;
  if(a.spirit!=null)return spiritFrame(a,sheet,id,state,frame,flip,face,size);
  let col=0;
  if(face) {
    const sx=face.x-face.y, sy=face.x+face.y;
    col=sy<0?(sx<0?3:2):(sx<0?1:0);
  } else col=flip?1:0;
  const back=col>=2;
  if(!back && state==='walk' && a.cols===8)col=4+(Math.floor(frame/2)%2);
  if(!back && (state==='attack'||state==='cast') && a.cols>=6)col=frame<3?a.cols-2:a.cols-1;
  const row=a.row, mirror=flip && col>=4;
  const sw=sheet.width/a.cols, sh=sheet.height/a.rows;
  const sourceX=col*sw, sourceY=row*sh;
  const dh=size||a.height, dw=dh*sw/sh;
  const bob=state==='walk'?Math.sin(frame*Math.PI/2)*.5:0;
  const pivot=a.pivot[1], pivotX=.5;
  const key='base:'+id+':'+row+':'+col+':'+dh;
  return {sheet,sourceX,sourceY,sw,sh,dw,dh,mirror,pivot,pivotX,bob,key};
}

export function drawPainted(ctx,id,state,frame,x,y,flip=false,face=null,size=null,actor=null) {
  const pose=paintedFrame(id,state,frame,flip,face,size,actor);
  if(!pose)return false;
  const {sheet,sourceX,sourceY,sw,sh,dw,dh,mirror,pivot,pivotX,bob,key}=pose;
  ctx.save(); ctx.imageSmoothingEnabled=true;
  if(state==='hurt')ctx.globalAlpha*=0.65;
  if(state==='dead')ctx.globalAlpha*=Math.max(0.1,1-frame/8);
  ctx.translate(x,y); if(mirror)ctx.scale(-1,1);
  if(pose.lean)ctx.transform(1,0,-pose.lean/dh,1,0,0);
  if(pose.motion || Object.hasOwn(heroColumns,id)) {
    ctx.drawImage(sheet,sourceX,sourceY,sw,sh,-dw*pivotX,-dh*pivot+bob,dw,dh);
    ctx.restore();return true;
  }
  let cached=actorFrameCache.get(key);
  if(!cached){
    cached=document.createElement('canvas');cached.width=Math.ceil(dw*2);cached.height=Math.ceil(dh*2);
    const g=cached.getContext('2d');g.imageSmoothingEnabled=true;
    g.drawImage(sheet,sourceX,sourceY,sw,sh,0,0,cached.width,cached.height);
    actorFrameCache.set(key,cached);
  }
  ctx.drawImage(cached,-dw*pivotX,-dh*pivot+bob,dw,dh);
  ctx.restore();return true;
}

const environmentCache=new Map();
export let environment=null;
export async function loadEnvironment() {
  const img=await fetchImage('environment-master.webp');if(img){environment=img;environmentCache.clear();}return !!img;
}
const biomeRows=['reruntuhan_kuil','goa_nangka','sumur_abadi','akar_prahara','kadhaton_murni'];
export function paintedTile(ctx,biome,variant,x,y,wall=false) {
  if(!environment)return false;
  const row=Math.max(0,biomeRows.indexOf(biome));
  const key=`${row}:${variant%24}:${wall}`;
  let tile=environmentCache.get(key);
  if(!tile){
    tile=document.createElement('canvas');tile.width=80;tile.height=wall?144:40;
    const g=tile.getContext('2d');g.scale(4,4);g.imageSmoothingEnabled=true;
    const sw=environment.width/6,sh=environment.height/5;
    const patch=(col,a,b,c,d,e,f,shade=0)=>{
      g.save();g.transform(a,b,c,d,e,f);g.drawImage(environment,col*sw+2,row*sh+2,sw-4,sh-4,0,0,1,1);
      if(shade){g.fillStyle=`rgba(0,0,0,${shade})`;g.fillRect(0,0,1,1);}g.restore();
    };
    patch(variant%4,10,5,-10,5,10,0);
    if(wall){patch(4+variant%2,10,5,0,26,0,5,0.30);patch(4+variant%2,10,-5,0,26,10,10,0.12);}
    // Bake weathering once per variant; no per-frame texture work.
    let seed=(variant+1)*7919+row*101;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    g.save();g.beginPath();g.moveTo(10,0);g.lineTo(20,5);g.lineTo(10,10);g.lineTo(0,5);g.closePath();g.clip();
    for(let i=0;i<24;i++){g.fillStyle=i%3?'rgba(27,24,18,.16)':'rgba(196,176,131,.12)';g.fillRect(rand()*20,rand()*10,.2+rand()*.7,.15+rand()*.3);}
    if(variant%5===0){g.strokeStyle='rgba(16,22,17,.42)';g.lineWidth=.35;g.beginPath();g.moveTo(4,3);g.lineTo(9,4);g.lineTo(8,6);g.lineTo(15,8);g.stroke();}
    if(variant%7===0){g.fillStyle=row===2?'rgba(76,124,121,.2)':'rgba(73,94,48,.24)';g.beginPath();g.ellipse(5,5,5,1.5,.3,0,Math.PI*2);g.fill();}
    if(row===4&&variant%4===0){g.strokeStyle='rgba(187,150,76,.28)';g.lineWidth=.3;for(const dx of [-2,2]){g.beginPath();g.ellipse(10+dx,5,2,1,.4,0,Math.PI*2);g.stroke();}}
    g.restore();
    if(wall){g.strokeStyle='rgba(12,12,10,.28)';g.lineWidth=.45;for(const yy of [13,21,29]){g.beginPath();g.moveTo(0,yy-5);g.lineTo(10,yy);g.lineTo(20,yy-5);g.stroke();}g.fillStyle='rgba(10,15,12,.22)';g.fillRect(9,10,1,26);}
    environmentCache.set(key,tile);
  }
  ctx.drawImage(tile,x-10,y-5-(wall?26:0),20,wall?36:10);return true;
}

export let propsSheet=null,silatSheet=null,skillSheet=null;
let skillLoad=null;
export function loadSkillArt() {
  if(skillSheet && silatSheet)return Promise.resolve(true);
  if(skillLoad)return skillLoad;
  skillLoad=Promise.all([
    skillSheet || fetchImage(SKILL_FILES.kraton).then(image=>{skillSheet=image;return image;}),
    silatSheet || fetchImage(SKILL_FILES.silat).then(image=>{silatSheet=image;return image;}),
  ]).then(sheets=>sheets.every(Boolean)).finally(()=>{skillLoad=null;});
  return skillLoad;
}
export async function loadProps() {
  const [img,skillsReady]=await Promise.all([fetchImage('props-skills.webp'),loadSkillArt()]);
  if(img)propsSheet=img;
  return !!img && skillsReady;
}
export function drawPaintedProp(ctx,kind,x,y) {
  if(!propsSheet)return false;
  const col=['torch','chest','urn','altar','pillar','roots'].indexOf(kind);
  if(col<0)return false;
  const height=kind==='pillar'?36:kind==='torch'?27:kind==='urn'?12:20;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(propsSheet,col*256,0,256,256,x-height/2,y-height,height,height);ctx.restore();return true;
}
export function drawSkillIcon(ctx,cls,index,x,y,size) {
  const tile=skillTile(cls,index);
  if(!tile)return false;
  const sheet=tile.file===SKILL_FILES.silat?silatSheet:skillSheet;
  if(!sheet)return false;
  const w=sheet.width/tile.cols,h=sheet.height/tile.rows;
  ctx.save();
  ctx.beginPath();ctx.arc(x+size/2,y+size/2,size*.49,0,Math.PI*2);ctx.clip();
  ctx.drawImage(sheet,tile.col*w,tile.row*h,w,h,x,y,size,size);
  ctx.restore();
  return true;
}
