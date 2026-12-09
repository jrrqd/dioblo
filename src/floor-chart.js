import { bfsDistances, WALL } from './dungeon.js';
import { getLanguage, t } from './i18n.js';
import { lettering, painting, rule } from './scenes/menu-art.js';

const INK='#262829', STONE='#827665', AMBER='#efc079', JADE='#8de4cd';

// Distances are immutable for the lifetime of a generated floor. Both maps use
// the same trace; rebuilding only on a tile crossing keeps this off the hot path.
export class FloorRoute {
  constructor(floor,bodies=[]) {
    this.floor=floor;
    const tiles=bodies.length?floor.tiles.slice():floor.tiles;
    for(const body of bodies)tiles[Math.floor(body.y)*floor.w+Math.floor(body.x)]=WALL;
    this.distance=bfsDistances(tiles,floor.w,floor.h,floor.stairs.x,floor.stairs.y);
    this.start=-1;
    this.tiles=[];
  }

  from(x,y) {
    const {w,h}=this.floor;
    const wx=x,wy=y;
    x=Math.floor(x);y=Math.floor(y);
    let tile=x>=0 && x<w && y>=0 && y<h ? y*w+x : -1;
    // A hero can stand on the rim of a tile whose centre is occupied.
    // The next step leads out of that tile, never through its centre.
    const edge=tile>=0 && this.distance[tile]<0;
    if(tile===this.start && !edge)return this.tiles;
    this.start=tile;
    const route=this.tiles;
    route.length=0;
    if(tile<0)return route;
    if(edge){
      let best=-1,bestCost=Infinity;
      for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(nx<0 || nx>=w || ny<0 || ny>=h)continue;
        const n=ny*w+nx;
        const cost=(wx-nx-.5)**2+(wy-ny-.5)**2+this.distance[n]*.001;
        if(this.distance[n]>=0 && cost<bestCost){best=n;bestCost=cost;}
      }
      if(best<0)return route;
      route.push(tile);
      tile=best;
    }
    let previous=0;
    while(true) {
      route.push(tile);
      const remaining=this.distance[tile];
      if(!remaining)break;
      const column=tile%w;
      let next=-1;
      for(const step of [previous,-w,w,-1,1]){
        const target=tile+step;
        if((step===-1 && column===0) || (step===1 && column===w-1))continue;
        if(this.distance[target]===remaining-1){next=target;break;}
      }
      if(next<0)break;
      previous=next-tile;
      tile=next;
    }
    return route;
  }
}

export function routeFor(game) {
  if(game.floorRoute?.floor!==game.floor)game.floorRoute=new FloorRoute(game.floor,game.sceneryBodies?.());
  return game.floorRoute.from(game.player.x,game.player.y);
}

export function routeDescription(game) {
  const route=routeFor(game),en=getLanguage()==='en';
  if(!route.length)return en?'No route to the stairs.':'Jalur ke tangga tidak ditemukan.';
  if(route.length===1)return en?'You are at the stairs.':'Kamu sudah di tangga.';
  const step=route[1]-route[0],w=game.floor.w;
  const directions={
    1:['kanan bawah','lower right'],
    [-1]:['kiri atas','upper left'],
    [w]:['kiri bawah','lower left'],
    [-w]:['kanan atas','upper right'],
  };
  const direction=directions[step][en?1:0],distance=route.length-1;
  return en?`Stairs: ${distance} tiles. Head toward the ${direction}.`:
    `Tangga: ${distance} petak. Bergerak ke ${direction}.`;
}

function pin(ctx,kind,x,y,r) {
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  if(kind==='hero'){
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fillStyle=JADE;
  }else if(kind==='spring'){
    ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*1.8,r*1.5,0,r);
    ctx.quadraticCurveTo(-r*1.8,r*1.5,0,-r);ctx.fillStyle='#84b7f4';
  }else if(kind==='stairs'){
    ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);
    ctx.closePath();ctx.fillStyle=AMBER;
  }else{
    ctx.rect(-r,-r,r*2,r*2);
    ctx.fillStyle='#b4b6ad';
  }
  ctx.strokeStyle='#131715';ctx.lineWidth=1.4;
  ctx.fill();ctx.stroke();ctx.restore();
}

