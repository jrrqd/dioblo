// Small ground paintings share a single atlas. All variation comes from the
// floor seed, independent of the gameplay RNG and the order chunks are seen.
import { FLOOR, mulberry32 } from './dungeon.js';
import { traceJourney, recentStep, DUST, WET, LEAF, RED } from './floor-journey.js';
import { paintInlay, GATE, SPRING, VAULT, DESCENT } from './floor-inlays.js';
import { torchPulse } from './fire.js';

const WATER=0, MOSS=1, BLOOD=2, BONES=3, RIPPLE=4, TRACK=5, INLAY=6;
const WIDTH=144, HEIGHT=80, COLUMNS=8, ROWS=7;
const TAU=2*Math.PI;
const plans=new WeakMap();
let atlas,remainsRequested=false;

// Water, growth, abandoned remains, wet colour and foliage colour.
// Higher rates apply at masonry edges, where damp and debris collect.
const regions={
  kraton:[0,0,0,'#95c6cb','#b6c688'],
  reruntuhan_kuil:[.035,.12,.017,'#8cb6be','#b2be6b'],
  makam_jeruk_purut:[.045,.11,.036,'#a7a0dd','#adab80'],
  hutan_larangan:[.064,.32,.013,'#89bc9d','#bbda58'],
  goa_nangka:[.048,.09,.022,'#c1bba2','#beaa5d'],
  kawah_bara:[.013,.025,.021,'#f19b68','#b17449'],
  sumur_abadi:[.14,.16,.013,'#63ecf4','#87d599'],
  pura_senja:[.025,.06,.025,'#f2a17b','#d3ac65'],
  akar_prahara:[.05,.26,.015,'#81cbc7','#a4c05e'],
  kadhaton_murni:[.024,.05,.028,'#b7a0de','#dfc082'],
};

