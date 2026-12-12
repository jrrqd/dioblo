// Floor coordinates are measured from the attack origin. Keep the footprint
// fixed through the tell. The inward marks and brighter rim show time left.
import {sceneryHit} from './fractures.js';
import { firstWallFraction } from './collision.js';
import { PROJECTILE_RADIUS, HERO_CONTACT } from './entities/projectile.js';

const TAU=Math.PI*2;
const INK='#280f1a', IVORY='#fff2c5';

// Stop the centre line at the first closed grid edge, including diagonal
// cracks. A blocked ray still has a short, rounded contact area at its tip.
export function warningRay(floor,x,y,angle,range){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const wall=firstWallFraction(floor,x,y,x+dx*range,y+dy*range);
  const cover=sceneryHit(floor,x,y,dx*range,dy*range,wall);
  return {dx,dy,angle,reach:range*Math.min(1,cover?.at??wall),width:PROJECTILE_RADIUS+HERO_CONTACT};
}

// The online simulation tests line of sight to a single target at release.
// Construct this inexpensive radial clip once, never in the frame loop.
export function sightMask(floor,x,y,radius){
  const count=48,limit=(radius+.25)/Math.cos(Math.PI/count);
  let points=null;
  for(let i=0;i<count;i++){
    const a=i*TAU/count,dx=Math.cos(a)*limit,dy=Math.sin(a)*limit;
    const fraction=firstWallFraction(floor,x,y,x+dx,y+dy);
    if(fraction<1 && !points){
      points=new Float32Array(count*2);
      for(let j=0;j<i;j++){
        points[j*2]=Math.cos(j*TAU/count)*limit;
        points[j*2+1]=Math.sin(j*TAU/count)*limit;
      }
    }
    if(points){
      points[i*2]=dx*Math.min(fraction,1);
      points[i*2+1]=dy*Math.min(fraction,1);
    }
  }
  return points;
}

function ink(ctx,color,scale,opacity,shadow=.34){
  ctx.fillStyle='#2c0e1b';ctx.globalAlpha=shadow;ctx.fill();
  ctx.fillStyle=color;ctx.globalAlpha=opacity;ctx.fill();
  ctx.strokeStyle=INK;ctx.globalAlpha=.93;ctx.lineWidth=3.8/scale;ctx.stroke();
  ctx.strokeStyle=color;ctx.globalAlpha=1;ctx.lineWidth=1.65/scale;ctx.stroke();
}

function lane(ctx,angle,length,width,u,scale,color,steady){
  ctx.save();ctx.rotate(angle);
  ctx.beginPath();ctx.arc(0,0,width,Math.PI*.5,Math.PI*1.5);
  ctx.arc(length,0,width,-Math.PI*.5,Math.PI*.5);ctx.closePath();
  ink(ctx,color,scale,.08+.08*u);
  // An approaching chevron identifies the release direction even in
  // overlapping fans. Narrow paths have just one arrow.
  const n=Math.max(1,Math.ceil(length/2.2));
  ctx.beginPath();
  for(let i=0;i<n;i++){
    const x=(i+(steady?.65:u))*length/n;
    ctx.moveTo(x-.24,-.47*width);ctx.lineTo(x,0);ctx.lineTo(x-.24,.47*width);
  }
  ctx.strokeStyle=INK;ctx.lineWidth=3.3/scale;ctx.stroke();
  ctx.strokeStyle=IVORY;ctx.lineWidth=1.5/scale;ctx.stroke();
  ctx.restore();
}

function countdown(ctx,x,y,r,u,scale){
  ctx.beginPath();ctx.arc(x,y,r,-Math.PI*.75,-Math.PI*.75+TAU*u);
  ctx.strokeStyle=INK;ctx.globalAlpha=.9;ctx.lineWidth=3.8/scale;ctx.stroke();
  ctx.strokeStyle=IVORY;ctx.globalAlpha=1;ctx.lineWidth=2.1/scale;ctx.stroke();
}

