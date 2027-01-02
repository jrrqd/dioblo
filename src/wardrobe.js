import {warmPesilat,pesilatReady,pesilatPose,fitPesilat} from './pesilat-gear.js';
import {warmDukun,dukunReady,dukunPose,fitDukun} from './dukun-gear.js';
import {warmSatria,satriaReady,satriaPose,fitSatria} from './satria-gear.js';
import {rimbaReady,warmRimba} from './rimba.js';
import {replacesBow,attackGrip,cleanHunterBase} from './hunter-weapon-base.js';
import {hunterSockets,fitHunter,alignRearGrip} from './hunter-sockets.js';
import {loadout,equipLayer} from './held-gear.js';
// Composite in pose space, before the Canvas mirror or WebGL billboard.
// Each character owns only the current loadout, bounded for mobile memory.
const MAX_POSE_CACHE=48;
const looks=new WeakMap();
const colors={putih:'#89a4b8',biru:'#4895ed',kuning:'#efb34c',merah:'#ec4931'};
const sets={baju_gelap:'#9b3051',baju_rimba:'#319768',sandal_rimba:'#478551'};
function dye(item){return sets[item.base]||colors[item.rarity]||colors.putih;}

export function dress(p,ch){
  const e=ch?.equipped;
  const hunter=ch?.cls==='pemburu';
  const knight=ch?.cls==='satria',mage=ch?.cls==='dukun',silat=ch?.cls==='pesilat';
  const fitted=hunter||knight||mage||silat;
  if(!e || !(fitted&&(e.ring||e.amulet)||e.chest||e.legs||e.helm||((e.weapon||e.offhand)&&ch.cls!=='pesilat')) || !p.key || typeof document==='undefined')return p;
  if(hunter&&!rimbaReady())warmRimba();
  if(knight&&!satriaReady())warmSatria();
  if(mage&&!dukunReady())warmDukun();
  if(silat&&!pesilatReady())warmPesilat();
  let state=looks.get(ch);
  if(!state || (silat&&state.silat!==pesilatReady()) || (mage&&state.dukun!==dukunReady()) || (knight&&state.satria!==satriaReady()) || (hunter&&state.rimba!==rimbaReady()) || state.weapon!==e.weapon || state.offhand!==e.offhand || state.chest!==e.chest || state.legs!==e.legs || state.helm!==e.helm || fitted&&(state.ring!==e.ring || state.amulet!==e.amulet)){
    state={silat:pesilatReady(),dukun:dukunReady(),satria:satriaReady(),rimba:rimbaReady(),ring:e.ring,amulet:e.amulet,weapon:e.weapon,offhand:e.offhand,chest:e.chest,legs:e.legs,helm:e.helm,frames:new Map()};
    looks.set(ch,state);
  }
  // Death shares an evade painting but has a relaxed grip, not dash momentum.
  const fallen=fitted&&p.motion===false&&p.key.startsWith('evade-');
  const cacheKey=fallen?p.key+':fallen':p.key;
  let layer=state.frames.get(cacheKey);
  if(!layer || layer.original!==p.sheet){
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,224/p.sh);
    canvas.width=Math.ceil(p.sw*scale);canvas.height=Math.ceil(p.sh*scale);
    const g=canvas.getContext('2d');
    if(!g?.drawImage)return p;
    const sockets=hunter?hunterSockets(p,ch):null;
    const clean=hunter&&replacesBow(ch);
    if(clean&&sockets.set==='battle')attackGrip(sockets,ch,p);
    const pose=clean?alignRearGrip(sockets,p):p;
    g.save();
    if(pose!==p){g.translate(canvas.width,0);g.scale(-1,1)}
    g.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,0,0,canvas.width,canvas.height);
    if(clean)cleanHunterBase(g,canvas,p,ch,sockets);
    g.restore();
    if(sockets)sockets.fallen=fallen;
    const stance=silat&&pesilatReady()?pesilatPose(p,ch):mage?dukunPose(p,ch):knight?satriaPose(p,ch):null;
    const parts=loadout(pose,ch,sockets||stance);
    if(sockets||stance){
      const unit=canvas.height*.4/p.dh;
      g.translate(canvas.width*pose.pivotX,canvas.height*pose.pivot);
      g.scale(unit,unit);
      if(silat)fitPesilat(g,stance,e);
      else if(mage&&dukunReady())fitDukun(g,stance,e);
      else if(mage){g.resetTransform();fitLegacy(g,p,canvas,e)}
      else if(stance)fitSatria(g,stance,e);
      else fitHunter(g,sockets,e,dye,parts.at(-1));
    }else fitLegacy(g,p,canvas,e);
    layer={original:p.sheet,frame:equipLayer(pose,canvas,parts)};
    if(state.frames.size>=MAX_POSE_CACHE){
      const oldest=state.frames.keys().next().value;
      if(oldest!==undefined)state.frames.delete(oldest);
    }
    state.frames.set(cacheKey,layer);
  }
  return {...p,...layer.frame};
}

function fitLegacy(g,p,canvas,e){
  // Anchor at the same hip and ground contact as the motion renderer.
  const unit=canvas.height*32/p.dh/100;
  g.translate(canvas.width*p.pivotX,canvas.height*p.pivot-100*unit);
  g.scale(unit,unit);
  // The painted torso turns edge-on in profile.
  const row=p.index==null?0:Math.floor(p.index/5);
  g.scale([1,.88,.72,.88,1][row]||1,1);
  g.globalCompositeOperation='source-atop';
  function panel(item,top,bottom,half,depth){
    const c=dye(item);
    const metal=g.createLinearGradient(-half,0,half,0);
    for(const [u,col] of [[0,'#141725'],[.18,c],[.28,'#f8dfad'],[.39,c],[.62,c],[.85,'#20202a'],[1,c]])metal.addColorStop(u,col);
    g.beginPath();
    g.moveTo(-half,top);g.lineTo(0,top+depth);g.lineTo(half,top);
    g.lineTo(half*.79,bottom);g.lineTo(0,bottom+depth);g.lineTo(-half*.79,bottom);g.closePath();
    g.fillStyle=metal;g.globalAlpha=.38;g.fill();
    g.save();g.clip();
    const step=4.5;
    for(let y=top;y<bottom;y+=step){
      g.beginPath();
      g.moveTo(-half,y);g.quadraticCurveTo(0,y+depth*1.6,half,y);
      g.lineWidth=1.4;g.strokeStyle='#120e0c';g.globalAlpha=.48;g.stroke();
      g.translate(0,-.6);g.lineWidth=.5;g.strokeStyle='#ffd78c';g.stroke();g.translate(0,.6);
      for(let x=-half+2;x<half;x+=3.8){
        const v=y+.8*depth*(1-x*x/(half*half));
        g.fillStyle='#221821';g.fillRect(x,v,.65,step);
        g.fillStyle='#ffe1a2';g.fillRect(x+1.4,v+1.2,.85,.85);
      }
    }
    g.restore();
  }
  if(e.legs)panel(e.legs,e.legs.base==='celana'?58:88,94,16,2);
  if(e.chest){
    panel(e.chest,25,48,15,5);
    for(const side of [-1,1]){
      g.save();g.translate(side*14,23);g.rotate(side*.32);
      panel(e.chest,0,9,6,1.5);g.restore();
    }
  }
  if(e.helm)panel(e.helm,2,9,8,1.8);
}
