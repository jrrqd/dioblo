// Named guardian drills can demonstrate one way out of the current tell.
// The hint follows ordinary walking speed and the floor's real collision.
import { MOVE } from './config.js';
import { firstWallFraction } from './collision.js';
import { dangerAt } from './boss-patterns.js';

const directions=Array.from({length:16},(_,i)=>({
  x:Math.cos(i*Math.PI/8),y:Math.sin(i*Math.PI/8),
}));
const routes=new WeakMap();
const shoulders=[-.3,.3];

function walkable(g,p,x,y) {
  const floor=g.floor,dx=x-p.x,dy=y-p.y,length=dx*dx+dy*dy;
  for(const body of g.collisionBodies(p,x,y)){
    const at=length?Math.min(1,Math.max(0,((body.x-p.x)*dx+(body.y-p.y)*dy)/length)):0;
    if((body.x-p.x-at*dx)**2+(body.y-p.y-at*dy)**2<(p.radius+body.radius)**2-1e-10)return false;
  }
  // Sweep a square around the hero. This conservative check also catches
  // a shoulder clipping a corner while the center line stays in open space.
  for(const ox of shoulders)for(const oy of shoulders){
    if(firstWallFraction(floor,p.x+ox,p.y+oy,x+ox,y+oy)!==Infinity)return false;
  }
  return true;
}
function clearOfCast(c,x,y) {
  const margin=.12;
  return !dangerAt(c,x,y) && !dangerAt(c,x+margin,y) && !dangerAt(c,x-margin,y) &&
    !dangerAt(c,x,y+margin) && !dangerAt(c,x,y-margin);
}

export function drillExit(g) {
  const e=g.opponent,p=g.player,c=e?.cast;
  if(!g.drill || e?.state!=='wind' || !c?.boss || c.cancelled || !dangerAt(c,p.x,p.y))return null;
  const reach=e.wind*p.stats.moveSpeed*MOVE.speed;
  if(reach<=0)return null;
  const prior=routes.get(c);
  if(prior?.target){
    const {x,y}=prior.target;
    if(Math.hypot(x-p.x,y-p.y)<=reach && walkable(g,p,x,y))return prior.target;
  }
  // A stationary hero with no route gains no new options as the tell expires.
  if(prior && prior.x===p.x && prior.y===p.y)return null;

  const result={x:p.x,y:p.y,target:null};
  routes.set(c,result);
  // Check near destinations first. Angles include all eight keyboard
  // directions as well as the diagonals available on a thumbstick.
  for(let r=.24;r<=reach;r+=.18)for(const d of directions){
    const x=p.x+d.x*r,y=p.y+d.y*r;
    if(clearOfCast(c,x,y) && walkable(g,p,x,y)){
      result.target={x,y};
      return result.target;
    }
  }
  return null;
}

export function drawDrillExit(ctx,g) {
  const target=drillExit(g);
  if(!target)return;
  const start=g.cam.project(g.player.x,g.player.y),end=g.cam.project(target.x,target.y);
  const dx=end.x-start.x,dy=end.y-start.y;
  ctx.save();
  const zoom=g.cam.zoom;
  ctx.fillStyle='#91e3bf';
  for(const t of [.45,.67]){
    ctx.beginPath();ctx.arc(start.x+dx*t,start.y+dy*t,zoom*.7,0,Math.PI*2);ctx.fill();
  }
  ctx.translate(end.x,end.y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(zoom,zoom);
  // Two little tracks show the destination even if the player cannot
  // distinguish jade from the warm rim of the danger area.
  ctx.fillStyle='#b9f4cf';ctx.strokeStyle='#133b32';ctx.lineWidth=.9;
  for(const [x,y] of [[-1.5,-1.8],[1.5,1.8]]){
    ctx.beginPath();ctx.ellipse(x,y,2.4,1.15,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(x-3,y,.65,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
