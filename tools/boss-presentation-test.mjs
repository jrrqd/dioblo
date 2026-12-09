import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { app }=await import('../src/main.js');
const { bossMessage, drawBoss }=await import('../src/boss-presentation.js');
const { setLanguage }=await import('../src/i18n.js');
const { BOSS_MOVES, RECOVERY_BONUS }=await import('../src/boss-moves.js');
const { MONSTERS }=await import('../src/data/monsters.js');
const { Practice }=await import('../src/practice.js');
const ctx=document.createElement('canvas').getContext('2d');
const lines=[];
ctx.fillText=(value,x,y,max)=>{
  assert.ok(value !== undefined && !String(value).includes('undefined'));
  assert.ok([x,y,max].every(Number.isFinite));
  lines.push(value);
};
const bosses=Object.values(MONSTERS).filter(m=>m.boss);
assert.equal(bosses.length,6);
for(const {id,phases,name} of bosses) {
  const g=new Practice(app,{id,cls:'satria'});
  const boss=g.opponent;
  g.update(app.input);
  assert.equal(bossMessage(g,boss).kind,'intro');
  const start=g.bossCue;
  g.floorT=start.at+3;
  assert.equal(bossMessage(g,boss).kind,'health');
  for(let n=2;n<=phases;n++) {
    boss.hp=Math.floor(boss.maxHp*(phases-n+1)/phases);
    g.update(app.input);
    assert.equal(g.bossCue.kind,'phase');
    assert.equal(bossMessage(g,boss).phase,n);
  }
  assert.equal(BOSS_MOVES[id].length,4);
  for(const lang of ['id','en'])for(const reduced of [true,false]) {
    setLanguage(lang);
    g.app.data.settings.reducedMotion=reduced;
    for(const cast of BOSS_MOVES[id]) {
      boss.state='wind';boss.cast=cast;boss.wind=cast.windup*.65;
      const msg=bossMessage(g,boss);
      assert.equal(msg.kind,'wind');
      assert.ok(Math.abs(msg.progress-.35)<1e-6);
      lines.length=0;
      g.hud.header(ctx,g);
      assert.ok(lines.includes(name));
      assert.ok(lines.includes(lang==='en'?cast.hintEn:cast.hint));
      assert.ok(lines.includes(lang==='en'?cast.nameEn:cast.name));
      boss.state='attack';boss.recovery=cast.recovery;
      const opening=bossMessage(g,boss);
      assert.equal(opening.kind,'recovery');
      assert.ok(opening.title.includes(Math.round(RECOVERY_BONUS*100)+'%'));
    }
  }
  boss.damage(1e6);
  assert.equal(g.practiceResult,'won');
  assert.equal(bossMessage(g,boss).kind,'victory');
  lines.length=0;
  g.hud.header(ctx,g);
  assert.ok(lines.includes('PRACTICE WON') && lines.includes(name));
  // The campaign clears activeElite immediately on death.
  g.practiceResult=null;
  assert.equal(bossMessage(g,null).kind,'victory');
  g.floorT+=3;
  assert.equal(drawBoss(ctx,g,null,0),false);
}
// A real locked rush keeps its instruction visible during travel. Only
// the unspent capsule can threaten the hero; the recovery rail then drains.
for(const lang of ['id','en']){
  setLanguage(lang);
  const g=new Practice(app,{id:'buto_ijo',cls:'pemburu',drill:'trample'});
  const e=g.opponent,p=g.player;
  g.readyTicks=0;
  for(let i=0;i<240 && e.state!=='wind';i++)g.update(app.input);
  assert.equal(e.cast.kind,'trample');
  const c=e.cast;
  const onLane=t=>{p.x=c.x+c.dx*t;p.y=c.y+c.dy*t;};
  onLane(c.length*.7);
  assert.equal(bossMessage(g,e).status,lang==='en'?'IN PATH':'DALAM SASARAN');
  p.x-=c.dy*(c.width+.2);p.y+=c.dx*(c.width+.2);
  assert.equal(bossMessage(g,e).inPath,false);
  assert.equal(bossMessage(g,e).status,lang==='en'?'CLEAR OF PATH':'DI LUAR SASARAN');
  while(e.state==='wind')e.update(1/60);
  assert.equal(bossMessage(g,e).kind,'charge');
  while(e.state==='charge' && c.at<c.length*.5)e.update(1/60);
  assert.ok(bossMessage(g,e).progress>0);
  onLane(0);assert.equal(bossMessage(g,e).inPath,false);
  while(e.state==='charge')e.update(1/60);
  assert.equal(bossMessage(g,e).progress,1);
  e.update(c.recovery*.5);
  assert.equal(bossMessage(g,e).progress,.5);
  e.update(c.recovery*.5);
  assert.notEqual(bossMessage(g,e).kind,'recovery');
}
// Walk the suggested route through the real player, terrain and guardian
// release. Positions sample the interior of each actual marked pattern.
const {drillExit}=await import('../src/drill-footwork.js');
const {dangerAt}=await import('../src/boss-patterns.js');
const {MOVE}=await import('../src/config.js');
for(const [id,moves] of Object.entries(BOSS_MOVES))for(const move of moves){
  const g=new Practice(app,{id,cls:'pemburu',drill:move.kind});
  const e=g.opponent,p=g.player;
  g.readyTicks=0;
  for(let i=0;i<240 && e.state!=='wind';i++)g.update(app.input);
  assert.equal(e.cast.kind,move.kind);
  const c=e.cast;
  let target=null;
  // Build a border-to-interior sample around the cast origin. An actual
  // drill often starts outside its first move; explicitly exercise its tell.
  for(let r=.65;r<8 && !target;r+=.38)for(let i=0;i<16 && !target;i++){
    const a=i*Math.PI/8;
    const x=c.x+r*Math.cos(a),y=c.y+r*Math.sin(a);
    if(!g.canStand(x,y) || !dangerAt(c,x,y))continue;
    p.x=x;p.y=y;target=drillExit(g);
  }
  assert.ok(target,move.kind+' offered no accessible route');
  const drill=g.drill;g.drill=null;assert.equal(drillExit(g),null);g.drill=drill;
  assert.ok(!dangerAt(c,target.x,target.y));
  const speed=p.stats.moveSpeed*MOVE.speed;
  assert.ok(Math.hypot(target.x-p.x,target.y-p.y)<=speed*e.wind);
  const controls=Object.create(app.input);
  controls.moveVector=()=>{
    const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
    if(d<.001)return {x:0,y:0,strength:0};
    return {x:(dx-dy)/(Math.SQRT2*d),y:(dx+dy)/(Math.SQRT2*d),strength:Math.min(1,d*60/speed)};
  };
  const hp=p.hp;
  for(let k=0;k<200 && (e.state==='wind'||e.state==='charge');k++)g.update(controls);
  assert.ok(Math.hypot(target.x-p.x,target.y-p.y)<.01,move.kind+' route obstructed');
  for(let k=0;k<150;k++)for(const q of g.projectiles)if(!q.dead)q.update(1/60);
  assert.equal(p.hp,hp,move.kind+' route still took damage');
  assert.equal(drillExit(g),null);
}
console.log('All 24 practice exits walked before impact, including fan travel and moving charges.');
console.log('Boss presentation passed for six duels, all 24 move hints, phase thresholds, reduced motion, two languages and both victory paths.');
