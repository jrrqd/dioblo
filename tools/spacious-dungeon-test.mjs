import assert from 'node:assert/strict';
import {generateFloor,bfsDistances,FLOOR} from '../src/dungeon.js';
// Erode one tile from every wall. Connected room centers then prove that
// a continuous three-tile-wide route survives, including corridor bends.
for(let i=0;i<400;i++){
  const f=generateFloor(i%40+1,9137+i*7919),safe=new Uint8Array(f.tiles.length);
  for(let y=1;y<f.h-1;y++)for(let x=1;x<f.w-1;x++){
    let clear=true;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(f.tiles[(y+dy)*f.w+x+dx]!==FLOOR)clear=false;
    if(clear)safe[y*f.w+x]=FLOOR;
  }
  const d=bfsDistances(safe,f.w,f.h,f.entrance.x,f.entrance.y);
  for(const r of f.rooms)assert.ok(d[r.cy*f.w+r.cx]>=0,`Narrow route: seed ${f.seed}, room ${r.cx},${r.cy}`);
  assert.deepEqual(f.tiles,generateFloor(i%40+1,9137+i*7919).tiles,'Generation must stay deterministic');
}
console.log('400 floors: all rooms connected by three-tile-wide routes; generation deterministic.');
