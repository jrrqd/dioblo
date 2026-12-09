// Conservative navigation graph for the full player collision circle. Every
// edge joins adjacent floor tile centres. All solid props use those same
// centres, so along a cardinal edge their closest approach is an endpoint.
import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { Game } = await import('../src/scenes/game.js');
const { generateFloor } = await import('../src/dungeon.js');
const { placeTirta } = await import('../src/tirta.js');

const directions = [[1,0], [-1,0], [0,1], [0,-1]];
function checkRoute(depth, seed) {
  const floor = generateFloor(depth, seed);
  const game = Object.create(Game.prototype);
  game.floor = game._springFloor = floor;
  game.tirta = placeTirta(floor);
  game.char = {};
  game.player = {x:floor.entrance.x+.5, y:floor.entrance.y+.5, hp:1, mana:0, stats:{maxHp:2,maxMana:1}};
  const label = 'depth '+depth+', seed '+seed;
  assert.ok(game.canStand(game.player.x, game.player.y), 'Blocked entrance at '+label);
  const seen = new Uint8Array(floor.w*floor.h);
  const queue = new Int32Array(seen.length);
  const start = floor.entrance.y*floor.w+floor.entrance.x;
  queue[0] = start;
  seen[start] = 1;
  let read = 0, write = 1, stairsReached = false, springReached = !game.tirta;
  while (read < write) {
    const index = queue[read++];
    const x = index%floor.w, y = (index-x)/floor.w;
    game.player.x = x+.5;
    game.player.y = y+.5;
    stairsReached ||= game.nearStairs(.8);
    springReached ||= game.canDrinkTirta();
    if (stairsReached && springReached) return Boolean(game.tirta);
    for (const [dx,dy] of directions) {
      const nx = x+dx, ny = y+dy, next = ny*floor.w+nx;
      if (nx<0 || nx>=floor.w || ny<0 || ny>=floor.h || seen[next]) continue;
      seen[next] = 1;
      if (game.canStand(nx+.5, ny+.5)) queue[write++] = next;
    }
  }
  assert.ok(stairsReached, 'Unreachable stairs at '+label);
  assert.ok(springReached, 'Unreachable spring at '+label);
}

let floors = 0, springs = 0;
for (let s=1; s<=10; s++) {
  for (let depth=1; depth<=60; depth++) {
    if (checkRoute(depth, s*7919+depth*31)) springs++;
    floors++;
  }
}
console.log('Player-radius navigation passed on '+floors+' floors and '+springs+' springs.');
