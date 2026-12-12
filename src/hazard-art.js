import {W,H} from './config.js';
import {HAZARDS,PERIOD,WARNING,RADIUS,insideHazard,hazardPhase} from './hazards.js';
import {getLanguage,t} from './i18n.js';

const tau=Math.PI*2;
export const extent=10*Math.SQRT2*RADIUS;
const clamp=v=>Math.max(0,Math.min(1,v));
const impactTicks=18;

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

function glow(ctx,x,y,r,inner,outer,opacity){
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,inner);
  gradient.addColorStop(.45,outer+'90');
  gradient.addColorStop(1,outer+'00');
  ctx.fillStyle=gradient;ctx.globalAlpha=opacity;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}

function stroke(ctx,color,width,alpha){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();
}

// Keep every ground pixel within the circleBounds upload in FloorMarks.
export function drawVents(ctx,scene){
  const z=scene.cam.zoom;
  for(const h of scene.visibleVents || []){
    const {color,core}=HAZARDS[h.type],age=hazardPhase(scene,h);
    const charge=clamp(1-(PERIOD-age)/WARNING),burst=clamp(1-age/impactTicks);
    const power=Math.max(charge,burst);
    ctx.save();ctx.translate(h.screen.x,h.screen.y);ctx.scale(z,z*.5);
    ctx.fillStyle='#140e0bba';
    ctx.beginPath();ctx.arc(0,0,extent,0,tau);ctx.fill();
    stroke(ctx,'#180e08',1.6,1);
    stroke(ctx,power?core:'#b99058',.82,power?1:.8);
    glow(ctx,0,0,extent,core,color,.28+.67*power);
    // Carved, split petals light up from the centre. A second dark channel
    // carries the red countdown, distinguishable even against hot lava.
    ctx.beginPath();
    for(let i=0;i<8;i++){
      ctx.rotate(tau/8);
      ctx.moveTo(2,0);ctx.lineTo(6,1.4);ctx.lineTo(8,-1);ctx.lineTo(14,0);
      ctx.moveTo(7,-2);ctx.lineTo(12,-3.6);ctx.lineTo(15,0);ctx.lineTo(12,3.6);ctx.lineTo(7,2);
    }
    stroke(ctx,'#251911',2.1,.85);
    stroke(ctx,color,.62+power*.4,.64+.36*power);
    ctx.beginPath();ctx.arc(0,0,extent-2,0,tau);
    stroke(ctx,'#27170e',2.65,.92);
    if(charge){
      const a=tau*(charge-.25),r=extent-2;
      ctx.beginPath();ctx.arc(0,0,r,-tau/4,a);
      stroke(ctx,'#ff4319',2.65,1);stroke(ctx,'#ffbd65',.6,1);
      glow(ctx,r*Math.cos(a),r*Math.sin(a),3,'#ffffff','#ffb321',1);
    }
    ctx.restore();
  }
}

// Analytic trajectories use simulation ticks only. No particle history to
// rebuild on a late join, and no random values changing while paused.
function motes(ctx,h,age,charge,simple){
  const {color,core}=HAZARDS[h.type],burst=age<impactTicks;
  const count=simple?8:18;
  for(let i=0;i<count;i++){
    const a=i*2.4+h.x,seed=i*17%23/23;
    const u=burst?clamp((age+1.3+seed*.8)/(11+seed*7)):(age*.065+seed)%1;
    const reach=burst?6+(13+seed*9)*(1-(1-u)**2):15-9*u;
    const x=Math.cos(a)*reach,y=Math.sin(a)*reach*.48;
    const lift=burst?4*u*(1-u)*(8+seed*19):u*(3+charge*9);
    const alpha=burst?1-u**3:Math.sin(u*Math.PI)*(.35+.65*charge);
    ctx.beginPath();ctx.moveTo(x,y-lift);
    ctx.lineTo(x*(burst?.8:.89),y-lift+(burst?(1-2*u)*(1+seed*4):1.3));
    stroke(ctx,i%3?color:core,.55+.6*seed,alpha);
  }
}

function fire(ctx,age,simple){
  const u=age/impactTicks,force=(1-u)**2;
  const height=12+22*force+10*Math.sin(u*Math.PI);
  // One shared heat gradient running from the vent lip up to the tips.
  const heat=ctx.createLinearGradient(0,2,0,-height);
  heat.addColorStop(0,'#fff3b6');heat.addColorStop(.16,'#ffb51c');
  heat.addColorStop(.5,'#fa420a');heat.addColorStop(1,'#cc200000');
  ctx.globalCompositeOperation='source-over';
  for(let i=simple?4:7;i>=0;i--){
    const a=i*2.4,dx=Math.sin(a)*12,dy=Math.cos(a)*5;
    const h=height*(1-.045*Math.abs(dx))*(.92+.19*Math.sin(a+age));
    const bend=Math.sin(age*.8+a)*5+dx*.25,w=2.5+force*1.1;
    ctx.beginPath();ctx.moveTo(dx-w,dy);
    ctx.bezierCurveTo(dx-w*1.6,dy-h*.45,dx+bend*1.5,dy-h*.48,dx+bend,dy-h);
    ctx.bezierCurveTo(dx+bend+w,dy-h*.62,dx-w*.3,dy-h*.57,dx+w,dy-h*.72);
    ctx.quadraticCurveTo(dx+w*.45,dy-h*.45,dx+w,dy);
    ctx.quadraticCurveTo(dx,dy+w,dx-w,dy);
    ctx.fillStyle=heat;ctx.globalAlpha=(1-u)*.82;ctx.fill();
  }
  ctx.globalCompositeOperation='lighter';
  glow(ctx,0,-4,17,'#ffe187','#ff4308',force*.51);
}

