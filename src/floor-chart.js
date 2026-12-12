import { bfsDistances, WALL } from './dungeon.js';
import { drawJourney, floorJourney } from './floor-journey.js';
import { getLanguage, t } from './i18n.js';
import { lettering, painting, rule } from './scenes/menu-art.js';

const INK='#262829', STONE='#827665', AMBER='#efc079', JADE='#8de4cd';

// Distances are immutable for the lifetime of a generated floor. Both maps use
// the same trace; rebuilding only on a tile crossing keeps this off the hot path.
export class FloorRoute {
  constructor(floor,bodies=[],goal=floor.stairs) {
    this.floor=floor;
    const detour=goal!==floor.stairs;
    const tiles=bodies.length || detour?floor.tiles.slice():floor.tiles;
    // Single-player stairs trigger automatically. A side objective must
    // never direct a player onto them, even if that is the shortest path.
    if(detour)tiles[floor.stairs.x+floor.stairs.y*floor.w]=WALL;
    for(const body of bodies)tiles[Math.floor(body.y)*floor.w+Math.floor(body.x)]=WALL;
    this.distance=bfsDistances(tiles,floor.w,floor.h,goal.x,goal.y);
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

const names={
  stairs:['Tangga','Stairs'], spring:['Tirta','Spring'], treasure:['Pusaka','Treasure'],
  hunt:['Buruan','Hunt'], party:['Rekan','Ally'],
};
const colors={stairs:AMBER,spring:'#91ceff',treasure:'#d8a2ff',hunt:'#ff9875',party:JADE};
const label=kind=>names[kind][getLanguage()==='en'?1:0];
const stops=['stairs','spring','treasure','hunt'];
const kindAt=(g,i)=>i===3 && g.session?'party':stops[i];

const availableAlly=a=>!a.dead && a.snapshotRow?.online!==false;
const critical=a=>a.hp*4<=a.maxHp;

function destination(g,kind) {
  if(kind==='stairs')return g.floor.stairs;
  if(!Object.hasOwn(names,kind))return null;
  if(kind==='spring')return !g.tirtaSpent && g.tirta;
  if(kind==='hunt')return !g.hunt?.target.dead && g.hunt?.target;
  if(kind==='party')return g.allies.find(availableAlly);
  // Track an actual item. A looted room never offers a phantom chest.
  const chest=g.floor.items.find(it=>it.chest);
  return g.pickups.find(p=>!p.dead && p.kind==='item' && !p.manualPickup &&
    chest && Math.floor(p.x)===chest.x && Math.floor(p.y)===chest.y) ||
    g.pickups.find(p=>!p.dead && p.kind==='item' && !p.manualPickup);
}

function activeTarget(g){
  const stop=g.routeStop;
  if(!stop)return null;
  const {kind,target}=stop;
  if(stop.floor!==g.floor || target.dead || (kind==='spring' && g.tirtaSpent) ||
     (kind==='treasure' && !g.pickups.includes(target)) ||
     (kind==='party' && (!availableAlly(target) || !g.allies.includes(target)))) {
    g.routeStop=null;
    return null;
  }
  return target;
}

export function routeColor(g){
  return colors[g.routeStop?.kind || 'stairs'];
}

// The spring is solid, and a moving quarry can stand on the edge of
// a blocked tile. Route to an adjacent reachable square in those cases.
function endpoint(g,target,base){
  const {w,h}=g.floor;
  const x=Math.floor(target.x),y=Math.floor(target.y);
  let best=null,score=Infinity;
  for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
    if(i<0 || j<0 || i>=w || j>=h || base.distance[i+j*w]<0)continue;
    if(i===g.floor.stairs.x && j===g.floor.stairs.y)continue;
    const cost=(target.x-i-.5)**2+(target.y-j-.5)**2;
    if(cost<score){score=cost;best={x:i,y:j};}
  }
  return best;
}

export function routeFor(g) {
  if(g.floorRoute?.floor!==g.floor)g.floorRoute=new FloorRoute(g.floor,g.sceneryBodies?.());
  const p=g.player,target=activeTarget(g);
  if(target){
    const stop=g.routeStop,tile=Math.floor(target.x)+Math.floor(target.y)*g.floor.w;
    if(stop.tile!==tile){
      stop.tile=tile;
      const goal=endpoint(g,target,g.floorRoute);
      stop.route=goal && new FloorRoute(g.floor,g.sceneryBodies?.(),goal);
    }
    const path=stop.route?.from(p.x,p.y);
    if(path?.length)return path;
    g.routeStop=null;
  }
  return g.floorRoute.from(p.x,p.y);
}

export function selectRoute(g,kind,peer){
  const target=kind==='party' && peer ? peer : destination(g,kind);
  if(!target)return false;
  const previous=g.routeStop;
  g.routeStop=kind==='stairs'?null:{kind,target,floor:g.floor};
  if(!routeFor(g).length || (kind!=='stairs' && !g.routeStop)){
    g.routeStop=previous;
    return false;
  }
  if(kind==='hunt')g.hunt.accepted=true;
  return true;
}

const buttonLeft=68,buttonWidth=86,buttonTop=210,buttonHeight=31;
// Hit-test the same diamond projection used for drawing. A generous
// touch radius is safe because we choose the closest visible symbol.
function chartPinAt(g,p){
  const b=g.chartBasis;
  if(!b || g.chartFloor!==g.floor || p.y<56 || p.y>193)return null;
  let best=null,distance=13*13;
  function consider(kind,target){
    if(!target)return;
    const x=b.x+(target.x-target.y)*b.zoom;
    const y=b.y+(target.x+target.y+(kind==='stairs'?1:0))*b.zoom*.5;
    const d=(p.x-x)**2+(p.y-y)**2;
    if(d<distance){best={kind,target};distance=d;}
  }
  for(const kind of stops){
    if(kind!=='hunt' || !g.session)consider(kind,destination(g,kind));
  }
  if(g.session)for(const ally of g.allies)if(availableAlly(ally))consider('party',ally);
  return best;
}

export function updateChart(g,input){
  let index=-1;
  if(input.clicked){
    const hit=chartPinAt(g,input.mouse);
    if(hit){
      g.audio.play(selectRoute(g,hit.kind,hit.target)?'hover':'error');
      return;
    }
  }
  if(input.clicked && input.mouse.y>=buttonTop && input.mouse.y<buttonTop+buttonHeight){
    index=Math.floor((input.mouse.x-buttonLeft)/buttonWidth);
    if(index<0 || index>3)return;
  }
  const step=input.pressed('left')?-1:input.pressed('right')?1:0;
  if(step){
    const current=stops.indexOf(g.routeStop?.kind||'stairs');
    index=current<0?3:current;
    for(let i=0;i<4;i++){
      index=(index+step+4)%4;
      if(destination(g,kindAt(g,index)))break;
    }
  }
  if(index>=0)g.audio.play(selectRoute(g,kindAt(g,index))?'hover':'error');
}

export function routeDescription(game) {
  const route=routeFor(game),en=getLanguage()==='en';
  const title=label(game.routeStop?.kind||'stairs');
  if(!route.length)return en?'No route to the stairs.':'Jalur ke tangga tidak ditemukan.';
  if(route.length===1 && game.routeStop)return title+(en?' nearby.':' di dekatmu.');
  if(route.length===1)return en?'You are at the stairs.':'Kamu sudah di tangga.';
  const step=route[1]-route[0],w=game.floor.w;
  const directions={
    1:['kanan bawah','lower right'],
    [-1]:['kiri atas','upper left'],
    [w]:['kiri bawah','lower left'],
    [-w]:['kanan atas','upper right'],
  };
  const direction=directions[step][en?1:0],distance=route.length-1;
  return en?`${title}: ${distance} tiles. Head toward the ${direction}.`:
    `${title}: ${distance} petak. Bergerak ke ${direction}.`;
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
  }else if(kind==='hunt'){
    ctx.moveTo(-r,-r);ctx.lineTo(0,-r*.4);ctx.lineTo(r,-r);ctx.lineTo(0,r);
    ctx.closePath();ctx.fillStyle=colors[kind];
  }else if(kind==='treasure'){
    ctx.rect(-r,-r*.75,2*r,1.5*r);ctx.fillStyle=colors[kind];
  }else if(kind==='party' || kind==='critical'){
    ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);
    ctx.closePath();ctx.fillStyle=kind==='party'?JADE:'#ff8678';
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
  const journey=floorJourney(f);
  const selected=g.routeStop?.kind||'stairs';
  const subtitle=en?`Floor ${g.depth}   ·   ${journey.visited}/${journey.total} rooms   ·   ${distance} tiles`:
    `Lantai ${g.depth}   ·   ${journey.visited}/${journey.total} ruang   ·   ${distance} petak`;
  lettering(ctx,subtitle,240,49,8,'#d9bc8a',{width:280});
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
    const zoom=Math.min(314/Math.max(1,maxU-minU),120/Math.max(1,(maxV-minV)*.5));
    g.chartFloor=f;
    g.chartBasis={zoom,x:240-(minU+maxU)*zoom*.5,y:124-(minV+maxV)*zoom*.25};
    g.chartPlan=g.buildMapCanvas(f,f.w*4,f.h*4,STONE,INK,4,0,0);
  }
  const basis=g.chartBasis,zoom=basis.zoom;
  const px=(x,y)=>basis.x+(x-y)*zoom,py=(x,y)=>basis.y+(x+y)*zoom*.5;
  ctx.save();
  ctx.transform(zoom/4,zoom/8,-zoom/4,zoom/8,basis.x,basis.y);
  ctx.drawImage(g.chartPlan,0,0);
  ctx.restore();
  drawJourney(ctx,f,basis);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(px(p.x,p.y),py(p.x,p.y));
  for(let i=1;i<route.length;i++){
    const tile=route[i];
    const x=tile%f.w+.5,y=Math.floor(tile/f.w)+.5;
    ctx.lineTo(px(x,y),py(x,y));
  }
  ctx.strokeStyle='#3d2b20';ctx.lineWidth=2.7;ctx.stroke();
  ctx.strokeStyle=routeColor(g);ctx.lineWidth=1.1;ctx.stroke();
  const mark=(kind,x,y,r)=>pin(ctx,kind,px(x,y),py(x,y),r);
  mark('gate',f.entrance.x+.5,f.entrance.y+.5,3);
  if(route.length)mark('stairs',f.stairs.x+.5,f.stairs.y+.5,4);
  if(g.tirta){
    ctx.globalAlpha=g.tirtaSpent?.48:1;
    mark('spring',g.tirta.x,g.tirta.y,3.3);ctx.globalAlpha=1;
  }
  if(g.session)for(const ally of g.allies){
    if(!availableAlly(ally))continue;
    const tracked=g.routeStop?.target===ally;
    if(tracked){
      ctx.beginPath();ctx.arc(px(ally.x,ally.y),py(ally.x,ally.y),7,0,Math.PI*2);
      ctx.strokeStyle='#ffebb5';ctx.lineWidth=1.1;ctx.stroke();
    }
    mark(critical(ally)?'critical':'party',ally.x,ally.y,tracked?5:3.8);
  }
  for(const i of [2,3]){
    if(g.session && i===3)continue;
    const kind=kindAt(g,i),target=selected===kind?g.routeStop.target:destination(g,kind);
    if(target)mark(kind,target.x,target.y,4);
  }
  mark('hero',p.x,p.y,3.4);
  const hint=selected==='hunt'?`${g.hunt.target.def.name}   ·   +${g.hunt.reward} ${en?'gold':'Koin'}`:
    selected==='party'?g.routeStop.target.name+'   ·   '+Math.ceil(g.routeStop.target.hp)+' / '+g.routeStop.target.maxHp+' HP':
    selected==='spring'?(en?'Restore 30% Health and Spirit':'Pulihkan 30% Darah dan Roh'):
    selected==='treasure'?(en?'Collect the marked item':'Ambil pusaka bertanda'):
    (en?'Choose a route   ·   Tap or use ← →':'Pilih tujuan   ·   Ketuk atau tekan ← →');
  lettering(ctx,hint,240,198,8.5,routeColor(g),{width:322});
  for(let i=0;i<4;i++){
    const kind=kindAt(g,i),lx=buttonLeft+i*buttonWidth;
    const active=selected===kind,available=destination(g,kind);
    const color=colors[kind];
    ctx.globalAlpha=available?1:.46;
    ctx.fillStyle=active?'#392616':'#0f0f11d9';
    ctx.fillRect(lx+2,buttonTop,buttonWidth-4,buttonHeight);
    ctx.strokeStyle=active?color:'#695139';
    ctx.lineWidth=active?1.2:.6;
    ctx.strokeRect(lx+2,buttonTop,buttonWidth-4,buttonHeight);
    pin(ctx,kind,lx+14,225,4);
    lettering(ctx,label(kind),lx+49,225,9,active?color:'#e4d7c0',{width:56});
    if(active)pin(ctx,'stairs',lx+buttonWidth/2,buttonTop+buttonHeight,2.6);
    ctx.globalAlpha=1;
  }
  ctx.restore();
}
