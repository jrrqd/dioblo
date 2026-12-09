// Encounter director. A phase change never retargets an attack already in
// progress. Its new score starts after the old recovery window.
import { BOSS_MOVES } from './boss-moves.js';
import { buildPattern } from './boss-patterns.js';

const scores={
  buto_ijo:        [[0,1,2,0,2,1],[0,1,3,2,0,3,1,2]],
  sundel_bolong:   [[0,1],[0,2,3,1,3,2,0]],
  bujang_ganong:   [[0,1,0,1],[0,1,3,2,3,1,2]],
  rangda:          [[0,1,0,1],[0,1,3,2,3,0,2,1]],
  nyai_roro_kidul: [[0,1],[2,0,1,2,1],[3,2,0,3,1,2,0]],
  batara_kala:     [[0,1],[2,1,0,2,0,1],[3,2,0,1,3,2,1,0]],
};

export function bossPhase(enemy) {
  if(enemy.drill)return enemy.drill.minPhase;
  const n=enemy.def.phases;
  // Multiplication avoids rounding the threshold down at exactly 1/3.
  let phase=1;
  while(phase<n && enemy.hp*n<=enemy.maxHp*(n-phase))phase++;
  return phase;
}

export function bossCue(e,kind) {
  const g=e.game;
  g.bossCue={id:e.type,kind,phase:e.phase,at:g.floorT};
  g.audio.boss?.(kind==='victory'?null:e.type,e.phase);
  if(kind==='victory') {
    g.bossCue.x=e.x;g.bossCue.y=e.y;
    // Already-fired volleys cannot kill the victor after the duel is over.
    for(const shot of g.projectiles)if(shot.bossSource===e)shot.dead=true;
    return;
  }
  if(kind==='phase') {
    const signature=BOSS_MOVES[e.type].at(-1);
    const grand=e.phase>=3;
    g.combatVfx.emit('rise',e.x,e.y,{radius:grand?2.6:2.1,color:signature.color,life:.9});
    g.combatVfx.emit('ring',e.x,e.y,{radius:grand?4.2:3.2,color:signature.color,life:.65});
    g.combatVfx.emit('gather',e.x,e.y,{radius:1.8,color:'#fff0c6',life:.7});
    g.fx?.shake?.(grand?4.2:3.0);
    g.audio.play?.('magic');
    e.cd=Math.max(.62,e.cd);
    e.orbit*=-1;
    e.phaseOpener=true;
  }
}

export function updateBossPhase(e) {
  const next=bossPhase(e);
  if(next>e.phase) {
    e.phase=next;
    bossCue(e,'phase');
  }
}

export function prepareBossCast(e,distance) {
  const score=scores[e.type][e.phase-1];
  const moves=BOSS_MOVES[e.type];
  if(e.phaseOpener) {
    // Introduce the new pattern straight away. A staggered boss resumes
    // its score after the interruption rather than looping a finisher.
    const first=e.phase===e.def.phases ? 3 : 2;
    e.castCount=score.indexOf(first);
    e.phaseOpener=false;
  }
  const beat=e.castCount++%score.length;
  let i=score[beat];
  // A close attack must be reachable. At range, close distance with a
  // marked rush or a landing, never an untelegraphed snap to the player.
  if(e.type==='buto_ijo' && i===0 && distance>(e.phase===2?3.25:2.55))i=1;
  if(e.type==='batara_kala' && i===0 && distance>4.1)i=1;
  if(e.type==='sundel_bolong' && i===2 && distance>3.45)i=0;
  const c={
    ...(e.drill || moves[i]),phase:e.phase,boss:true,rage:e.phase>1,
    x:e.x,y:e.y,dx:e.faceX,dy:e.faceY,marks:[],rays:[],zones:[],
  };
  // Phase escalation: enraged guardians strike wider, faster, and harder
  // without altering the advertised windup duration or recovery contract.
  if(c.rage) {
    c.power*=e.phase>=3?1.16:1.08;
    if(c.kind==='stomp')c.radius+=.6;
    if(c.kind==='trample' || c.kind==='maskrush') {c.travel+=.8;c.speed+=1.8;}
    if(c.kind==='volley' || c.kind==='fanfire') {c.count+=2;c.speed+=.55;}
    if(c.kind==='shroud' || c.kind==='flood')c.radius+=e.phase>=3?.95:.55;
    if(c.kind==='undertow')c.radius+=1.2;
    if(c.kind==='jaws' && e.phase>=3)c.radius+=.55;
    if(c.kind==='clock' && e.phase>=3) {c.arms=8;c.width=.54;}
  }
  buildPattern(e,c,distance);
  return c;
}

// During the short interval between recovery and casting, physical lords
// close distance while dancers strafe and casters open a gap. Root holds.
export function repositionBoss(e,dt,speed,distance) {
  if(e.rootT>0) {e.anim='idle';return;}
  const melee=e.type==='buto_ijo'||e.type==='batara_kala';
  const dancer=e.type==='bujang_ganong'||e.type==='sundel_bolong';
  const forward=melee ? (distance>1.25?1:0) : distance<2.15?-.7:distance>4.25?.65:0;
  const side=melee ? 0 : e.orbit*(dancer?1:.65);
  const tempo=e.phase>=3?1.24:e.phase>=2?1.12:1;
  const step=speed*dt*(dancer?1.55:1.2)*tempo;
  const x=e.x,y=e.y;
  e.game.moveEntity(e,(e.faceX*forward-e.faceY*side)*step,(e.faceY*forward+e.faceX*side)*step);
  const blocked=Math.abs(x-e.x)+Math.abs(y-e.y)<step*.15;
  if(blocked && side)e.orbit*=-1;
  e.anim=blocked?'idle':'walk';
}
