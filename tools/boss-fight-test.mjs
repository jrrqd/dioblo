// Deterministic encounter contract. No snapshots of implementation state
// substitute for releasing the live casts and checking the resulting damage.
import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {BOSS_MOVES,RECOVERY_BONUS}=await import('../src/boss-moves.js');
const {bossPhase,prepareBossCast}=await import('../src/boss-fight.js');
const {dangerAt,visibleAt}=await import('../src/boss-patterns.js');
const {drawBossWarning}=await import('../src/boss-warning.js');
const {FLOOR,WALL,mulberry32}=await import('../src/dungeon.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {MOVE}=await import('../src/config.js');
Math.random=mulberry32(0x9a71);
app.character=makeCharacter('satria','Uji');
app.goNow('game',{depth:5,seed:6});
const g=app.scene,p=g.player;
const dt=1/60, TAU=2*Math.PI;
const ctx=document.createElement('canvas').getContext('2d');
const ids=Object.keys(BOSS_MOVES);
assert.deepEqual(ids.sort(),Object.keys(MONSTERS).filter(k=>MONSTERS[k].boss).sort());
g.floor={w:31,h:31,tiles:new Uint8Array(31**2).fill(FLOOR)};
g.audio.play=()=>{};
g.audio.creature=()=>{};
g.audio.boss=()=>{};

function arena(id,phase=1,range=2) {
  g.floor.tiles.fill(FLOOR);
  g.projectiles.length=0;
  g.combatVfx.reset();
  g.bossCue=null;
  const e=new Enemy(g,{type:id,x:15,y:15,lord:true});
  e.cd=0;
  e.phase=phase;
  e.hp=Math.floor(e.maxHp*(1-(phase-1)/e.def.phases));
  e.faceX=1;e.faceY=0;
  g.enemies=[e];
  p.x=e.x+range;p.y=e.y;
  p.iframes=0;p.dead=false;p.hp=p.stats.maxHp;
  return e;
}

function enter(id,move,range=2) {
  const e=arena(id,move.minPhase,range);
  e.update(dt);
  assert.equal(g.bossCue.kind,'intro');
  // Find the first occurrence using the real score. No synthetic geometry.
  let turn=0;
  while(turn<12) {
    e.castCount=turn;
    if(prepareBossCast(e,range).kind===move.kind)break;
    turn++;
  }
  assert.ok(turn<12,move.kind+' is never cast');
  e.castCount=turn;
  e.update(dt);
  assert.equal(e.state,'wind');
  assert.equal(e.cast.kind,move.kind);
  assert.equal(e.wind,move.windup);
  assert.ok(e.cast.zones.length);
  g.drawTelegraphs(ctx);
  return e;
}

function release(e) {
  const c=e.cast;
  for(let i=0;i<180 && (e.state==='wind'||e.state==='charge');i++)e.update(dt);
  assert.equal(e.state,'attack',c.kind);
  assert.equal(e.recovery,c.recovery);
  for(let i=0;i<120;i++)for(const shot of g.projectiles)if(!shot.dead)shot.update(dt);
  g.drawTelegraphs(ctx);
  return p.hp<p.stats.maxHp;
}

// Independently flatten the public Canvas paths emitted for a warning and
// compare their nonzero winding rule to the collision queries at sample points.
function warningPaths(e) {
  let paths,clip,danger;
  const trace={...ctx,
    beginPath(){paths=[];},
    moveTo(x,y){paths.push([[x,y]]);},
    lineTo(x,y){paths.at(-1).push([x,y]);},
    arc(x,y,r,from,to,reverse=false) {
      const span=reverse?-TAU:to-from;
      const n=Math.ceil(Math.abs(span)*48);
      for(let j=0;j<=n;j++) {
        const a=from+span*j/n;
        paths.at(-1)?.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);
      }
    },
    clip(){clip=paths;},
    fill(){danger ||= paths;},
  };
  drawBossWarning(trace,g.cam,e,.4,{});
  return {clip,danger};
}
function inside(paths,x,y) {
  let winding=0;
  for(const polygon of paths) {
    let [ax,ay]=polygon.at(-1);
    for(const [bx,by] of polygon) {
      if(((ay<=y&&by>y)||(by<=y&&ay>y)) && x<ax+(bx-ax)*(y-ay)/(by-ay))winding+=by>ay?1:-1;
      ax=bx;ay=by;
    }
  }
  return !!winding;
}

