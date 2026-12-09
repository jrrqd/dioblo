import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {generateFloor}=await import('../src/dungeon.js');
const {FloorRoute,routeDescription}=await import('../src/floor-chart.js');
const {placeTirta}=await import('../src/tirta.js');
const {makeCharacter}=await import('../src/classes.js');
const {load}=await import('../src/save.js');
const {setLanguage}=await import('../src/i18n.js');
let springs=0;
for(let seed=1;seed<=400;seed++){
  const f=generateFloor(1+seed%35,seed*101);
  const route=new FloorRoute(f),tiles=route.from(f.entrance.x+.5,f.entrance.y+.5);
  assert.equal(tiles.length-1,f.dist[f.stairs.y*f.w+f.stairs.x]);
  assert.equal(tiles.at(-1),f.stairs.y*f.w+f.stairs.x);
  for(let i=1;i<tiles.length;i++){
    const a=tiles[i-1],b=tiles[i];
    assert.equal(f.tiles[b],1);
    assert.equal(Math.abs(a%f.w-b%f.w)+Math.abs(Math.floor(a/f.w)-Math.floor(b/f.w)),1);
  }
  assert.equal(route.from(-1,0).length,0);
  const s=placeTirta(f);
  if(s){
    springs++;
    const x=Math.floor(s.x),y=Math.floor(s.y);
    assert.ok(f.dist[y*f.w+x]>=0);
    assert.ok(![f.stairs,f.entrance,...f.items,...f.monsters,...f.props].some(a=>a.x===x && a.y===y));
  }
}
assert.ok(springs>200);
app.character=makeCharacter('pemburu','Tirta','female');
app.goNow('game',{depth:3,seed:303});
const g=app.scene,p=g.player;
assert.ok(g.tirta);
p.x=g.tirta.x;p.y=g.tirta.y;
assert.equal(g.canDrinkTirta(),false);
p.hp=1;p.mana=0;
g.showMap=true;assert.equal(g.canDrinkTirta(),false);g.showMap=false;
g.useSkill=()=>{throw Error('unexpected cast')};
assert.equal(g.drinkTirta(),true);
assert.equal(p.hp,1+Math.ceil(p.stats.maxHp*.3));
assert.equal(p.mana,Math.ceil(p.stats.maxMana*.3));
assert.equal(g.drinkTirta(),false);
assert.deepEqual(load().character.tirtaFloors,[3]);
const health=p.hp,spirit=p.mana;
app.goNow('hub');app.goNow('game',{depth:3,seed:304});
assert.equal(app.scene.player.hp,health);
assert.equal(app.scene.player.mana,spirit);
assert.equal(app.scene.tirtaSpent,true);
setLanguage('en');assert.match(routeDescription(app.scene),/Stairs/);
setLanguage('id');assert.match(routeDescription(app.scene),/Tangga/);
app.goNow('hub');app.scene.openPanel('meditasi');app.goNow('game',{depth:4,seed:404});
assert.equal(app.scene.player.hp,app.scene.player.stats.maxHp);
assert.equal(app.scene.player.mana,app.scene.player.stats.maxMana);
assert.equal(app.scene.tirtaSpent,false);
const time=app.scene.floorT;
document.hidden=true;app.advance(app.last+1000);assert.equal(app.scene.floorT,time);
document.hidden=false;app.advance(app.last+1);assert.equal(app.scene.floorT,time);
console.log(`400 shortest stair routes, ${springs} reachable springs, single-use recovery, bilingual directions, vitals, meditation and hidden-tab freeze passed.`);
