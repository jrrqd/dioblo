import { isFloorAt } from './dungeon.js';
let springImage=null;

export function placeTirta(floor) {
  const room=floor.rooms.find(r=>r.role==='shrine');
  if(!room)return null;
  // Reserve an unused tile after population so existing seeds keep their loot,
  // doors and enemy placements. Start at the middle and prefer the nearest space.
  const occupied=new Set([floor.entrance,floor.stairs,...floor.monsters,...floor.items,...floor.props]
    .map(({x,y})=>y*floor.w+x));
  let best=null,distance=Infinity;
  for(let y=room.y;y<room.y+room.h;y++)for(let x=room.x;x<room.x+room.w;x++){
    const index=y*floor.w+x,range=(x-room.cx)**2+(y-room.cy)**2;
    if(range>=distance || occupied.has(index) || !isFloorAt(floor,x,y) || floor.dist[index]<0)continue;
    best={x:x+.5,y:y+.5};distance=range;
  }
  return best;
}

export function tirtaArt(){
  if(typeof Image==='undefined')return null;
  if(!springImage){
    springImage=new Image();
    springImage.src=new URL('../assets/painted/tirta-spring.webp',import.meta.url).href;
  }
  return springImage.naturalWidth?springImage:null;
}

export function drawTirta(ctx,x,y,spent){
  const art=tirtaArt();
  if(art){
    const sw=art.width/2;
    ctx.drawImage(art,spent?sw:0,0,sw,art.height,x-13,y-22,26,24);
  }else{
    ctx.fillStyle='#514d40';ctx.beginPath();ctx.ellipse(x,y-2,7,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=spent?'#615e50':'#85d8bd';ctx.beginPath();ctx.ellipse(x,y-3,5,1.8,0,0,Math.PI*2);ctx.fill();
  }
}
