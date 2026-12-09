// Camera-local effects shared by the Canvas world and the WebGL composite.
import { TILE_W, W, H } from './config.js';
import { drawSkillIcon } from './painted.js';

const TAU=Math.PI*2, UNIT=TILE_W/Math.SQRT2;
const silatSlots=['gema_telapak','langkah_kabut','cermin_batin','pusar_bayu','gong_langit','strike'];
const point={};

function at(ctx,scene,x,y) {
  const p=scene.cam.project(x,y,point),z=scene.cam.zoom;
  if(p.x < -72*z || p.x > W+72*z || p.y < -50*z || p.y > H+55*z)return false;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(z,z);
  return true;
}

// Sample the painted centre through a smaller aperture so neither the
// inventory frame nor the outer gold rim is projected into the dungeon.
function imprint(ctx,cls,slot,size,alpha) {
  ctx.save();
  ctx.scale(1,.52);
  ctx.beginPath();ctx.arc(0,0,size*.34,0,TAU);ctx.clip();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=alpha;
  drawSkillIcon(ctx,cls,slot,-size*.5,-size*.5,size);
  ctx.restore();
}

function web(ctx,zone,simple) {
  const spokes=simple?6:9,tiers=simple?2:4;
  const radius=zone.r*UNIT;
  ctx.scale(1,.5);
  ctx.globalAlpha=.85*Math.min(1,zone.t*3);
  ctx.lineWidth=.85;
  ctx.strokeStyle='#d6c69e';
  ctx.beginPath();
  for(let i=0;i<spokes;i++){
    const a=i*TAU/spokes+.18,b=a+TAU/spokes,m=(a+b)/2;
    ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius);
    for(let j=1;j<=tiers;j++) {
      const r=radius*j/tiers;
      ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);
      ctx.quadraticCurveTo(Math.cos(m)*r*.70,Math.sin(m)*r*.70,Math.cos(b)*r,Math.sin(b)*r);
    }
  }
  ctx.stroke();
}

function decoy(ctx,d,steady) {
  ctx.globalAlpha=Math.min(1,d.t*2)*.87;
  ctx.lineWidth=.8;ctx.strokeStyle='#e2c17b';
  ctx.fillStyle='#96b95a';
  const t=steady?1:d.t;
  for(let i=0;i<5;i++){
    const a=i*2.4+t*1.85,x=Math.cos(a)*9,y=-5-i*4+Math.sin(a)*3;
    ctx.beginPath();ctx.moveTo(x-3.1,y+1.8);
    ctx.quadraticCurveTo(x-1.5,y-2.3,x+3.1,y-1.8);
    ctx.quadraticCurveTo(x+1.8,y+2,x-3.1,y+1.8);ctx.fill();ctx.stroke();
  }
}

function arrow(ctx,s,steady) {
  ctx.translate(0,-9);ctx.rotate(Math.atan2((s.dx+s.dy)*.5,s.dx-s.dy));
  const venom=s.kind==='poison',wind=s.pierce&&s.knockback>0;
  ctx.lineWidth=venom?1.15:.85;
  ctx.strokeStyle=venom?'#b6ee74':wind?'#cbefdf':'#dac180';
  ctx.globalAlpha=wind?.9:.7;
  const t=steady?0:s.t;
  ctx.beginPath();
  if(venom) {
    ctx.moveTo(-14,Math.sin(t*19)*2.4);
    ctx.bezierCurveTo(-11,-5,-8,5,-4,0);ctx.quadraticCurveTo(-1,-3,3,0);
  }else if(wind) {
    for(const sign of [-1,1]) {
      ctx.moveTo(-21,sign*4);ctx.quadraticCurveTo(-13,sign*.5,-5,sign*2);
      ctx.quadraticCurveTo(-1,sign*3,4,0);
    }
  }else {
    ctx.moveTo(-10,-2.1);ctx.lineTo(-5,0);ctx.lineTo(-10,2.1);
  }
  ctx.stroke();
}

export function drawForestCasts(ctx,scene) {
  const cls=scene.char.cls;
  if(cls!=='pemburu' && cls!=='pesilat')return;
  const settings=scene.app.data.settings,steady=settings.reducedMotion;
  if(cls==='pesilat') {
    for(const e of scene.combatVfx.events) {
      if(e.kind!=='pesilat')continue;
      const slot=silatSlots.indexOf(e.move);
      if(slot<0 || (e.move==='strike' && (!e.hit || e.stage!==4)))continue;
      const anchor=e.follow||e,age=e.t/e.life;
      if(!at(ctx,scene,anchor.x,anchor.y))continue;
      imprint(ctx,cls,slot,Math.min(51,16+e.radius*5),(steady?.32:.63)*(1-age));
      ctx.restore();
    }
    return;
  }
  for(const s of scene.projectiles){
    if(s.dead || s.delay>0 || s.owner!=='player'||s.form!=='dart'||!at(ctx,scene,s.x,s.y))continue;
    arrow(ctx,s,steady);ctx.restore();
  }
  for(const z of scene.zones){
    if(z.kind!=='snare'||!at(ctx,scene,z.x,z.y))continue;
    imprint(ctx,cls,2,28,.63*Math.min(1,z.t*2));
    web(ctx,z,steady||settings.lowQuality);ctx.restore();
  }
  for(const d of scene.decoys) {
    if(!at(ctx,scene,d.x,d.y))continue;
    imprint(ctx,cls,1,21,.56*Math.min(1,d.t*2));decoy(ctx,d,steady);ctx.restore();
  }
  for(const a of scene.allies) {
    if(a.kind!=='kera')continue;
    const age=a.dur-a.t;
    if(age>.64 || !at(ctx,scene,a.x,a.y))continue;
    imprint(ctx,cls,4,29,.73*(1-age/.64));ctx.restore();
  }
}
