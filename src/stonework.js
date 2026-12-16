import {forestEdge,overgrowth} from './forest-edge.js';
// Only the two faces turned towards the orthographic camera can be seen.
// The other sides, and faces shared between level neighbours, never reach the GPU.
const palettes = {
  makam_jeruk_purut:[0x887e9f,0x7f8193,0x9589a3,0x74708c],
  hutan_larangan:[0x608260,0x738a54,0x556e49,0x7b8765],
  kawah_bara:[0x745553,0x614a4b,0x795c52,0x644b4c],
  pura_senja:[0xa76753,0xb08163,0x9f5a50,0x9c7664],
  reruntuhan_kuil: [0x849498,0x758588,0x898887,0x858e95],
  goa_nangka: [0x986f59,0x85745e,0x9b8067,0x91775d],
  sumur_abadi: [0x558e9a,0x61879c,0x578396,0x577f89],
  akar_prahara: [0x698165,0x69795e,0x597468,0x677964],
  kadhaton_murni: [0x946a7d,0x957985,0xa38a83,0x82657a]
};

function shade(hex, light) {
  return [(hex>>16)*light/255, (hex>>8&255)*light/255, (hex&255)*light/255];
}

// Stepped candi towers share the terrain buffer. Build only the two
// camera-facing sides and the cap, once when the chunk is first visible.
function spire(m,x,z,size,height) {
  let y=.8;
  for(const [bottom,top,rise,tone] of [
    [1,.91,.28,0x62616a],[.83,.72,1.05,0x514e51],[.93,.96,.14,0x96724d],
    [1,.71,.33,0x414453],[.78,.53,.32,0x5d5551],[.6,.32,.31,0x63594d],
    [.32,.09,.48,0x917042]
  ]){
    const b=bottom*size,t=top*size,h=y+rise*height;
    const a=[x-b,y,z+b],c=[x+b,y,z+b],d=[x+b,y,z-b];
    const A=[x-t,h,z+t],C=[x+t,h,z+t],D=[x+t,h,z-t],B=[x-t,h,z-t];
    m.tri(a,c,C,tone,2);m.tri(a,C,A,tone,2);
    m.tri(c,d,D,tone,2);m.tri(c,D,C,tone,2);
    m.tri(A,C,D,tone,2);m.tri(A,D,B,tone,2);
    y=h;
  }
}

function slab(data, x, z, h, stone, edges) {
  const a = [x,h,z], b = [x+1,h,z], c = [x+1,h,z+1], d = [x,h,z+1];
  const [north,east,south,west] = edges;
  const tint = (left,right)=>shade(stone,1-.34*(left+right));
  const ca=tint(west,north), cb=tint(north,east), cc=tint(east,south), cd=tint(south,west);
  // Material code 2 is andesite. Vertex colours bake in wall contact shadows.
  for (const [point,color] of [[a,ca],[c,cc],[b,cb],[a,ca],[d,cd],[c,cc]]) {
    data.push(...point,0,1,0,...color,2);
  }
}

function masonry(data, x, z, low, high, side, stone) {
  const nx=side?1:0, nz=1-nx;
  const base=shade(stone,low<0?.22:.39), rim=shade(stone,.82);
  const a=[x,low,z], b=[x+nz,low,z+nx], c=[x+nz,high,z+nx], d=[x,high,z];
  for (const [point,color] of [[a,base],[b,base],[c,rim],[a,base],[c,rim],[d,rim]]) {
    data.push(...point,nx,0,nz,...color,2);
  }
}

