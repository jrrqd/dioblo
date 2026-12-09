// The automated player follows the same floor geometry as a human. Reserve
// the centre of standing obstacles so A* doesn't aim at the middle of a prop.
import {WALL} from '../src/dungeon.js';
const maps=new WeakMap();
export function walkingMap(game){
  const floor=game.floor;
  if(maps.has(floor))return maps.get(floor);
  const tiles=floor.tiles.slice();
  for(const body of game.sceneryBodies()){
    const x=Math.floor(body.x),y=Math.floor(body.y);
    if((body.x-x-.5)**2+(body.y-y-.5)**2<(body.radius+game.player.radius)**2)
      tiles[y*floor.w+x]=WALL;
  }
  const map={w:floor.w,h:floor.h,tiles};
  maps.set(floor,map);
  return map;
}
