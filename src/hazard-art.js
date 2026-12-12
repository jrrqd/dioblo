import {W,H} from './config.js';
import {HAZARDS,PERIOD,WARNING,RADIUS,insideHazard,hazardPhase} from './hazards.js';
import {getLanguage,t} from './i18n.js';

const tau=Math.PI*2;
export const extent=10*Math.SQRT2*RADIUS;

// Project once per painter. Keep offscreen vents out of the decal upload.
export function visibleVents(scene){
  const out=scene.visibleVents ||= [];
  out.length=0;
  const r=extent*scene.cam.zoom+4;
  for(const h of scene.hazards || []){
    const p=scene.cam.project(h.x,h.y,h.screen ||= {});
    if(p.x>=-r && p.x<=W+r && p.y>=-r && p.y<=H+r+35)out.push(h);
  }
  return out;
}

export function drawVents(ctx,scene){
  const z=scene.cam.zoom;
  for(const h of scene.visibleVents || []){
    const {color,core}=HAZARDS[h.type],age=hazardPhase(scene,h);
    const charge=Math.max(0,1-(PERIOD-age)/WARNING),burst=Math.max(0,1-age/10);
    ctx.save();
    ctx.translate(h.screen.x,h.screen.y);
    ctx.scale(z,z*.5);
    ctx.fillStyle='#160d0aaf';
    ctx.beginPath();ctx.arc(0,0,extent,0,tau);ctx.fill();
    ctx.fillStyle=color;ctx.globalAlpha=.10+.35*charge+.66*burst;
    ctx.beginPath();ctx.arc(0,0,extent,0,tau);ctx.fill();
    ctx.strokeStyle=charge || burst?core:color;
    ctx.globalAlpha=charge || burst?1:.65;
    ctx.lineWidth=charge?1.3:.8;
    ctx.stroke();
    // A split stone seal with eight broken seams, pointing inward as it arms.
    for(let i=0;i<8;i++){
      ctx.rotate(tau/8);
      ctx.beginPath();ctx.moveTo(1,0);ctx.lineTo(6,1.8);ctx.lineTo(8,-1);
      ctx.lineTo(i%2?10:14,0);ctx.stroke();
      ctx.beginPath();ctx.moveTo(extent,-2);ctx.lineTo(extent-2-charge*5,0);
      ctx.lineTo(extent,2);ctx.fill();
    }
    if(charge){
      ctx.strokeStyle='#ff4e28';ctx.lineWidth=2.8;
      ctx.beginPath();ctx.arc(0,0,extent-2,-tau/4,tau*(charge-.25));ctx.stroke();
    }
    ctx.restore();
  }
}

// Above the masonry, in screen space, so a hero standing on the vent can
// still read the warning when their sprite covers the centre of the seal.
export function drawEruptions(ctx,scene,text){
  const cam=scene.cam,s=cam.canvasScale,z=cam.zoom*s;
  for(const h of scene.visibleVents || []){
    const age=hazardPhase(scene,h),{core,color,name}=HAZARDS[h.type];
    if(age>=10 && age<PERIOD-WARNING)continue;
    const x=W/2+(h.screen.x-W/2)*s,y=H/2+(h.screen.y-H/2)*s;
    if(age>=PERIOD-WARNING && insideHazard(h,scene.player) && !scene.player.dead){
      const cue=getLanguage()==='en'?'Move!':'Awas!';
      text(ctx,cue+' '+t(name),Math.max(78,Math.min(W-78,x)),Math.max(36,y-42*z),
        '#fff0ad',{size:10,align:'center',weight:'bold'});
    }
    if(scene.app.data.settings.reducedMotion)continue;
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);
    const burst=age<10,life=burst?1-age/10:(age-PERIOD+WARNING)/WARNING;
    ctx.globalAlpha=burst?life:.35+.6*life;
    ctx.globalCompositeOperation='lighter';
    if(burst && h.type==='storm'){
      ctx.strokeStyle=core;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-6,-15);ctx.lineTo(2,-12);ctx.lineTo(-4,-36);ctx.stroke();
    }
    for(let i=0;i<12;i++){
      const a=i*2.4,d=5+i%4*3,k=burst?1-life:(age/23+i*.37)%1;
      const px=Math.sin(a)*d,py=Math.cos(a)*d*.5-k*(burst?19:7);
      ctx.fillStyle=i%3?color:core;
      ctx.beginPath();
      if(h.type==='fire' && burst){
        ctx.moveTo(px-2,py);ctx.lineTo(px+1,py-13*life);ctx.lineTo(px+2,py);
      }else ctx.arc(px,py,burst?1.1+i%3*.55:.8,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }
}
