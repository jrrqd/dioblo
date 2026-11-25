import { SATRIA_FRAMES } from './actor-metadata.js';
// Source atlas stays untouched. All slicing is described here, never inferred per frame.
export const ACTORS = Object.fromEntries(['satria','pemburu','dukun','pocong','genderuwo'].map((id,row)=>[id,{row, cols:8, rows:5, height:id==='genderuwo'?38:33, pivot:[0.5,0.98]}]));
const extraSheets = new Map();
const heroSheets = new Map();
const heroIds=['satria','pemburu','dukun'];
const heroRowCuts={satria:[0,173,334,494,650,805,968,1134,1254]};
const heroFootY={satria:[166,155,154,149,148,156,151,113]};
const heroFootX={satria:[98,94,92,86,83,80,74,78]};
const heroPivots={dukun:[0.986,0.970,0.954,0.983,0.970,0.986,0.957,0.829],pemburu:[0.99,0.98,0.97,0.96,0.96,0.96,0.95,0.86]};
const packs = [
  {file:'bestiary-a.webp',cols:6,rows:6,ids:['tuyul','jenglot','penanggalan','mamat','sintren','susuk']},
  {file:'bestiary-b.webp',cols:6,rows:6,ids:['wewe_gombel','keong_emas','sundel_bolong','bujang_ganong','nyai_roro_kidul','batara_kala']},
  {file:'npc.webp',cols:4,rows:6,ids:['empu','kiai','lumbung','kitab','pintujelajah','gema']},
];
for(const pack of packs) pack.ids.forEach((id,row)=>ACTORS[id]={row,cols:pack.cols,rows:pack.rows,height:['tuyul','jenglot'].includes(id)?22:id==='batara_kala'?45:34,pivot:[0.5,0.98],file:pack.file});
function fetchImage(file) {
  if(typeof Image==='undefined')return Promise.resolve(null);
  return new Promise(resolve=>{
    const img=new Image(); let done=false;
    const timer=setTimeout(()=>finish(null),60000);
    function finish(value){if(done)return;done=true;clearTimeout(timer);resolve(value);}
    img.onload=()=>finish(img);img.onerror=()=>finish(null);
    img.src=new URL('../assets/painted/'+file,import.meta.url).href;
  });
}
export async function loadCast() {
  const results=await Promise.all(packs.map(async pack=>{
    const img=await fetchImage(pack.file);if(img)extraSheets.set(pack.file,img);return !!img;
  }));return results.every(Boolean);
}
export const assets={ready:false,error:false,status:'idle',image:null,completed:0,total:9};
export async function loadAllAssets() {
  actorFrameCache.clear();assets.ready=false;assets.error=false;assets.status='loading';assets.completed=0;
  if(typeof Image==='undefined'){assets.ready=true;assets.status='headless';return;}
  const jobs=[
    fetchImage('characters-master.webp').then(img=>{if(img)assets.image=img;return !!img;}),
    ...packs.map(async pack=>{const img=await fetchImage(pack.file);if(img)extraSheets.set(pack.file,img);return !!img;}),
    ...heroIds.map(async id=>{const img=await fetchImage(id+'-directions.webp');if(img)heroSheets.set(id,img);return !!img;}),
    loadEnvironment(),loadProps()
  ];
  const result=await Promise.all(jobs.map(p=>p.then(ok=>{assets.completed++;assets.status=`loading ${assets.completed}/${assets.total}`;return ok;})));
  assets.ready=true;assets.error=result.some(ok=>!ok);assets.status=assets.error?'error':'ready';
}
const actorFrameCache = new Map();
export function drawPainted(ctx,id,state,frame,x,y,flip=false,face=null,size=null) {
  const directional=heroSheets.get(id);
  const a=directional?{...ACTORS[id],cols:8,rows:8}:ACTORS[id]; const sheet=directional|| (a?.file?extraSheets.get(a.file):assets.image); if(!a||!sheet)return false;
  let col=0;
  if(face) {
    const sx=face.x-face.y, sy=face.x+face.y;
    col=sy<0?(sx<0?3:2):(sx<0?1:0);
  } else col=flip?1:0;
  const back=col>=2;
  if(!back && state==='walk' && a.cols===8)col=4+(Math.floor(frame/2)%2);
  if(!back && (state==='attack'||state==='cast') && a.cols>=6)col=frame<3?a.cols-2:a.cols-1;
  let row=a.row;
  if(directional){
    const sx=face?face.x-face.y:1,sy=face?(face.x+face.y)*0.5:1;
    col=face?(Math.round(Math.atan2(-sx,sy)/(Math.PI/4))+8)%8:flip?1:7;
    row=state==='walk'||state==='dash'?1+Math.floor(frame/2)%2:state==='attack'?(frame<2?3:4):state==='cast'?5:state==='hurt'?6:state==='dead'?7:0;
  }
  const mirror=!directional && flip && col>=4;
  const measured=directional && id==='satria'?SATRIA_FRAMES[row][col]:null;
  const sourceX=measured?measured.source[0]:col*sheet.width/a.cols;
  const sw=measured?measured.source[2]:sheet.width/a.cols;
  const cuts=directional?heroRowCuts[id]:null;
  const sourceY=measured?measured.source[1]:cuts?cuts[row]:row*sheet.height/a.rows;
  const sh=measured?measured.source[3]:cuts?cuts[row+1]-cuts[row]:sheet.height/a.rows;
  const dh=(size||a.height)*(cuts?sh/cuts[1]:1), dw=dh*sw/sh;
  ctx.save(); ctx.imageSmoothingEnabled=true;
  if(state==='hurt')ctx.globalAlpha*=0.65;
  if(state==='dead')ctx.globalAlpha*=Math.max(0.1,1-frame/8);
  ctx.translate(x,y); if(mirror)ctx.scale(-1,1);
  const key=`${directional?'directional':'base'}:${id}:${row}:${col}:${dh}`;
  let cached=actorFrameCache.get(key);
  if(!cached){
    cached=document.createElement('canvas');cached.width=Math.ceil(dw*2);cached.height=Math.ceil(dh*2);
    const g=cached.getContext('2d');g.imageSmoothingEnabled=true;
    g.drawImage(sheet,sourceX,sourceY,sw,sh,0,0,cached.width,cached.height);
    actorFrameCache.set(key,cached);
  }
  const bob=state==='walk' && !directional?Math.sin(frame*Math.PI/2)*0.5:0;
  const pivot=measured?measured.pivot[1]/sh:directional?(heroPivots[id]?.[row]??0.97):a.pivot[1];
  const pivotX=measured?measured.pivot[0]/sw:0.5;
  ctx.drawImage(cached,-dw*pivotX,-dh*pivot+bob,dw,dh);
  ctx.restore();return true;
}

const environmentCache=new Map();
let environment=null;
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

let propsSheet=null;
export async function loadProps() {
  const img=await fetchImage('props-skills.webp');if(img)propsSheet=img;return !!img;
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
  if(!propsSheet)return false;
  const row=['satria','pemburu','dukun'].indexOf(cls)+1;
  ctx.drawImage(propsSheet,index*256,row*256,256,256,x,y,size,size);return true;
}