export function buildTile(m,f,x,z) {
  const index=z*f.w+x, tile=f.tiles[index];
  if(!tile)return;
  const neighbours=[f.tiles[index-f.w],x+1<f.w?f.tiles[index+1]:0,f.tiles[index+f.w],x?f.tiles[index-1]:0];
  const wall=tile===2, h=wall?.8:0;
  const noise=(Math.imul(x,73)^Math.imul(z,151))>>>0;
  // Use high bits for stone tint. Low bits alone repeat every four slabs.
  const mineral=Math.imul(noise^f.seed,0x9e3779b1)>>>30;
  const palette=palettes[f.biome?.id] || palettes.reruntuhan_kuil;
  const stone=wall?(f.biome?.id!==f.biome?.tile?palette[1]:0x65777c):palette[mineral];
  slab(m.data,x,z,h,stone,neighbours.map(n=>Number(!wall && n===2)));
  for(const side of [true,false]) {
    const next=neighbours[side?1:2];
    if(next===2 || (!wall && next===1))continue;
    masonry(m.data,x+Number(side),z+Number(!side),next===1?0:-2.2,h,side,stone);
  }
  if(!wall)return;
  if(f.breakables?.has(index)){
    // A split across the cap and down the exposed face catches the torchlight.
    const shift=(noise%7-3)*.06;
    const seam=[[.08,.8,.41+shift],[.52,.8,.57],[.65,.8,.35+shift],[1,.8,.55],[1,.49,.41+shift],[1,.16,.65]];
    if(neighbours[1]!==1)seam.length=4;
    for(let i=1;i<seam.length;i++){
      const point=(v,d)=>[x+v[0]+(i>=4?.008:0),v[1]+(i<4?.008:0),z+v[2]+d];
      for(const [width,color,light] of [[.067,0x221812,0],[.025,0xce7238,.26]]){
        const a=seam[i-1],b=seam[i];
        const lift=width<.05?.006:0;
        const edge=(v,d)=>{const p=point(v,d);p[i<4?1:0]+=lift;return p;};
        m.tri(edge(a,-width),edge(a,width),edge(b,width),color,light);
        m.tri(edge(a,-width),edge(b,width),edge(b,-width),color,light);
      }
    }
    return;
  }
  if(f.biome?.id==='kraton'){
    // Keep tall silhouettes on the far parapets, away from the NPCs.
    if((x===1 && z%6===1)||(z===1 && x%6===1)){
      spire(m,x,z,.97,(x+z)%12===2?1.95:1.45);
    }else if((x===1 && z%6===4)||(z===1 && x%6===4)){
      m.monuments.push({x,y:z,kind:0,size:40,base:.78});
    }else if(f.pillars?.some(([i,j])=>i===x && j===z)){
      spire(m,x+1,z+1,.84,.21);
    }
    return;
  }
  if(f.sentinels?.some(t=>t.x===x && t.y===z)){
    m.monuments.push({x:x+.5,y:z+.5,kind:0,size:31,base:.75});
    return;
  }
  const room=f.rooms?.at(-1);
  if(room?.court && Math.abs(x-room.cx)<=9 && Math.abs(z-room.cy)<=9)return;
  if(f.biome?.id==='hutan_larangan'){
    const grove=forestEdge(f).get(index);
    if(!f.torches.some(t=>t.x===x && t.y===z))overgrowth(m,f,x,z,grove);
    if(grove){
      m.monuments.push(...grove);
      return;
    }
  }
  const plan=f.sceneryPlan||f;
  const fixed=plan===f?neighbours:[plan.tiles[index-f.w],x+1<f.w?plan.tiles[index+1]:0,plan.tiles[index+f.w],x?plan.tiles[index-1]:0];
  const corner=fixed.some((n,i)=>n===1 && fixed[(i+1)%4]===1);
  const behind=fixed[1]===1 || fixed[2]===1;
  const landmark=f.biome?.tile!==f.biome?.id;
  const ridge=(fixed[1]===1 && !fixed[3]) || (fixed[2]===1 && !fixed[0]);
  if(ridge && fixed[0]!==1 && fixed[3]!==1 && (corner || (x+z)%5===0) && f.biome?.id!=='hutan_larangan' &&
     !f.torches?.some(t=>t.x===x && t.y===z)){
    spire(m,x+.5,z+.5,.57,1.03+mineral*.18);
    return;
  }
  if(behind && !plan.props?.some(p=>Math.abs(p.x-x)+Math.abs(p.y-z)<=1) && (landmark ? noise%7===0 || (corner && noise%3===0) : corner ? noise%4===0 : noise%9===0) && !f.torches?.some(t=>Math.abs(t.x-x)+Math.abs(t.y-z)<=1)) {
    if(f.biome?.id==='hutan_larangan'){
      if(corner && noise%5===0)m.monuments.push({x:x+.5,y:z+.5,kind:1,size:24,base:.76});
      return;
    }
    const kind=landmark?((noise>>>4)%2):corner?3:noise%3===0?1:0;
    m.monuments.push({x:x+.5,y:z+.5,kind,size:landmark?(kind===1?30:32):corner?25:kind===0?43:28,base:.72});
  }
}
