// A grove belongs to the bank behind a run of masonry. Pick the whole
// floor at once so two neighbouring mesh chunks cannot plant the same gap.
import {FLOOR,WALL,mulberry32} from './dungeon.js';
import {frames} from './nusantara-art.js';
import {WALL_H} from './config.js';

const banks=new WeakMap();
export function forestEdge(f){
  if(banks.has(f))return banks.get(f);
  const edge=new Map();
  banks.set(f,edge);
  if(f.biome?.id!=='hutan_larangan' || f.layout==='practice')return edge;
  const {w,h}=f,plan=f.sceneryPlan||f;
  const at=(x,y)=>x>=0 && y>=0 && x<w && y<h?plan.tiles[y*w+x]:0;
  const fixed=[...f.torches,...plan.props,f.stairs,...(f.sentinels||[])];
  const court=f.rooms.find(r=>r.court);
  const random=mulberry32(f.seed^0x4e85bc),candidates=[],trees=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const id=y*w+x;
    if(f.tiles[id]!==WALL || f.breakables?.has(id) || at(x-1,y-1)!==0)continue;
    if(at(x+1,y)!==FLOOR && at(x,y+1)!==FLOOR && at(x+1,y+1)!==FLOOR)continue;
    if(court && Math.abs(x-court.cx)<=9 && Math.abs(y-court.cy)<=9)continue;
    if(fixed.some(t=>(t.x-x)**2+(t.y-y)**2<=4))continue;
    // Prefer deep soil at the shoulders of a room. Keep narrow gaps low.
    let depth=1;
    while(depth<5 && at(x-depth-1,y-depth-1)===0)depth++;
    candidates.push({x,y,depth,priority:random()+depth*.15});
  }
  candidates.sort((a,b)=>b.priority-a.priority);
  for(const {x,y,depth} of candidates){
    const id=y*w+x;
    const near=trees.some(t=>{
      const dx=t.x-x,dy=t.y-y;
      return ((dx-dy)/6.5)**2+((dx+dy)/10)**2<1;
    });
    const tree=depth>=2 && !near;
    if(!tree && random()>.27)continue;
    const parts=[];
    function plant(kind,side,back,size,width,base,tone){
      parts.push({kind,x:x+.5+side-back,y:y+.5-side-back,base,size,width,tone,
        mirror:random()<.5,forest:true});
    }
    if(tree){
      trees.push({x,y});
      const size=31+random()*13+depth*3.5;
      plant(0,(random()-.5)*.32,.65,size,.75+random()*.36,.19,.76+random()*.16);
    }
    // Ferns overlap both the buried root collar and the cap stones. Their
    // shallow shadows break up the straight boundary between the two.
    const side=random()<.5?1:-1;
    plant(3,side*.29,.15,9+random()*8,1.12,.72,.72+random()*.22);
    if(tree || random()<.38)plant(3,-side*.39,.22,6+random()*6,1.3,.69,.69+random()*.15);
    if(tree){
      const skirt=parts[0].size*parts[0].width/49;
      plant(3,side*skirt*.78,.36,8+random()*6,1.5,.22,.68);
      plant(3,-side*skirt*.82,.35,7+random()*6,1.55,.24,.78);
    }
    edge.set(id,parts);
  }
  return edge;
}

