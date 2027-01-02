import assert from 'node:assert/strict';
import {hunterSockets} from '../src/hunter-sockets.js';
import {loadout} from '../src/held-gear.js';
import {attackGrip} from '../src/hunter-weapon-base.js';
import {heroPoses} from '../src/hero-frames.js';
import {plainItem} from '../src/plain-item.js';
import {BASE_ITEMS} from '../src/data/items.js';
import {canEquip} from '../src/items.js';
import fs from 'node:fs';

const items=new Set();
for(const suffix of ['','-alt','-bow']){
  const read=stage=>JSON.parse(fs.readFileSync('output/e06/'+stage+suffix+'/checks.json'));
  const a=read('before'),b=read('after');
  assert.deepEqual(b.map(v=>v.gear),a.map(v=>v.gear));
  for(const v of b){
    v.gear.flat().forEach(id=>items.add(id));
    assert.equal(v.checks.length,192);
    assert.ok(v.checks.every(c=>!c.edge&&c.area>0));
  }
}
const allowed=Object.keys(BASE_ITEMS).filter(id=>canEquip({cls:'pemburu',equipped:{}},plainItem(id)));
assert.deepEqual([...items].sort(),allowed.sort());
let shots=0;
for(const gender of ['male','female'])for(let d=0;d<8;d++)for(const col of [1,2]){
  const row=Math.min(d,8-d);
  const char={cls:'pemburu',gender,equipped:{weapon:plainItem('sumpit')}};
  const sheet='battle-pemburu'+(gender==='female'?'-female':'');
  const index=row*5+col;
  const [sourceX,sourceY,sw,sh,hip]=heroPoses[sheet][index];
  const p={key:sheet+':'+index,index,sourceX,sourceY,sw,sh,pivotX:hip/sw,dh:32};
  const s=hunterSockets(p,char);
  attackGrip(s,char,p);
  const [part]=loadout(p,char,s);
  const theta=part.angle*Math.PI/180;
  const dx=Math.cos(theta),dy=Math.sin(theta);
  const angle=d*Math.PI/4;
  assert.ok(Math.abs(dx*(d>4?-1:1)-Math.sin(angle))<1e-6);
  assert.ok(Math.abs(dy-Math.cos(angle))<1e-6);
  const mouthY=part.y-part.tube*dy;
  assert.ok(mouthY<=-60&&mouthY>=-68);
  assert.ok(Math.abs(part.arm.shoulder+Math.cos(theta+part.arm.rotation)*part.arm.reach-part.x)<1e-6);
  assert.ok(Math.abs(s.y+Math.sin(theta+part.arm.rotation)*part.arm.reach-part.y)<1e-6);
  shots++;
}
console.log(items.size,'equippable base items covered,',shots,'blowpipe aim and grip checks passed');