function impact(ctx,c,x,y,u,scale,color,steady){
  const r=c.radius;
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  if(c.inner){ctx.moveTo(x+c.inner,y);ctx.arc(x,y,c.inner,0,TAU,true);}
  ink(ctx,color,scale,.10+.12*u);
  countdown(ctx,x,y,r,u,scale);
  if(c.inner){
    ctx.beginPath();ctx.arc(x,y,c.inner,0,TAU);
    ctx.strokeStyle='#92edd3';ctx.lineWidth=1.8/scale;ctx.stroke();
    return;
  }
  // Short inward fangs distinguish contact and drain from a ground burst.
  const d=r*(steady?.48:.23+.49*(1-u));
  const span=c.origin?.22:.13;
  ctx.beginPath();
  for(let i=0;i<4;i++){
    const dx=i%2===0?i===0?1:-1:0,dy=i%2?i===1?1:-1:0;
    const a=x+dx*d,b=y+dy*d;
    ctx.moveTo(a+dx*span-dy*.13,b+dy*span+dx*.13);
    ctx.lineTo(a,b);
    ctx.lineTo(a+dx*span+dy*.13,b+dy*span-dx*.13);
  }
  ctx.lineWidth=1.25/scale;ctx.stroke();
}

function targeted(ctx,c,u,scale,color){
  // Only this client is being targeted. The enemy stays put, but the
  // player can break sight or leave the range ring before its rim closes.
  if(c.mask){
    ctx.beginPath();ctx.moveTo(c.mask[0],c.mask[1]);
    for(let i=2;i<c.mask.length;i+=2)ctx.lineTo(c.mask[i],c.mask[i+1]);
    ctx.closePath();ctx.save();ctx.clip();
  }
  ctx.beginPath();ctx.arc(0,0,c.radius,0,TAU);
  ink(ctx,color,scale,c.exposed?.075+.065*u:.025,.11);
  countdown(ctx,0,0,c.radius,u,scale);
  // Keep the precise line check legible even through a very narrow gap.
  if(c.mask)ctx.restore();
  if(!c.exposed)return;
  ctx.save();ctx.rotate(c.bearing);
  const reach=Math.max(0,c.distance-.48);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(reach,0);
  ctx.moveTo(reach-.25,-.18);ctx.lineTo(reach,0);ctx.lineTo(reach-.25,.18);
  ctx.strokeStyle=INK;ctx.lineWidth=3.4/scale;ctx.stroke();
  ctx.strokeStyle=IVORY;ctx.lineWidth=1.6/scale;ctx.stroke();
  ctx.restore();
}

export function drawCreatureWarning(ctx,cam,e,u,scratch){
  const c=e.cast,moving=e.state==='charge';
  const start=moving?e:c,origin=cam.project(start.x,start.y,scratch);
  const scale=cam.zoom*Math.SQRT2*10;
  const steady=e.game.app?.data?.settings?.reducedMotion;
  const color=e.wind<=.15?IVORY:c.color;
  ctx.save();
  ctx.translate(origin.x,origin.y);ctx.scale(scale,scale*.5);ctx.rotate(Math.PI/4);
  ctx.lineJoin=ctx.lineCap='round';
  if(c.online)targeted(ctx,c,u,scale,color);
  else if(c.width)lane(ctx,Math.atan2(c.dy,c.dx),c.length-c.at,c.width,u,scale,color,steady);
  else if(c.count){
    for(const ray of c.rays)lane(ctx,ray.angle,ray.reach,ray.width,u,scale,color,steady);
  }else{
    for(const mark of c.marks)impact(ctx,c,mark.x-c.x,mark.y-c.y,u,scale,color,steady);
  }
  if(!moving && (c.width || c.count || c.online))countdown(ctx,0,0,.72,u,scale);
  ctx.restore();
}
