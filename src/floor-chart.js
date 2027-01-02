import { bfsDistances, WALL } from './dungeon.js';
import { drawJourney, floorJourney } from './floor-journey.js';
import { getLanguage, t } from './i18n.js';
import { lettering, painting, rule } from './scenes/menu-art.js';

const INK='#211e1c', STONE='#91836b', AMBER='#efc079', JADE='#8de4cd';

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
     (kind==='hunt' && target!==g.hunt?.target) ||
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

const buttonLeft=68,buttonWidth=86,buttonTop=206,buttonHeight=38;
// Hit-test the same diamond projection used for drawing. A generous
// touch radius is safe because we choose the closest visible symbol.
function chartPinAt(g,p){
  const b=g.chartBasis;
  if(!b || g.chartFloor!==g.floor || p.y<56 || p.y>193)return null;
  let best=null,distance=19*19;
  if(b.pins){
    for(let i=0;i<b.count;i++){
      const m=b.pins[i],d=(p.x-m.x)**2+(p.y-m.y)**2;
      if(d<distance){best=m;distance=d;}
    }
    return best;
  }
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
      g.audio.play(!hit.locked && selectRoute(g,hit.kind,hit.target)?'hover':'error');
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

// The medallion on a route button carries the same silhouette as its map pin.
// Coordinates are in chart units so the symbols stay legible on larger floors.
const gold='#ffd487',ivory='#fff1cd',rim='#100e0c',slate='#18191a';
function ring(ctx,r,fill,stroke,width=1){
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();
}

function seal(ctx,kind,x,y,selected=false,locked=false){
  ctx.save();ctx.translate(x,y);
  const ink=locked?'#e2d6bf':colors[kind]||ivory;
  if(selected){
    ring(ctx,9.2,rim,rim,1.6);
    ring(ctx,8.7,'#453019',gold,1.3);
  }
  ring(ctx,6.8,rim,rim,2.3);
  ring(ctx,6.7,slate,selected?gold:ink,.9);
  ctx.fillStyle=ctx.strokeStyle=ink;
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=1.45;
  ctx.beginPath();
  if(locked){
    ctx.arc(0,-1.6,2.3,Math.PI,2*Math.PI);ctx.lineTo(2.3,0);ctx.stroke();
    ctx.fillRect(-3.5,-1,7,5);ctx.fillStyle=rim;ctx.fillRect(-.7,.3,1.4,2.5);
  }else if(kind==='stairs'){
    ctx.moveTo(-4,3);ctx.lineTo(-1.5,3);ctx.lineTo(-1.5,0);
    ctx.lineTo(1,0);ctx.lineTo(1,-3);ctx.lineTo(3.8,-3);ctx.stroke();
  }else if(kind==='spring'){
    ctx.moveTo(0,-4.8);ctx.bezierCurveTo(10,7,-10,7,0,-4.8);ctx.fill();
    ctx.strokeStyle=slate;ctx.beginPath();ctx.arc(0,.5,1.7,.3,1.8);ctx.stroke();
  }else if(kind==='treasure'){
    ctx.moveTo(-4.4,-.8);ctx.quadraticCurveTo(-4.4,-4.6,0,-4);
    ctx.quadraticCurveTo(4.4,-4.6,4.4,-.8);ctx.fill();
    ctx.fillRect(-4.4,.4,8.8,3.1);ctx.fillRect(-1.3,-1.4,2.6,2.6);
    ctx.fillStyle=rim;ctx.fillRect(-.6,-.5,1.2,2.2);
  }else if(kind==='hunt'){
    ctx.moveTo(-4.8,-3.9);ctx.lineTo(0,-1.9);ctx.lineTo(4.8,-3.9);
    ctx.lineTo(2,2.5);ctx.lineTo(0,4.6);ctx.lineTo(-2,2.5);ctx.fill();
    ctx.fillStyle=rim;ctx.fillRect(-2.4,-.7,1.6,1.5);ctx.fillRect(.8,-.7,1.6,1.5);
  }else if(kind==='party'){
    ctx.arc(0,-2.2,2.2,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(0,4,3.9,Math.PI,2*Math.PI);ctx.fill();
  }else if(kind==='critical'){
    ctx.fillStyle='#ffaca0';ctx.fillRect(-1.45,-4.5,2.9,9);ctx.fillRect(-4.5,-1.45,9,2.9);
  }
  ctx.restore();
}

function heroPin(ctx,x,y){
  ctx.save();ctx.translate(x,y);
  ring(ctx,5.4,'#10312d',rim,2);
  ring(ctx,5.2,'#10312d',JADE,1);
  ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(3.5,3);ctx.lineTo(0,1.4);ctx.lineTo(-3.5,3);
  ctx.fillStyle=ivory;ctx.fill();ctx.restore();
}

// Offset crowded pins without moving the destination. Reuse the same positions
// for touch hit-testing and connect a displaced seal to its actual tile.
function placePin(basis,kind,target,x,y,selected,locked=false){
  const pins=basis.pins;
  const m=pins[basis.count] ||= {};
  const radius=selected?10:8;
  let best=-Infinity;
  for(let i=0;i<25;i++){
    const d=i?(i<=8?17:32):0,angle=(i-1)*Math.PI/(i<=8?4:8);
    const u=x+d*Math.cos(angle),v=y+d*Math.sin(angle);
    if(v<61+radius || v>187-radius || u<65 || u>415)continue;
    let gap=Math.hypot(u-basis.heroX,v-basis.heroY)-radius-6;
    for(let j=0;j<basis.count;j++){
      const prev=pins[j];
      gap=Math.min(gap,Math.hypot(u-prev.x,v-prev.y)-radius-prev.radius);
    }
    if(gap>best){best=gap;m.x=u;m.y=v;}
    if(gap>=0)break;
  }
  m.kind=kind;m.target=target;m.anchorX=x;m.anchorY=y;m.radius=radius;
  m.selected=selected;m.locked=locked;
  basis.count++;
}

function routeButton(ctx,g,kind,x,active,available,en){
  const top=buttonTop,h=buttonHeight,w=buttonWidth-4;
  const edge=active?gold:available?'#bd9460':'#968772';
  const status=active?(en?'Selected':'Terpilih'):available?(en?'Available':'Tersedia'):
    kind==='spring' && g.tirtaSpent?(en?'Used':'Terpakai'):
    kind==='hunt' && g.hunt?.target.dead?(en?'Complete':'Selesai'):
    kind==='party'?(en?'No allies':'Sendiri'):(en?'Unavailable':'Tak tersedia');
  ctx.fillStyle=active?'#432a14':available?'#171718':'#131417';
  ctx.fillRect(x,top,w,h);
  ctx.strokeStyle=edge;ctx.lineWidth=active?1.4:.85;
  ctx.strokeRect(x,top,w,h);
  if(active){
    ctx.lineWidth=.55;ctx.strokeStyle='#bc874b';ctx.strokeRect(x+2,top+2,w-4,h-4);
    ctx.beginPath();ctx.moveTo(x+w/2-5,top);ctx.lineTo(x+w/2,top+4);ctx.lineTo(x+w/2+5,top);
    ctx.fillStyle=gold;ctx.fill();
  }
  seal(ctx,kind,x+14,top+h/2,active,!available);
  lettering(ctx,label(kind),x+50,top+12,11,active?gold:ivory,{width:54,serif:true});
  lettering(ctx,status,x+50,top+25,8.4,active?ivory:available?'#e9c992':'#c9c3b6',{width:54});
}

function arrows(ctx,route,basis,w){
  // Sparse chevrons on long straight runs. Never point through a corner.
  const z=basis.zoom;
  ctx.strokeStyle=rim;ctx.fillStyle=ivory;ctx.lineWidth=1.2;
  for(let i=1;i<route.length;){
    const step=route[i]-route[i-1],start=route[i-1];
    let end=i;
    while(end+1<route.length && route[end+1]-route[end]===step)end++;
    const dx=step===1?1:step===-1?-1:0,dy=dx?0:Math.sign(step);
    const length=(end-i+1)*z*Math.sqrt(1.25);
    const count=Math.floor(length/32);
    if(count){
      ctx.save();
      const x=start%w+.5,y=Math.floor(start/w)+.5;
      ctx.translate(basis.x+(x-y)*z,basis.y+(x+y)*z*.5);
      ctx.rotate(Math.atan2((dx+dy)*.5,dx-dy));
      for(let j=0;j<count;j++){
        const u=length*(j+.5)/count;
        ctx.beginPath();ctx.moveTo(u+3.6,0);ctx.lineTo(u-2.8,-3.6);
        ctx.lineTo(u-1.6,0);ctx.lineTo(u-2.8,3.6);ctx.closePath();ctx.stroke();ctx.fill();
      }
      ctx.restore();
    }
    i=end+1;
  }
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
  // Shade only the title band. At large type the upper strokes otherwise
  // cross the gold filigree at the top of the painted frame.
  const shade=ctx.createLinearGradient(0,19,0,58);
  shade.addColorStop(0,'#0c0d1000');shade.addColorStop(.1,'#0c0d10d9');
  shade.addColorStop(.75,'#0c0d1077');shade.addColorStop(1,'#0c0d1000');
  ctx.fillStyle=shade;ctx.fillRect(108,19,264,39);
  const zone=t(f.biome.name);
  lettering(ctx,zone,240,34,14,'#f2dfbb',{serif:true,width:251});
  const distance=Math.max(0,route.length-1);
  const journey=floorJourney(f);
  const selected=g.routeStop?.kind||'stairs';
  const subtitle=en?`Floor ${g.depth}   ·   ${journey.visited}/${journey.total} rooms   ·   ${distance} tiles`:
    `Lantai ${g.depth}   ·   ${journey.visited}/${journey.total} ruang   ·   ${distance} petak`;
  lettering(ctx,subtitle,240,49,9,'#f3d5a3',{width:280});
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
    const zoom=Math.min(314/Math.max(1,maxU-minU),104/Math.max(1,(maxV-minV)*.5));
    g.chartFloor=f;
    g.chartBasis={zoom,pins:[],count:0,x:240-(minU+maxU)*zoom*.5,y:124-(minV+maxV)*zoom*.25};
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
  ctx.strokeStyle=rim;ctx.lineWidth=4.1;ctx.stroke();
  ctx.strokeStyle=gold;ctx.lineWidth=1.9;ctx.stroke();
  arrows(ctx,route,basis,f.w);
  basis.count=0;basis.heroX=px(p.x,p.y);basis.heroY=py(p.x,p.y);
  const gate=f.entrance;
  ctx.fillStyle=ivory;ctx.strokeStyle=rim;ctx.lineWidth=1.4;
  const gx=px(gate.x,gate.y),gy=py(gate.x+.5,gate.y+.5);
  ctx.fillRect(gx-2.5,gy-2.5,5,5);ctx.strokeRect(gx-2.5,gy-2.5,5,5);
  const add=(kind,target,active)=>{
    const t=kind==='stairs'?1:0;
    placePin(basis,kind,target,px(target.x,target.y),py(target.x,target.y)+t*zoom*.5,active);
  };
  if(route.length)add(selected,g.routeStop?.target||f.stairs,true);
  for(let i=0;i<4;i++){
    const kind=kindAt(g,i);
    if(kind==='party'){
      for(const ally of g.allies)if(availableAlly(ally)&&ally!==g.routeStop?.target)add(kind,ally,false);
    }else if(kind!==selected){
      const target=destination(g,kind);
      if(target)add(kind,target,false);
      else if(kind==='spring' && g.tirta)placePin(basis,kind,g.tirta,px(g.tirta.x,g.tirta.y),py(g.tirta.x,g.tirta.y),false,true);
    }
  }
  for(let i=0;i<basis.count;i++){
    const m=basis.pins[i];
    if(m.x===m.anchorX && m.y===m.anchorY)continue;
    ctx.beginPath();ctx.moveTo(m.x,m.y);ctx.lineTo(m.anchorX,m.anchorY);
    ctx.strokeStyle=rim;ctx.lineWidth=2.6;ctx.stroke();
    ctx.strokeStyle=ivory;ctx.lineWidth=1;ctx.stroke();
  }
  for(let i=basis.count-1;i>=0;i--){
    const m=basis.pins[i];
    seal(ctx,m.kind==='party'&&critical(m.target)?'critical':m.kind,m.x,m.y,m.selected,m.locked);
  }
  heroPin(ctx,basis.heroX,basis.heroY);
  const hint=selected==='hunt'?`${g.hunt.target.def.name}   ·   +${g.hunt.reward} ${en?'gold':'Koin'}`:
    selected==='party'?g.routeStop.target.name+'   ·   '+Math.ceil(g.routeStop.target.hp)+' / '+g.routeStop.target.maxHp+' HP':
    selected==='spring'?(en?'Restore 30% Health and Spirit':'Pulihkan 30% Darah dan Roh'):
    selected==='treasure'?(en?'Collect the marked item':'Ambil pusaka bertanda'):
    (en?'Choose a route   ·   Tap or use ← →':'Pilih tujuan   ·   Ketuk atau tekan ← →');
  lettering(ctx,hint,240,195,9.5,ivory,{width:322});
  for(let i=0;i<4;i++){
    const kind=kindAt(g,i),available=kind==='stairs'?route.length>0:!!destination(g,kind);
    routeButton(ctx,g,kind,buttonLeft+2+i*buttonWidth,selected===kind && available,available,en);
  }
  ctx.restore();
}