function spot(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill();
}
function stroke(c,x,y,u,v,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function pool(c,r,blood){
  const phase=r()*TAU;
  c.beginPath();
  for(let i=0;i<64;i++){
    const a=i*TAU/64;
    const d=.76+.12*Math.sin(a*3+phase)+.075*Math.cos(a*7)+r()*.15;
    const x=Math.cos(a)*d*61,y=Math.sin(a)*d*26;
    if(i)c.lineTo(x,y);else c.moveTo(x,y);
  }
  c.closePath();
  if(!blood)c.globalAlpha=.66;
  c.strokeStyle=blood?'#3508108c':'#10282e65';c.lineWidth=blood?4:1.5;c.stroke();
  const wash=c.createLinearGradient(0,-25,0,28);
  wash.addColorStop(0,blood?'#450f12eb':'#0b1f29d9');
  wash.addColorStop(.55,blood?'#721212e6':'#245765bc');
  wash.addColorStop(1,blood?'#390b14d9':'#60999d70');
  c.fillStyle=wash;c.fill();
  c.save();c.clip();
  for(let i=0;i<49;i++){
    const x=r()*108-54,y=r()*48-24;
    const light=r()>.52;
    spot(c,x,y,1+r()*(blood?5:15),r()*1.4+.3,
      blood?(light?'#c242264f':'#21070b80'):(light?'#cdf9ff4d':'#05152370'),r()*.14-.07);
  }
  c.restore();
  if(!blood){
    c.globalAlpha=.46;
    for(let i=0;i<6;i++){
      const x=r()*40-24,y=6+r()*10;
      stroke(c,x,y,x+5+r()*14,y-.6,.85,'#cfeff3');
    }
    return;
  }
  for(let i=0;i<68;i++){
    const a=r()*TAU,d=32+r()*34;
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.53;
    spot(c,x,y,.7+5*r()**3,.4+1.9*r(),r()<.5?'#4e0a0ce6':'#8c1919c9',Math.atan2(y,x));
  }
}
function growth(c,r){
  for(let i=0;i<11;i++){
    const x=r()*92-46,y=(r()-.5)*(43-.42*Math.abs(x));
    spot(c,x,y,17,9,'#18200ecc');
    for(let j=0;j<39;j++){
      const a=r()*TAU,d=r()*15;
      const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d*.54;
      spot(c,u,v,r()*4+1,1+r()*2,r()<.5?'#485821':'#353f18');
      spot(c,u-1,v-1,1+r()*1.9,.5+r(),r()<.74?'#859646':'#bfbe69');
    }
    if(i<7)continue;
    for(let j=-2;j<=2;j++){
      const dx=j*6,dy=-6-r()*9;
      stroke(c,x,y,x+dx,y+dy,1.6,'#768135');
      for(let n=1;n<=4;n++){
        const u=x+dx*n/5,v=y+dy*n/5;
        spot(c,u-2,v,3,1.5,'#8f9c4b',.47);
        spot(c,u+2,v-1,3,1.5,'#bfbe64',-.57);
      }
    }
  }
}
// One compressed sheet supplies four poses. Bake their mirrored counterparts
// into the existing terrain texture, with the same draw cost as a blood pool.
function loadRemains(){
  if(typeof Image==='undefined')return;
  const image=new Image();
  image.onload=()=>{
    // WebGL caches textures by canvas identity. Swap the completed sheet once
    // so both renderers also pick up art that arrives after the first frame.
    const next=document.createElement('canvas');
    next.width=atlas.width;next.height=atlas.height;
    const c=next.getContext('2d');
    c.drawImage(atlas,0,0);
    c.imageSmoothingQuality='high';
    const cell=image.naturalWidth/2;
    for(let col=0;col<COLUMNS;col++){
      const pose=col%4;
      const w=[113,120,108,106][pose];
      const h=[67,65,55,66][pose];
      c.save();
      c.beginPath();c.rect(col*WIDTH,BONES*HEIGHT,WIDTH,HEIGHT);c.clip();
      c.translate((col+.5)*WIDTH,(BONES+.5)*HEIGHT);
      if(col>=4)c.scale(-1,1);
      c.rotate([-.075,.1,-.18,.055,.09,-.12,.19,-.085][col]);
      c.shadowColor='#100903ec';c.shadowBlur=4;c.shadowOffsetY=3;
      c.drawImage(image,(pose%2)*cell,Math.floor(pose/2)*cell+cell*.18,
        cell,cell*.69,-w/2,-h/2,w,h);
      c.restore();
    }
    atlas=next;
  };
  image.src=new URL('../assets/painted/tomb-remains.webp',import.meta.url).href;
}

// A quarter-cell per material. Bake the eight directions in the horizontal
// plane, then squash into the camera's 2:1 projection. The light rim on wet
// stones and droplets on blood prints stay below the actor shadow pass.
const prints=[
  ['#463226','#bd9760','#e0b778'],
  ['#173b49','#3f8490','#c0eef3'],
  ['#1c2c0e','#657435','#acbd61'],
  ['#380817','#811420','#d94437'],
];
function paintSteps(c,col,r){
  for(let kind=DUST;kind<=RED;kind++){
    const [deep,mid,glint]=prints[kind];
    c.save();
    c.translate(kind%2?36:-36,kind<2?-20:20);
    c.scale(1,.5);c.rotate(col*TAU/8);
    spot(c,5,0,13,9,deep);
    spot(c,-13,0,6,7,deep);
    spot(c,6,0,10,7,mid);
    spot(c,-13,0,5,5,mid);
    stroke(c,4,-6,12,-5,2,glint);
    for(let i=0;i<9;i++){
      const a=r()*TAU,d=14+r()*13;
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.8;
      if(kind===LEAF)spot(c,x,y,5,2,i%3?mid:glint,a+.5);
      else spot(c,x,y,1+r()*2,1+r(),i%3?mid:glint,a);
    }
    c.restore();
  }
}
function paintAtlas(){
  const sheet=document.createElement('canvas');
  sheet.width=WIDTH*COLUMNS;sheet.height=HEIGHT*ROWS;
  const c=sheet.getContext('2d');
  c.lineCap='round';
  for(let row=0;row<ROWS;row++)for(let col=0;col<COLUMNS;col++){
    const r=mulberry32(1337+row*45+col);
    c.save();c.translate((col+.5)*WIDTH,(row+.5)*HEIGHT);
    c.beginPath();c.rect(2-WIDTH/2,2-HEIGHT/2,WIDTH-4,HEIGHT-4);c.clip();
    if(row===WATER)pool(c,r,false);
    if(row===BLOOD){
      c.rotate((col%4-1.5)*.23);
      c.scale(.78+r()*.2,.48+r()*.44);
      pool(c,r,true);
    }
    if(row===MOSS)growth(c,r);
    if(row===BONES){
      c.globalAlpha=col%3===0 ? .78 : .46;
      c.scale(1,.85);
      pool(c,r,true);
      spot(c,0,3,48,14,'#130b0c99');
    }
    if(row===TRACK)paintSteps(c,col,r);
    if(row===INLAY)paintInlay(c,col,r);
    if(row===RIPPLE){
      for(let i=0;i<2;i++){
        const t=((col+i*4)%8)/8;
        c.globalAlpha=Math.sin(t*Math.PI)*.86;
        c.strokeStyle='#cff8ff';c.lineWidth=1.7;
        c.beginPath();c.ellipse(i?10:-10,i?-3:3,t*24+1,t*10+1,0,.2,5.7);c.stroke();
      }
    }
    c.restore();
  }
  return sheet;
}

function buildPlan(f,game){
  const [wet,green,dead,water,moss]=regions[f.biome.id];
  const colors=[water,moss,'#ffffff','#ffffff',water].map(hex=>{
    const n=parseInt(hex.slice(1),16);
    return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];
  });
  const chunks=new Map(),surfaces=new Uint8Array(f.tiles.length),r=mulberry32(f.seed^0x3ab159);
  const court=f.rooms?.find(room=>room.court);
  const nearbyPoses=new Uint8Array(f.tiles.length);
  const distance=new Uint8Array(8);
  const occupied=new Set((f.props||[]).map(p=>p.y*f.w+p.x));
  function add(x,y,row,width,col){
    // Preserve the central ritual seal and its damage warnings.
    if(court && (x-court.cx)**2+(y-court.cy)**2 < (court.half*.9)**2)return;
    if(row===WATER || row===MOSS || row===BLOOD)
      surfaces[y*f.w+x]=row===WATER?WET:row===MOSS?LEAF:RED;
    const key=(y>>3)*f.w+(x>>3);
    if(!chunks.has(key))chunks.set(key,[]);
    const d={x:x+.5,y:y+.5,row,col:col??Math.floor(r()*8),width,color:colors[row]||white};
    if(row===BONES){
      // Avoid repeating a silhouette nearby without advancing the floor RNG.
      distance.fill(255);
      for(let v=Math.max(0,y-4);v<=Math.min(f.h-1,y+4);v++)
        for(let u=Math.max(0,x-4);u<=Math.min(f.w-1,x+4);u++){
          const other=nearbyPoses[v*f.w+u]-1;
          if(other<0)continue;
          const dist=2*((u-x)-(v-y))**2+((u-x)+(v-y))**2;
          distance[other]=Math.min(distance[other],dist);
          distance[other^4]=Math.min(distance[other^4],dist+1);
        }
      for(let i=0;i<8;i++)if(distance[i]>distance[d.col])d.col=i;
      nearbyPoses[y*f.w+x]=d.col+1;
      d.width=[37,37,26,30][d.col%4]+(width-28)*.55;
    }
    chunks.get(key).push(d);
    return d;
  }
  // The Kraton has an authored plan. No random remains or dungeon debris
  // belong between attendants. Repeat the door and spring motifs at home.
  if(f.biome.id==='kraton'){
    add(f.entrance.x,f.entrance.y,INLAY,72,GATE);
    add(f.stairs.x,f.stairs.y,INLAY,44,DESCENT);
    for(const s of f.stations){
      if(s.id==='meditasi')add(Math.floor(s.x),Math.floor(s.y),INLAY,42,SPRING);
      if(s.id==='lumbung')add(Math.floor(s.x),Math.floor(s.y),INLAY,38,VAULT);
    }
    for(const [x,y] of f.pillars){
      for(const side of [0,1]){
        const mx=x+1+side,my=y+2-side;
        if(f.tiles[my*f.w+mx]===FLOOR)add(mx,my,MOSS,14+r()*6);
      }
    }
    for(const t of f.torches){
      const x=t.x+1,y=t.y+1;
      if(f.tiles[y*f.w+x]===FLOOR && Math.abs(f.stairs.x-x)+Math.abs(f.stairs.y-y)>2 && !f.stations.some(s=>(s.x-x-.5)**2+(s.y-y-.5)**2<2)){
        add(x,y,WATER,23).flame=t.x*2.371+t.y*5.183;
      }
    }
    return {chunks,surfaces};
  }
  if(f.layout!=='practice'){
    add(f.entrance.x,f.entrance.y,INLAY,66,GATE);
    if(!court)add(f.stairs.x,f.stairs.y,INLAY,61,DESCENT);
    const vault=f.items?.find(it=>it.chest);
    if(vault)add(vault.x,vault.y,INLAY,49,VAULT);
    if(game?.tirta)add(Math.floor(game.tirta.x),Math.floor(game.tirta.y),INLAY,57,SPRING);
  }
  for(let y=1;y<f.h-1;y++)for(let x=1;x<f.w-1;x++){
    const k=y*f.w+x;
    if(f.tiles[k]!==FLOOR || occupied.has(k))continue;
    if(Math.abs(x-f.entrance.x)+Math.abs(y-f.entrance.y)<2 ||
       Math.abs(x-f.stairs.x)+Math.abs(y-f.stairs.y)<2)continue;
    const edge=f.tiles[k-1]!==FLOOR || f.tiles[k+1]!==FLOOR || f.tiles[k-f.w]!==FLOOR || f.tiles[k+f.w]!==FLOOR;
    const roll=r(),waterLimit=wet*(edge ? .45 : .72),mossLimit=waterLimit+green*(edge ? 1 : .09);
    if(roll<waterLimit)add(x,y,WATER,edge?19:29+r()*13);
    else if(roll<mossLimit)add(x,y,MOSS,edge?20+r()*10:18);
    else if(roll<mossLimit+dead)add(x,y,r()<.42?BONES:BLOOD,23+r()*11);
  }
  for(const p of f.props||[])if(p.kind==='bones' && f.tiles[p.y*f.w+p.x]===FLOOR)add(p.x,p.y,BONES,31);
  // On damp floors, collect runoff in front of a few real braziers.
  // Advancing two tiles along both axes keeps reflections vertically aligned
  // with their flame in the fixed isometric camera.
  let count=0;
  if(wet>=.035 && f.layout!=='practice')for(const t of f.torches||[]){
    const x=t.x+2,y=t.y+2,k=y*f.w+x;
    if(x>=f.w || y>=f.h || f.tiles[k]!==FLOOR || f.tiles[k-f.w-1]!==FLOOR ||
       occupied.has(k) || surfaces[k] || (court && Math.abs(x-court.cx)<=court.half &&
       Math.abs(y-court.cy)<=court.half))continue;
    if(f.rooms?.some(room=>(room.cx-x)**2+(room.cy-y)**2<5))continue;
    const pool=add(x,y,WATER,31);
    if(pool)pool.flame=t.x*2.371+t.y*5.183;
    if(++count===6)break;
  }
  return {chunks,surfaces};
}

