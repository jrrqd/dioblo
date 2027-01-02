// At the entrance, two heroes can share the same projected X. The ward
// widens the local plate and a shorter peer name must still fit alongside it.
import assert from 'node:assert/strict';
import {drawPartyPlates} from '../src/online/party-plates.js';
const noop=()=>{};
const ctx={save:noop,restore:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,fill:noop,
  fillText:noop,fillRect:noop,closePath:noop,measureText:name=>({width:name.length*4})};
const hero=(name,x,y)=>({name,x,y,hp:100,maxHp:100});
const g={cam:{zoom:1,project:(x,y)=>({x,y})},player:hero('Bayu',240,132),own:{name:'Bayu',warded:true},allies:[]};
function check(){
  drawPartyPlates(g,ctx);
  assert.equal(g.partyPlates.length,g.allies.length+1);
  for(const [i,a] of g.partyPlates.entries()){
    assert.ok(a.x-a.w/2>=0 && a.x+a.w/2<=480);
    for(const b of g.partyPlates.slice(0,i))
      assert.ok(Math.abs(a.y-b.y)>=10 || Math.abs(a.x-b.x)>=(a.w+b.w)/2);
  }
}
for(let dy=1;dy<=10;dy++){
  g.allies=[hero('Ratih',240,132+dy)];
  check();
}
for(const x of [12,240,468]){
  g.player.x=x;
  g.allies=Array.from({length:7},(_,i)=>hero(i%2?'Wira':'Raden Arjuna',x,135+i));
  check();
}
console.log('Party labels fit ten overlapping entrance positions and three full rosters.');