function spores(ctx,age,simple){
  const u=age/impactTicks,spread=1-(1-u)**3;
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<(simple?5:9);i++){
    const a=i*2.4+u*.8,d=10+spread*(2+i%4);
    const x=d*Math.cos(a),y=d*.5*Math.sin(a)-4-u*(10+i%5*3);
    const r=5+(i%4)+u*6;
    glow(ctx,x,y,r,'#97ae22','#253d0d',.83*(1-u*u));
    ctx.beginPath();ctx.arc(x,y,r*.5,a,a+2.35);
    stroke(ctx,'#dfff75',.65,.48*(1-u));
    ctx.beginPath();ctx.arc(x+1,y-1,r*.16,0,tau);
    stroke(ctx,'#e3ff8b',.7,1-u);
  }
  ctx.globalCompositeOperation='lighter';
  glow(ctx,0,-4,16,'#eafa84','#82c302',.72*(1-u));
}

function storm(ctx,age,simple){
  const energy=clamp(1-age/9);
  if(!energy)return;
  // A single strike decays along its original channel. Forks only move as
  // far as their parent, avoiding rapid full-screen flashes.
  const shift=2*Math.sin(age*1.3);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-2,-6);ctx.lineTo(-5,-10);ctx.lineTo(1,-9);
  ctx.lineTo(-3+shift,-21);ctx.lineTo(5,-19);ctx.lineTo(2,-25);ctx.lineTo(4,-24);ctx.lineTo(1+shift,-32);
  ctx.lineTo(6,-36);ctx.lineTo(3,-45);ctx.lineTo(7,-43);ctx.lineTo(5,-50);
  if(!simple){
    ctx.moveTo(-3+shift,-21);ctx.lineTo(-10,-25);ctx.lineTo(-9,-32);ctx.lineTo(-16,-39);
    ctx.moveTo(5,-19);ctx.lineTo(13,-27);ctx.lineTo(12,-21);ctx.lineTo(19,-25);
  }
  stroke(ctx,'#3969ed',5,energy*.23);stroke(ctx,'#759cff',1.95,energy*.69);
  stroke(ctx,'#ecffff',1.12,energy);
  ctx.beginPath();
  for(let i=0;i<6;i++){
    const a=i*tau/6+age*.04;
    ctx.moveTo(0,0);ctx.lineTo(Math.cos(a+.45)*8,Math.sin(a+.45)*4);
    ctx.lineTo(Math.cos(a-.14)*11,Math.sin(a-.14)*5.5);ctx.lineTo(Math.cos(a)*18,Math.sin(a)*9);
  }
  stroke(ctx,'#91dfff',.82,energy);
}

// Airborne effects use screen space so the warning stays above the hero.
export function drawEruptions(ctx,scene,text){
  const cam=scene.cam,s=cam.canvasScale,z=cam.zoom*s;
  const {lowQuality,reducedMotion}=scene.app.data.settings;
  for(const h of scene.visibleVents || []){
    const age=hazardPhase(scene,h),{core,color,name}=HAZARDS[h.type];
    if(age>=impactTicks && age<PERIOD-WARNING)continue;
    const x=W/2+(h.screen.x-W/2)*s,y=H/2+(h.screen.y-H/2)*s;
    if(age>=PERIOD-WARNING && insideHazard(h,scene.player) && !scene.player.dead){
      const cue=getLanguage()==='en'?'Move!':'Awas!';
      text(ctx,cue+' '+t(name),Math.max(78,Math.min(W-78,x)),Math.max(36,y-42*z),
        '#fff0ad',{size:10,align:'center',weight:'bold'});
    }
    if(reducedMotion)continue;
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);ctx.globalCompositeOperation='lighter';
    const charge=clamp(1-(PERIOD-age)/WARNING);
    if(age<impactTicks){
      const wave=clamp(age/7);
      if(wave<1){
        const r=extent*(.6+.74*wave);
        ctx.beginPath();ctx.ellipse(0,0,r,r*.5,0,0,tau);
        stroke(ctx,color,3,.38*(1-wave));stroke(ctx,core,.95,.85*(1-wave));
      }
      if(h.type==='fire')fire(ctx,age,lowQuality);
      else if(h.type==='spores')spores(ctx,age,lowQuality);
      else storm(ctx,age,lowQuality);
    }else{
      glow(ctx,0,0,15,core,color,.42*charge**2);
    }
    motes(ctx,h,age,charge,lowQuality);
    ctx.restore();
  }
}