let casts=0,samples=0,escapes=0;
const kinds=new Set();
for(const id of ids) {
  const moves=BOSS_MOVES[id];
  assert.equal(moves.filter(m=>m.finisher).length,1);
  assert.equal(moves.at(-1).minPhase,MONSTERS[id].phases);
  for(const move of moves) {
    assert.ok(!kinds.has(move.kind),'duplicate kind');
    kinds.add(move.kind);
    for(const prop of ['name','nameEn','hint','hintEn'])assert.ok(move[prop]?.trim());
    const e=enter(id,move),c=e.cast;
    const {clip,danger}=warningPaths(e);
    const start={x:p.x,y:p.y};
    let damagePoint=null,safePoint=null;
    for(let i=0;i<480;i++) {
      const x=e.x+Math.random()*14-7,y=e.y+Math.random()*14-7;
      const shown=inside(clip,x,y)&&inside(danger,x,y);
      const hit=dangerAt(c,x,y);
      // Flattening a circular arc introduces < .001 tile radial error.
      if(shown!==hit)assert.ok([-.001,.001].some(d=>dangerAt(c,x+d,y+d)===shown||dangerAt(c,x-d,y+d)===shown),
        move.kind+' invisible or misleading hit at '+x+','+y);
      samples++;
      if(shown && !damagePoint && c.shape!=='fan'&&c.shape!=='rush')damagePoint={x,y};
      if(!shown && !safePoint)safePoint={x,y};
    }
    if(!damagePoint)damagePoint=start;
    assert.ok(dangerAt(c,damagePoint.x,damagePoint.y),move.kind);
    const prior=e.hp;
    Object.assign(p,damagePoint);
    assert.ok(release(e),move.kind+' should damage a marked point');
    if(c.drain)assert.ok(e.hp>prior,move.kind+' should drain');
    const normal=10000/(100+e.armor);
    assert.equal(e.effectiveDmg(100,'physical'),Math.round(normal*(1+RECOVERY_BONUS)));
    const ticks=Math.floor(c.recovery*60)-1;
    for(let t=0;t<ticks;t++)e.update(dt);
    assert.equal(e.state,'attack',move.kind+' shortened recovery');
    for(let t=0;t<3;t++)e.update(dt);
    assert.equal(e.state,'chase');
    assert.equal(e.effectiveDmg(100,'physical'),Math.round(normal));
    const other=enter(id,move);
    Object.assign(p,safePoint);
    assert.equal(release(other),false,move.kind+' hit outside its warning');
    const invulnerable=enter(id,move);
    Object.assign(p,damagePoint);p.iframes=999;
    const hp=invulnerable.hp;
    assert.equal(release(invulnerable),false,move.kind+' ignored invulnerability');
    assert.equal(invulnerable.hp,hp,'healing from a dodge');
    const interrupted=enter(id,move);
    interrupted.damage(1,{kind:'physical',knockback:.3,kx:1,ky:0});
    assert.equal(interrupted.cast,null);
    assert.equal(interrupted.state,'chase');
    casts++;
  }

  for(let phase=1;phase<=MONSTERS[id].phases;phase++) {
    const e=arena(id,phase);
    assert.equal(bossPhase(e),phase);
    const seen=new Set();
    for(let t=0;t<12;t++) {
      const c=prepareBossCast(e,2);
      assert.ok(c.minPhase<=phase,id+' used '+c.kind+' too early');
      seen.add(c.kind);
    }
    for(const move of moves.filter(m=>m.minPhase<=phase))assert.ok(seen.has(move.kind),move.kind);
    // A regular walking character can reach an unmarked point, even after
    // a reaction delay. No dash, speed buffs or instant direction reversal.
    for(const range of [.35,1,2.25,3.35,e.def.attack.range]) {
      const b=arena(id,phase,range);
      for(let t=0;t<8;t++) {
        const c=prepareBossCast(b,range);
        let clear=!dangerAt(c,p.x,p.y);
        const step=(c.windup-.2)*MOVE.speed*.95;
        for(let i=0;i<48&&!clear;i++) {
          const a=i*TAU/48;
          for(let d=.15;d<step;d+=.15) {
            if(!dangerAt(c,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d)){clear=true;break;}
          }
        }
        assert.ok(clear,c.kind+' leaves no escape from '+range);
        escapes++;
      }
    }
  }
  // Crossing a threshold mid-cast cannot redirect the warning or remove
  // the reward window. A new phase opens only after recovery, even on heal.
  const e=arena(id);
  e.update(dt);e.update(dt);
  const old=e.cast;
  for(let next=2;next<=e.def.phases;next++) {
    e.hp=Math.floor(e.maxHp*(1-(next-1)/e.def.phases));
    const original=e.cast;
    e.update(dt);assert.equal(e.cast,original);
    p.iframes=999;
    for(let i=0;i<400 && e.phase<next;i++)e.update(dt);
    assert.equal(e.phase,next);
    assert.equal(g.bossCue.kind,'phase');
    assert.equal(g.bossCue.phase,next);
    e.hp=e.maxHp;
    e.update(dt);assert.equal(e.phase,next);
    for(let i=0;i<100 && e.state!=='wind';i++)e.update(dt);
    assert.equal(e.state,'wind');assert.notEqual(e.cast,old);
    assert.equal(e.cast.minPhase,next);
    if(next===e.def.phases)assert.ok(e.cast.finisher);
  }
  e.damage(1e6);
  assert.equal(g.bossCue.kind,'victory');assert.equal(g.bossCue.id,id);
  assert.equal(g.projectiles.some(s=>s.bossSource===e&&!s.dead),false);
}

