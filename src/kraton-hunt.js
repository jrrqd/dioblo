import { getLanguage } from './i18n.js';

// Heroes can revisit skipped floors at the Kraton gate. Preserve the one
// known claim on saves made before we tracked each depth independently.
function claimedFloors(char) {
  if(Array.isArray(char.huntFloors))return char.huntFloors;
  return Number.isSafeInteger(char.lastHuntDepth)?[char.lastHuntDepth]:[];
}

// One optional bounty per campaign floor. Pick from the existing population
// so a contract never changes the seeded layout, aggro or combat difficulty.
export function floorHunt(game) {
  const {char,depth,floor}=game;
  if(game.app.practiceId || game.session || floor.kind==='lord' || claimedFloors(char).includes(depth))return null;
  let target=null,best=-1;
  for(const enemy of game.enemies){
    if(enemy.isBoss || enemy.dead)continue;
    const tile=Math.floor(enemy.x)+Math.floor(enemy.y)*floor.w;
    const distance=floor.dist[tile];
    if(distance<8)continue;
    const score=(enemy.isChampion?10000:0)+distance;
    if(score>best){best=score;target=enemy;}
  }
  return target && {target,reward:15+Math.min(40,depth)*5,accepted:false};
}

export function claimHunt(game,enemy) {
  const {hunt,char,depth}=game;
  if(!hunt?.accepted || hunt.target!==enemy || claimedFloors(char).includes(depth) || game.session ||
     game.practice || game.player.dead)return false;
  game.hunt=null;
  char.huntFloors=[...claimedFloors(char),depth];
  delete char.lastHuntDepth;
  char.gold+=hunt.reward;
  game.goldGain={at:game.floorT,value:hunt.reward};
  game.audio.play('treasure');
  game.combatVfx.emit('rise',enemy.x,enemy.y,{radius:1.25,color:'#ffc481',life:.8});
  const en=getLanguage()==='en';
  game.say(en?'Bounty claimed  +'+hunt.reward+' gold':'Buruan tuntas  +'+hunt.reward+' Koin','#ffd18b');
  game.app.persist();
  return true;
}

// A small forked sigil marks the particular target, even in a pack of
// identical creatures. This runs in the shared screen-space overlay.
export function drawHunt(ctx,game) {
  const hunt=game.hunt;
  if(!hunt?.accepted || hunt.target.dead || game.showMap || game.showInv)return;
  const {target}=hunt,cam=game.cam,scale=cam.canvasScale||1;
  const point=cam.project(target.x,target.y,game._scratch);
  const x=240+(point.x-240)*scale,y=135+(point.y-135-36*cam.zoom)*scale;
  if(x<0 || x>480 || y<8 || y>268)return;
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();ctx.moveTo(-5,-5);ctx.lineTo(0,-2);ctx.lineTo(5,-5);
  ctx.lineTo(0,3);ctx.closePath();ctx.lineWidth=1.5;
  ctx.fillStyle='#ff9875';ctx.strokeStyle='#28130f';ctx.stroke();ctx.fill();
  ctx.restore();
}
