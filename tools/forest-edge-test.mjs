import assert from 'node:assert/strict';
import {forestEdge} from '../src/forest-edge.js';
import {generateFloor,WALL} from '../src/dungeon.js';
import {prepareScenery,fracture} from '../src/fractures.js';
import {buildTile} from '../src/stonework.js';

let total=0;
for(const depth of [4,5])for(let seed=0;seed<100;seed++){
  function setup(){
    const f=generateFloor(depth,seed);
    prepareScenery(f);
    return f;
  }
  const f=setup(),initial=f.tiles.slice(),plan=forestEdge(f);
  const trees=[];
  for(const [id,group] of plan){
    assert.equal(f.tiles[id],WALL);
    assert.ok(!f.breakables.has(id));
    const x=id%f.w,y=Math.floor(id/f.w);
    assert.ok(![...f.props,...f.torches,f.stairs,...(f.sentinels||[])].some(t=>(t.x-x)**2+(t.y-y)**2<=4));
    if(group[0].kind!==0)continue;
    const tree=group[0];
    assert.ok(tree.x<x+.5 && tree.y<y+.5 && tree.base<.8);
    assert.ok(group.slice(1).every(p=>p.kind===3) && group.length>=3);
    for(const t of trees){
      const dx=t.x-x,dy=t.y-y;
      assert.ok(((dx-dy)/6.5)**2+((dx+dy)/10)**2>=1);
    }
    trees.push({x,y});
  }
  assert.ok(trees.length>0);
  total+=trees.length;
  assert.deepEqual(f.tiles,initial);
  // A late joiner may first paint the floor after multiple collapses.
  const restored=setup();
  for(const key of [...restored.breakables.keys()])fracture(restored,key);
  assert.deepEqual(forestEdge(restored),plan);
  if(seed<3){
    const mesh={data:[],monuments:[],tri(...args){assert.ok(args.flat().every(Number.isFinite));}};
    for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)buildTile(mesh,f,x,y);
    assert.equal(mesh.monuments.filter(m=>m.forest && m.kind===0).length,trees.length);
  }
}
assert.equal(forestEdge(generateFloor(8,303)).size,0);
console.log(total,'banyans on 200 forest floors checked for spacing, coverage, unchanged terrain and post-collapse placement.');
