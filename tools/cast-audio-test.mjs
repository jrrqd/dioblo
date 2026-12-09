import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter}=await import('../src/classes.js');
const {Enemy}=await import('../src/entities/enemy.js');
const {MONSTERS}=await import('../src/data/monsters.js');
const {prepareCast}=await import('../src/encounter.js');
const {bossCue}=await import('../src/boss-fight.js');
const {warnings}=await import('../src/audio/lords.js');

app.character=makeCharacter('satria','Uji');
app.goNow('game',{depth:5,seed:123});
const g=app.scene;
const seen=new Set(), calls=new Set();
let event;
g.audio.creature=(...args)=>{event=args;};
for(const def of Object.values(MONSTERS)) {
  const e=new Enemy(g,{type:def.id,lord:!!def.boss,...g.floor.entrance});
  e.x=g.player.x-1;
  e.y=g.player.y;
  e.faceX=1;
  e.faceY=0;
  for(let phase=1; phase<=(def.phases||1); phase++) {
    e.phase=phase;
    if(def.boss) {
      bossCue(e,phase===1?'intro':'phase');
      assert.equal(g.audio.guardian,def.id);
      assert.equal(g.audio.phase,phase);
    }
    for(let i=0;i<(def.boss?12:1);i++) {
      event=null;
      const cast=prepareCast(e,1);
      assert.equal(event[0],def.id);
      assert(Math.abs(event[1])<=1);
      assert.equal(event[2],cast?.windup??def.attack.windup);
      assert.equal(event[3],cast?.kind??def.attack.type);
      calls.add(event[0]);
      if(def.boss) {
        assert(warnings.has(event[3]));
        seen.add(event[3]);
      }
    }
  }
  if(def.boss) {
    bossCue(e,'victory');
    assert.equal(g.audio.guardian,null);
    assert.equal(g.audio.phase,1);
  }
}
assert.equal(calls.size,26);
assert.equal(seen.size,24);
console.log('Live encounter hooks: 26 creature IDs, 24 timed windups, 6 boss introductions and victories');
