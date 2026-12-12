// The realm resolves single-target hits by distance and line of sight.
// It does not use offline projectile paths or boss patterns. Match the
// server's existing windup event and wind tick without predicting damage.
import { W } from '../config.js';
import { firstWallFraction } from '../collision.js';
import { sightMask } from '../creature-warning.js';

const HZ=20;

export function beginMonsterWarning(game,event){
  if(event.target!==game.session.id || game.own.dead)return;
  const enemy=game.mobs.get(event.actor);
  if(!enemy || enemy.dead || enemy.anim!=='attack')return;
  const atk=enemy.def.attack;
  const ticks=Math.max(3,Math.ceil((atk.windup||.35)*HZ));
  const endTick=event.tick+ticks;
  if(endTick<=game.lastTick)return;
  const {x,y}=event,radius=atk.range+.45;
  enemy.cast={
    online:true,x,y,radius,endTick,windup:ticks/HZ,
    color:enemy.isBoss?'#ff927d':'#ffbe75',
    mask:sightMask(game.floor,x,y,radius),
  };
  enemy.state='wind';
  enemy.wind=(endTick-game.lastTick)/HZ;
  advanceMonsterWarning(game,enemy,0);
  if(enemy.wind>.15){
    const pan=game.cam.project(x,y,game._scratch).x*2/W-1;
    game.audio.creature?.(enemy.type,pan,enemy.wind);
  }
}

export function advanceMonsterWarning(game,enemy,dt){
  const c=enemy.cast;
  // Absorb delayed packets immediately. Never reset a warning's clock
  // when a duplicated or older tick arrives. Stalled streams expire too.
  enemy.wind=Math.min(enemy.wind-dt,(c.endTick-game.lastTick)/HZ);
  if(enemy.dead || game.own.dead || enemy.anim!=='attack' || enemy.wind<=1e-7){
    enemy.state='idle';
    enemy.cast=null;
    enemy.wind=0;
    return;
  }
  if(c.tick===game.lastTick)return;
  c.tick=game.lastTick;
  const p=game.own;
  c.dx=p.x-c.x;c.dy=p.y-c.y;
  c.bearing=Math.atan2(c.dy,c.dx);
  c.distance=Math.hypot(c.dx,c.dy);
  c.exposed=c.distance<=c.radius && firstWallFraction(game.floor,c.x,c.y,p.x,p.y)===Infinity;
}
