import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {Game}=await import('../src/scenes/game.js');
const {makeCharacter}=await import('../src/classes.js');
const {load}=await import('../src/save.js');
const {app}=await import('../src/main.js');
const {generateFloor}=await import('../src/dungeon.js');
const {placeTirta}=await import('../src/tirta.js');
const {routeFor,selectRoute,routeDescription,updateChart}=await import('../src/floor-chart.js');
const {floorHunt,claimHunt}=await import('../src/kraton-hunt.js');
const {setLanguage}=await import('../src/i18n.js');

let checks=0;
for(let seed=1;seed<=500;seed++){
  const depth=1+seed%40;
  const game=Object.create(Game.prototype);
  const floor=game.floor=game._springFloor=generateFloor(depth,seed*37);
  game.app={};game.char={};game.depth=depth;
  game.player={x:floor.entrance.x+.5,y:floor.entrance.y+.5};
  game.tirta=placeTirta(floor);
  game.enemies=floor.monsters.map(m=>({x:m.x+.5,y:m.y+.5,isBoss:m.lord,isChampion:m.champion}));
  game.pickups=floor.items.map(it=>({x:it.x+.5,y:it.y+.5,kind:'item'}));
  game.hunt=floorHunt(game);
  const stairs=floor.stairs.y*floor.w+floor.stairs.x;
  assert.equal(routeFor(game).at(-1),stairs);
  const test=(kind,target)=>{
    if(!target)return;
    const tag=kind+' depth '+depth+' seed '+seed;
    assert.ok(selectRoute(game,kind),tag);
    const path=routeFor(game);
    assert.equal(path,routeFor(game));
    assert.ok(path.length && !path.includes(stairs),tag);
    for(const tile of path)assert.ok(game.canStand(tile%floor.w+.5,Math.floor(tile/floor.w)+.5),tag);
    const last=path.at(-1);
    const d=Math.hypot(last%floor.w+.5-target.x,Math.floor(last/floor.w)+.5-target.y);
    assert.ok(d<1.6,tag);
    checks++;
  };
  test('spring',game.tirta);
  game.tirtaSpent=true;assert.equal(routeFor(game).at(-1),stairs);
  test('treasure',game.pickups.find((_,i)=>floor.items[i].chest)||game.pickups[0]);
  game.pickups=[];assert.equal(routeFor(game).at(-1),stairs);
  test('hunt',game.hunt?.target);
  if(game.hunt)game.hunt.target.dead=true;
  assert.equal(routeFor(game).at(-1),stairs);
  game.session={};game.allies=[{...game.player,name:'Dewi'}];
  test('party',game.allies[0]);
  const other={...game.player,name:'Rini',snapshotRow:{online:true}};
  game.allies.push(other);
  game.allies[0].snapshotRow={online:false};
  assert.equal(routeFor(game).at(-1),stairs);
  game.chartFloor=floor;
  const {x,y}=other;
  game.chartBasis={x:240-(x-y)*3,y:120-(x+y)*1.5,zoom:3};
  game.audio={play(){}};
  updateChart(game,{clicked:true,mouse:{x:240,y:120}});
  assert.equal(game.routeStop?.target,other);
  game.allies.length=0;
  assert.equal(routeFor(game).at(-1),stairs);
}
app.character=makeCharacter('satria','Bima','male');
app.goNow('game',{depth:3,seed:303});
const g=app.scene,enemy=g.hunt.target,gold=g.char.gold,reward=g.hunt.reward;
assert.equal(claimHunt(g,enemy),false);
assert.equal(selectRoute(g,'bogus'),false);
assert.ok(selectRoute(g,'hunt'));
setLanguage('en');assert.match(routeDescription(g),/^Hunt/);
setLanguage('id');assert.match(routeDescription(g),/^Buruan/);
assert.equal(claimHunt(g,{}),false);
g.onEnemyDeath(enemy);
assert.equal(g.char.gold,gold+reward);
assert.equal(claimHunt(g,enemy),false);
assert.deepEqual(load().character.huntFloors,[3]);
app.goNow('hub');app.goNow('game',{depth:3,seed:308});
assert.equal(app.scene.hunt,null);
assert.equal(app.character.gold,gold+reward);

// Return through the gate to a skipped floor, then reload from storage.
app.goNow('game',{depth:1,seed:7});
const first=app.scene;
assert.ok(selectRoute(first,'hunt'));
const expected=gold+reward+first.hunt.reward;
first.hunt.target.die();
assert.equal(load().character.gold,expected);
assert.deepEqual(load().character.huntFloors,[3,1]);
app.data=load();
for(const depth of [1,3]){
  app.goNow('game',{depth,seed:303});
  assert.equal(app.scene.hunt,null);
  assert.equal(app.character.gold,expected);
}
// Retain a known older claim even when adding an earlier one.
delete app.character.huntFloors;
app.character.lastHuntDepth=3;
assert.equal(floorHunt(app.scene),null);
app.goNow('game',{depth:1,seed:7});
assert.ok(selectRoute(app.scene,'hunt'));
app.scene.hunt.target.die();
assert.deepEqual(load().character.huntFloors,[3,1]);

// Direct entry via the gate does not call Game.nextFloor(). The death
// report and the ledger must agree on both new and previously held records.
for(const [deepest,depth,record] of [[2,3,true],[3,1,false]]){
  app.goNow('hub');
  app.data.settings.bestFloor=deepest;
  app.character={...makeCharacter('pemburu','Rimba'),deepest};
  app.goNow('game',{depth,seed:303});
  const game=app.scene;
  game.player.dead=true;
  game.die();
  assert.equal(game.deathSummary.deepest,3);
  assert.equal(game.deathSummary.record,record);
  const saved=load();
  assert.equal(saved.cakra[0].deepest,3);
  assert.equal(saved.settings.bestFloor,3);
  assert.equal(saved.character,null);
}
console.log(checks,'safe side routes over 500 seeds, automatic return, out-of-order bounties, replay protection and gate records passed.');