// A stone barrier must crop the visible shape and block damage. The charge
// also keeps its entire collision body on the near side of a one-tile wall.
for(const [id,kind] of [['buto_ijo','trample'],['batara_kala','jaws'],['nyai_roro_kidul','undertow']]) {
  const e=arena(id,1,1.1);
  for(let y=0;y<31;y++)g.floor.tiles[y*31+17]=WALL;
  e.castCount=kind==='trample'?1:0;
  e.update(dt);e.update(dt);
  assert.equal(e.cast.kind,kind);
  p.x=18.25;
  assert.equal(visibleAt(e.cast,p.x,p.y),false);
  assert.equal(dangerAt(e.cast,p.x,p.y),false);
  assert.equal(release(e),false);
  assert.ok(e.x<=16.71);
}
// In a live duel a dodge across the exit is harmless. Interact remains
// available, and the player can still walk downstairs after a successful kill.
for(const outcome of ['leave','win','ordinary','dead']) {
  const depth=outcome==='ordinary'?4:5;
  app.character=makeCharacter('satria','Uji');
  app.goNow('game',{depth,seed:12});
  const trial=app.scene,hero=trial.player;
  const boss=trial.enemies.find(e=>e.isBoss);
  trial.enemies=boss?[boss]:[];
  hero.x=trial.floor.stairs.x+.5;
  hero.y=trial.floor.stairs.y+.5;
  trial.update(app.input);
  if(!boss) {
    assert.equal(trial.depth,depth+1);
    continue;
  }
  assert.equal(trial.depth,depth);
  assert.equal(trial.canDescend(),true);
  trial.showInv=true;assert.equal(trial.canDescend(),false);trial.showInv=false;
  trial.showMap=true;assert.equal(trial.canDescend(),false);trial.showMap=false;
  if(outcome==='leave')app.input.justPressed.add('interact');
  if(outcome==='win')boss.damage(1e6);
  if(outcome==='dead')hero.hurt(1e6);
  trial.update(app.input);
  assert.equal(trial.depth,outcome==='dead'?depth:depth+1);
}
assert.equal(casts,24);
console.log('Boss contracts passed:',casts,'moves,',samples,'warning samples,',escapes,'walkable escapes, all phase and victory transitions.');
