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
  if(!e || !(e.chest||e.legs||e.helm||((e.weapon||e.offhand)&&ch.cls!=='pesilat')) || !p.key || typeof document==='undefined')return p;
  let state=looks.get(ch);
  if(!state || state.weapon!==e.weapon || state.offhand!==e.offhand || state.chest!==e.chest || state.legs!==e.legs || state.helm!==e.helm){
    state={weapon:e.weapon,offhand:e.offhand,chest:e.chest,legs:e.legs,helm:e.helm,frames:new Map()};
    looks.set(ch,state);
  }
  let layer=state.frames.get(p.key);
  if(!layer || layer.original!==p.sheet){
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,224/p.sh);
    canvas.width=Math.ceil(p.sw*scale);canvas.height=Math.ceil(p.sh*scale);
    const g=canvas.getContext('2d');
    if(!g?.drawImage)return p;
    g.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,0,0,canvas.width,canvas.height);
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
    layer={original:p.sheet,frame:equipLayer(p,canvas,loadout(p,ch))};
    if(state.frames.size>=MAX_POSE_CACHE){
      const oldest=state.frames.keys().next().value;
      if(oldest!==undefined)state.frames.delete(oldest);
    }
    state.frames.set(p.key,layer);
  }
  return {...p,...layer.frame};
}
