import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {blessingArt} from '../src/reward-art.js';
import {classBlessingPool} from '../src/data/blessings-v2.js';
import {offers} from '../src/run-upgrades.js';
import {skillTile} from '../src/skill-art.js';

const key=a=>[a.url,a.col,a.row].join('|');
const tiles=new Set();
for(const cls of ['satria','pemburu','dukun','pesilat']){
  const pool=classBlessingPool(cls);
  const unique=new Set();
  for(const id of [...pool,'vigor','safe','wild','gauntlet','rest','altar','merchant','cache','relic_forge']){
    const a=blessingArt(cls,id);
    assert.ok(a && existsSync(new URL(a.url)),cls+' '+id);
    assert.ok(a.col>=0 && a.col<(a.cols??a.n) && a.row>=0 && a.row<(a.rows??a.n));
    if(pool.includes(id))unique.add(key(a));
  }
  assert.equal(unique.size,pool.length,cls+' duplicate draft icons');
  for(const {id} of offers({cls}))if(pool.includes(id))tiles.add(key(blessingArt(cls,id)));
}
assert.equal(tiles.size,8);
assert.equal(blessingArt('satria','finisher'),skillTile('satria',4));
assert.equal(blessingArt('pesilat','finisher'),skillTile('pesilat',4));
assert.equal(blessingArt('dukun','finisher'),null);
assert.equal(blessingArt('satria','unknown'),null);
console.log('Eight shared upgrades, 25 distinct blessings per class, all event and route tiles passed.');