// Invert the 2:1 projection, putting the quad flat on the floor below
// character shadows. Compute the extents once, then emit both triangles in
// the renderer's ten-float layout without creating per-corner arrays.
function groundQuad(vertices,detail,row,col,width=detail.width,color=detail.color,opacity=1,size=1){
  const {x,y}=detail;
  const across=width/40,along=width*HEIGHT/WIDTH/20;
  const u0=(col*WIDTH+1)/atlas.width,u1=((col+size)*WIDTH-1)/atlas.width;
  const v0=(row*HEIGHT+1)/atlas.height,v1=((row+size)*HEIGHT-1)/atlas.height;
  const r=color[0],g=color[1],b=color[2];
  vertices.push(
    x-along-across,.012,y-along+across,u0,v0,opacity,r,g,b,-6.25,
    x-along+across,.012,y-along-across,u1,v0,opacity,r,g,b,-6.25,
    x+along+across,.012,y+along-across,u1,v1,opacity,r,g,b,-6.25,
    x-along-across,.012,y-along+across,u0,v0,opacity,r,g,b,-6.25,
    x+along+across,.012,y+along-across,u1,v1,opacity,r,g,b,-6.25,
    x+along-across,.012,y+along+across,u0,v1,opacity,r,g,b,-6.25
  );
}
const stepLifespan=[1.1,4,1.8,6], white=[1,1,1];
const projected={};
function renderDetails(ctx,batches,f,cam,time,settings,hero){
  if(!regions[f.biome?.id] || !f.entrance || !f.stairs)return;
  atlas ||= paintAtlas();
  if(f.biome.id!=='kraton' && !remainsRequested){
    remainsRequested=true;
    loadRemains();
  }
  if(!plans.has(f))plans.set(f,buildPlan(f.sceneryPlan?{...f,...f.sceneryPlan}:f,hero?.game));
  const {chunks,surfaces}=plans.get(f);
  const radius=Math.ceil(29/cam.zoom)+3;
  const animate=!settings.lowQuality && !settings.reducedMotion;
  const journey=traceJourney(f,hero,time,surfaces,animate);
  const scale=ctx?cam.canvasScale||1:1;
  const halfX=240/scale,halfY=135/scale;
  const frame=Math.floor(time*8);
  let vertices=batches?.get(atlas);
  if(ctx){ctx.save();ctx.imageSmoothingEnabled=true;}
  for(let y=Math.max(0,(cam.y-radius)>>3);y<=(cam.y+radius)>>3;y++){
    for(let x=Math.max(0,(cam.x-radius)>>3);x<=(cam.x+radius)>>3;x++){
      const chunk=chunks.get(y*f.w+x);
      if(!chunk)continue;
      for(const d of chunk){
        const dx=d.x-cam.x,dy=d.y-cam.y;
        const sx=240+(dx-dy)*10*cam.zoom+cam.shakeX,sy=135+(dx+dy)*5*cam.zoom+cam.shakeY;
        const w=d.width*cam.zoom,h=w*HEIGHT/WIDTH;
        if(Math.abs(sx-240)>halfX+w*.5 || Math.abs(sy-135)>halfY+h*.5)continue;
        // A drop breaks the surface for one second, then the water settles.
        // A footfall disturbs nearby water even between ambient drips.
        let phase=8;
        if(animate && d.row===WATER){
          if(hero?.anim==='walk' && (hero.x-d.x)**2+(hero.y-d.y)**2<.65 &&
             (d.lastStep===undefined || frame-d.lastStep>=8))d.lastStep=frame;
          const age=frame-d.lastStep;
          phase=age>=0 && age<8?age:(frame+d.col*7)%29;
        }
        const ripple=phase<8;
        const opacity=d.row===INLAY ? (d.col===SPRING && hero?.game?.tirtaSpent ? .26 : .76) : 1;
        if(ctx){
          if(opacity<1)ctx.globalAlpha=opacity;
          ctx.drawImage(atlas,d.col*WIDTH,d.row*HEIGHT,WIDTH,HEIGHT,sx-w/2,sy-h/2,w,h);
          if(opacity<1)ctx.globalAlpha=1;
          if(ripple)ctx.drawImage(atlas,phase*WIDTH,RIPPLE*HEIGHT,WIDTH,HEIGHT,sx-w/2,sy-h/2,w,h);
        }else{
          if(!vertices){vertices=[];batches.set(atlas,vertices);}
          groundQuad(vertices,d,d.row,d.col,d.width,d.color,opacity);
          if(ripple)groundQuad(vertices,d,RIPPLE,phase);
        }
        if(d.flame!==undefined && !settings.lowQuality){
          const col=4+((d.col+(animate?frame:0))%4);
          const alpha=animate ? .62*torchPulse(time,d.flame) : .62;
          if(ctx){
            ctx.globalAlpha=alpha;
            ctx.drawImage(atlas,col*WIDTH,INLAY*HEIGHT,WIDTH,HEIGHT,sx-w/2,sy-h/2,w,h);
            ctx.globalAlpha=1;
          }else groundQuad(vertices,d,INLAY,col,d.width,white,alpha);
        }
      }
    }
  }
  if(animate)for(let n=Math.min(10,journey.count)-1;n>=0;n--){
    const s=recentStep(journey,n);
    const age=(time-s.at)/stepLifespan[s.material];
    if(!s.strength || age<0 || age>=1)continue;
    const p=cam.project(s.x,s.y,projected);
    if(Math.abs(p.x-240)>halfX+8 || Math.abs(p.y-135)>halfY+5)continue;
    const alpha=s.strength*(1-age*age)*(1-n*.08);
    const col=s.dir+(s.material%2)*.5,row=TRACK+(s.material<2?0:.5);
    const width=s.material===LEAF?9:7.2;
    if(ctx){
      const w=width*cam.zoom,h=w*HEIGHT/WIDTH;
      ctx.globalAlpha=alpha;
      ctx.drawImage(atlas,col*WIDTH,row*HEIGHT,WIDTH/2,HEIGHT/2,p.x-w/2,p.y-h/2,w,h);
    }else{
      if(!vertices){vertices=[];batches.set(atlas,vertices);}
      groundQuad(vertices,s,row,col,width,white,alpha,.5);
    }
  }
  if(ctx)ctx.restore();
}
export function drawBiomeDetails(ctx,f,cam,time,settings,hero){
  renderDetails(ctx,null,f,cam,time,settings,hero);
}
export function batchBiomeDetails(batches,f,cam,time,settings,hero){
  renderDetails(null,batches,f,cam,time,settings,hero);
}