// Canvas shares the placement and painted atlas with the depth-tested pass.
let foliage;
export function drawBank(ctx,f,x,y,px,py){
  const parts=forestEdge(f).get(y*f.w+x);
  if(!parts)return;
  if(typeof Image==='undefined')return;
  if(!foliage){
    foliage=new Image();
    foliage.src=new URL('../assets/painted/relics.webp',import.meta.url).href;
  }
  if(!foliage.complete || !foliage.naturalWidth)return;
  ctx.save();
  ctx.translate(px,py-WALL_H);
  // Layered dappled canopy & root-collar contact shade so trees feel deeply anchored.
  ctx.fillStyle='#08140982';
  ctx.beginPath();ctx.ellipse(0,0,12,4.2,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#0d1f0d52';
  ctx.beginPath();ctx.ellipse(0,-1.5,17,5.6,0,0,Math.PI*2);ctx.fill();
  for(const p of parts){
    const [sx,sy,w,h]=frames[13][p.kind===0?1:3];
    const width=p.size*p.width*w/h;
    ctx.save();
    ctx.translate((p.x-p.y-x+y)*10,p.kind===0?2:0);
    if(p.mirror)ctx.scale(-1,1);
    ctx.drawImage(foliage,sx,sy,w,h,-width/2,-p.size,width,p.size);
    ctx.restore();
  }
  // Continue the roots down the taller Canvas wall.
  const seed=x*31+y*3;
  for(let i=0;i<4;i++){
    const u=i*3-5,v=5-Math.abs(u)*.5,l=5+(seed+i*7)%15;
    ctx.beginPath();ctx.moveTo(u*.5,-1);ctx.lineTo(u,v);
    ctx.lineTo(u-1,v+l*.45);ctx.lineTo(u+1,v+l*.69);ctx.lineTo(u,v+l);
    ctx.strokeStyle='#221c11';ctx.lineWidth=1.2;ctx.stroke();
    ctx.strokeStyle=i%2?'#648333':'#976b43';ctx.lineWidth=.56;ctx.stroke();
    ctx.fillStyle='#465624';
    ctx.beginPath();ctx.ellipse(u,v,2,1.3,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

// Root ribbons run over the coping and turn down its exposed face. The
// shorter ivy strands grow along the outside cliffs as well as the groves.
export function overgrowth(m,f,x,z,grove){
  const tiles=(f.sceneryPlan||f).tiles,id=z*f.w+x;
  const r=mulberry32(f.seed^Math.imul(id,0x64a7));
  for(const east of [true,false]){
    const next=east?(x+1<f.w?tiles[id+1]:0):tiles[id+f.w]||0;
    if(next===WALL || (!grove && (next || r()>.32)))continue;
    const root=grove?.[0].kind===0;
    const count=root?3:1+Math.floor(r()*3);
    const offset=.2+.6*r();
    const cx=east?x+.79:x+offset,cz=east?z+offset:z+.79;
    m.monuments.push({kind:3,x:cx,y:cz,size:4+r()*5,width:1.55,mirror:r()<.5,base:.79,
      forest:true,tone:.66+r()*.2});
    const xyz=(u,h,d)=>east?[x+d,h,z+u]:[x+u,h,z+d];
    for(let i=0;i<count;i++){
      const start=Math.max(.08,Math.min(.92,offset+(i-count*.5)*.21+.12*r()));
      const length=(next ? .63 : 2.25)*(.38+.62*r());
      const width=.036+.03*r();
      const line=[[root ? .49 : start,.814,root ? .39 : .73],[start+.05,.832,.82],[start,.827,1.025],
        [start+r()*.17-.085,.8-length*.35,1.04],[start,.8-length*.72,1.027],
        [start+r()*.28-.14,.8-length,1.02]];
      let last;
      for(let j=0;j<line.length;j++){
        const [u,h,d]=line[j],w=width*(1-j/6);
        const left=xyz(u-w,h,d),right=xyz(u+w,h,d);
        if(last){
          const tint=root?0x885934:0x577130;
          m.tri(last[0],last[1],left,tint,.12);
          m.tri(left,last[1],right,tint,.12);
          if(j>=2 && (!root || i>0) && r()>.24){
            const v=xyz(u+.06+.13*r(),h+.08,d+.04);
            if(r()<.57)m.tri(left,v,xyz(u+.045,h-.12,d+.065),0x789e39,.27);
            else m.tri(right,xyz(u-.17,h+.035,d+.045),xyz(u-.09,h-.1,d+.09),0x576d21,.23);
          }
        }
        last=[left,right];
      }
    }
  }
}
