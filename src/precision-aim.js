import { W, H, TILE_W, TILE_H } from './config.js';

// A thumb describes a screen angle, not a world angle. Invert the
// diamond projection before handing the direction to combat or the wire.
export function aimVector(dx,dy) {
  const u=dx/TILE_W,v=dy/TILE_H;
  const length=Math.hypot(u+v,v-u);
  return length ? {x:(u+v)/length,y:(v-u)/length} : null;
}

export function drawAim(ctx,game) {
  const input=game.app.input;
  const aim=input?.manualAim;
  if(!aim || game.player.dead || game.showInv || game.showMap)return;
  const {player,cam}=game;
  const anchor=cam.project(player.x,player.y,game._scratch);
  const scale=cam.canvasScale||1;
  const x=W/2+(anchor.x-W/2)*scale,y=H/2+(anchor.y-H/2)*scale;
  const angle=Math.atan2((aim.x+aim.y)*TILE_H,(aim.x-aim.y)*TILE_W);
  const ready=game.session?player.anim!=='attack':player.attackCd<=0;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  // Leave the hero and enemy warnings visible. A pair of outlined
  // bronze fletchings sits just beyond the footing.
  ctx.beginPath();
  for(const d of [19,25]){
    ctx.moveTo(d,-4);ctx.lineTo(d+5,0);ctx.lineTo(d,4);
  }
  ctx.strokeStyle='#1a120e';ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle=ready?'#fff1ae':'#d5aa6b';ctx.lineWidth=1.25;ctx.stroke();
  ctx.restore();

  const stick=input.aimStick;
  if(!stick?.vector)return;
  ctx.save();
  ctx.translate(stick.x,stick.y);
  ctx.fillStyle='#130e0d72';
  ctx.strokeStyle='#deb275c0';ctx.lineWidth=.85;
  ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle='#efd394';
  ctx.beginPath();ctx.moveTo(11,-3.5);ctx.lineTo(23,0);ctx.lineTo(11,3.5);ctx.lineTo(14,0);ctx.fill();
  ctx.restore();
}