export function drawFloorChart(ctx,g) {
  const en=getLanguage()==='en';
  const f=g.floor,p=g.player,route=routeFor(g);
  const x=42,y=14,w=396,h=242;
  ctx.save();
  ctx.fillStyle='rgba(8,8,9,.73)';ctx.fillRect(0,0,480,270);
  ctx.fillStyle='#191c1c';ctx.fillRect(x,y,w,h);
  const board=painting('ui/floor-chart.webp');
  if(board)ctx.drawImage(board,x,y,w,h);
  ctx.strokeStyle='#9d794b';ctx.lineWidth=.7;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  const zone=t(f.biome.name);
  lettering(ctx,zone,240,34,14,'#f2dfbb',{serif:true,width:251});
  const distance=Math.max(0,route.length-1);
  const subtitle=en?`Floor ${g.depth}  ·  ${distance} tiles to stairs`:`Lantai ${g.depth}  ·  ${distance} petak ke tangga`;
  lettering(ctx,subtitle,240,49,8,'#d9bc8a',{width:225});
  rule(ctx,110,58,260);
  if(g.chartFloor!==f){
    let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
    for(let i=0;i<f.tiles.length;i++){
      if(!f.tiles[i])continue;
      const x=i%f.w,y=Math.floor(i/f.w);
      minU=Math.min(minU,x-y-1);maxU=Math.max(maxU,x-y+1);
      minV=Math.min(minV,x+y);maxV=Math.max(maxV,x+y+2);
    }
    // Keep screen directions consistent with the compass and movement controls.
    // Crop to the ink bounds so unused generator margins do not shrink the map.
    const zoom=Math.min(314/Math.max(1,maxU-minU),145/Math.max(1,(maxV-minV)*.5));
    g.chartFloor=f;
    g.chartBasis={zoom,x:240-(minU+maxU)*zoom*.5,y:138-(minV+maxV)*zoom*.25};
    g.chartPlan=g.buildMapCanvas(f,f.w*4,f.h*4,STONE,INK,4,0,0);
  }
  const basis=g.chartBasis,zoom=basis.zoom;
  const px=(x,y)=>basis.x+(x-y)*zoom,py=(x,y)=>basis.y+(x+y)*zoom*.5;
  ctx.save();
  ctx.transform(zoom/4,zoom/8,-zoom/4,zoom/8,basis.x,basis.y);
  ctx.drawImage(g.chartPlan,0,0);
  ctx.restore();
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(px(p.x,p.y),py(p.x,p.y));
  for(let i=1;i<route.length;i++){
    const tile=route[i];
    const x=tile%f.w+.5,y=Math.floor(tile/f.w)+.5;
    ctx.lineTo(px(x,y),py(x,y));
  }
  ctx.strokeStyle='#3d2b20';ctx.lineWidth=2.7;ctx.stroke();
  ctx.strokeStyle=AMBER;ctx.lineWidth=1.1;ctx.stroke();
  const mark=(kind,x,y,r)=>pin(ctx,kind,px(x,y),py(x,y),r);
  mark('gate',f.entrance.x+.5,f.entrance.y+.5,3);
  if(route.length)mark('stairs',f.stairs.x+.5,f.stairs.y+.5,4);
  if(g.tirta){
    ctx.globalAlpha=g.tirtaSpent?.48:1;
    mark('spring',g.tirta.x,g.tirta.y,3.3);ctx.globalAlpha=1;
  }
  mark('hero',p.x,p.y,3.4);
  rule(ctx,88,219,304);
  const legend=[['hero',en?'You':'Dirimu'],['gate',en?'Entrance':'Pintu masuk'],['stairs',en?'Stairs':'Tangga']];
  if(g.tirta)legend.push(['spring',g.tirtaSpent?(en?'Dry spring':'Tirta habis'):(en?'Spring':'Tirta')]);
  for(const [i,[kind,label]] of legend.entries()){
    const lx=244-legend.length*39+i*78;
    pin(ctx,kind,lx,231,3);
    lettering(ctx,label,lx+8,231,8,'#e4d7c0',{align:'left',width:67});
  }
  ctx.restore();
}
