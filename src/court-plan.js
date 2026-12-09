// One architectural footprint per guardian, normalized to an 8-tile reference
// radius so Practice (19x19) and grand Campaign sanctuaries (23x23) share
// identical iconic silhouettes while keeping the inner combat floor wide open.
const profiles={
  // Octagonal war-fortress with cardinal bastion alcoves
  buto_ijo:(a,b)=>(Math.max(a,b)<=7.3 && a+b<=11.4) || (Math.max(a,b)<=8.1 && Math.min(a,b)<=2.2),
  // Haunted lotus court with four corner mourning shrines
  sundel_bolong:(a,b)=>a*a+b*b<=45 || (a-4.4)**2+(b-4.4)**2<=12.5,
  // Cruciform pelinggih temple courtyard with stepped ritual wings
  rangda:(a,b)=>Math.max(a,b)<=6.3 || (Math.max(a,b)<=8.2 && Math.min(a,b)<=3.3),
  // Diamond ceremonial dance stage with corner drummer alcoves
  bujang_ganong:(a,b)=>a+b<=10.6 && Math.max(a,b)<=8.2 && (a+b<=9.4 || Math.min(a,b)>=3.6),
  // Tidal amphitheater with cardinal sea-gates and corner grottos
  nyai_roro_kidul:(a,b)=>a*a+b*b<=47 || (Math.max(a,b)<=8.2 && Math.min(a,b)<=2.4) || (a-5.1)**2+(b-5.1)**2<=5.2,
  // Colossal eclipse rotunda with eight outer sundial notches
  batara_kala:(a,b)=>a*a+b*b<=63 || (Math.max(a,b)<=8.2 && Math.min(a,b)<=1.6),
};

const FLOOR=1,WALL=2;
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
export const arenaSize=21;
export function carveCourt(f,id,cx,cy,requestedHalf) {
  const shape=profiles[id] || profiles.buto_ijo;
  const maxHalf=Math.max(6,Math.min(cx-1,cy-1,f.w-2-cx,f.h-2-cy));
  const half=Math.min(maxHalf,requestedHalf ?? (maxHalf>=9?9:8));
  const scale=half/8;
  for(let y=-half;y<=half;y++)for(let x=-half;x<=half;x++)
    if(shape(Math.abs(x)/scale,Math.abs(y)/scale))f.tiles[(cy+y)*f.w+cx+x]=FLOOR;
  return {x:cx-half,y:cy-half,w:half*2+1,h:half*2+1,cx,cy,role:'boss',court:id,half};
}

export function finishStone(f,room) {
  const {w,h,tiles}=f;
  const {cx,cy}=room;
  const half=room.half ?? Math.floor(Math.max(room.w,room.h)/2);
  const boundary=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x;
    if(tiles[k]===FLOOR)continue;
    let edge=false;
    for(let j=Math.max(y-1,0);j<=Math.min(y+1,h-1)&&!edge;j++)
      for(let i=Math.max(x-1,0);i<=Math.min(x+1,w-1);i++)
        if(tiles[j*w+i]===FLOOR){edge=true;break;}
    tiles[k]=edge?WALL:0;
    if(!edge||Math.abs(x-cx)>half+2||Math.abs(y-cy)>half+2)continue;
    const r=Math.hypot(x-cx,y-cy);
    if(r<=half+2.2)boundary.push({x,y,r});
  }
  // Pick actual wall tiles, including on non-convex courts. Skip any new
  // doorway punched through an existing torch on the approach.
  f.torches=f.torches.filter(t=>tiles[t.y*w+t.x]===WALL);
  const occupied=[];
  f.sentinels=[];
  const grand=half>=10;
  const ring=half+.35;
  const minGap=grand?6:5;
  const maxCost=grand?18:13;
  const place=(angle,target)=>{
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let best,score=Infinity;
    for(const q of boundary){
      const cost=(q.x-cx-dx*ring)**2+(q.y-cy-dy*ring)**2;
      if(cost>=score||occupied.some(a=>(a.x-q.x)**2+(a.y-q.y)**2<minGap))continue;
      if(tiles[q.y*w+q.x]!==WALL)continue;
      best=q;score=cost;
    }
    if(best && score<maxCost){
      occupied.push(best);
      target.push({x:best.x,y:best.y});
    }
  };
  const torchCount=grand?12:8;
  const sentinelCount=grand?8:4;
  for(let i=0;i<torchCount;i++)place(Math.PI*2*(i+.5)/torchCount,f.torches);
  for(let i=0;i<sentinelCount;i++)place(Math.PI*2*(i+.5)/sentinelCount,f.sentinels);
}

// Extend the seeded dungeon on its nearest outside edge. The old boss room
// becomes the vestibule and keeps its guards and loot. No room is deleted,
// no additional RNG is consumed, and a clear three-tile causeway is retained.
export function attachCourt(f) {
  const lord=f.monsters.find(m=>m.lord);
  const hall=f.rooms.find(r=>r.role==='boss');
  if(!lord || !hall)return;
  const {w,h}=f;
  const margins=[w-1-hall.cx,h-1-hall.cy,hall.cx,hall.cy];
  const side=margins.indexOf(Math.min(...margins));
  const horizontal=side%2===0;
  const extent=30;
  const half=11;
  const ox=side===2?extent:0,oy=side===3?extent:0;
  const width=w+(horizontal?extent:0),height=h+(horizontal?0:extent);
  const tiles=new Uint8Array(width*height);
  for(let y=0;y<h;y++)tiles.set(f.tiles.subarray(y*w,(y+1)*w),(y+oy)*width+ox);
  for(const item of [f.entrance,...f.rooms,...f.monsters,...f.items,...f.props,...f.torches]){
    item.x+=ox;item.y+=oy;
    if(item.cx!=null){item.cx+=ox;item.cy+=oy;}
  }
  f.tiles=tiles;f.w=width;f.h=height;
  hall.role='vestibule';
  const pad=half+2;
  const cx=horizontal?(side===0?width-pad:pad-1):clamp(hall.cx,pad-1,width-pad);
  const cy=horizontal?clamp(hall.cy,pad-1,height-pad):(side===1?height-pad:pad-1);
  const room=carveCourt(f,lord.type,cx,cy,half);
  f.rooms.push(room);
  function link(ax,ay,bx,by){
    for(let y=Math.min(ay,by)-1;y<=Math.max(ay,by)+1;y++)
      for(let x=Math.min(ax,bx)-1;x<=Math.max(ax,bx)+1;x++)tiles[y*width+x]=FLOOR;
  }
  const dx=horizontal?(side===0?1:-1):0,dy=horizontal?0:(side===1?1:-1);
  const gx=cx-(half+3)*dx,gy=cy-(half+3)*dy;
  if(horizontal){
    link(hall.cx,hall.cy,gx,hall.cy);
    link(gx,hall.cy,gx,gy);
  }else{
    link(hall.cx,hall.cy,hall.cx,gy);
    link(hall.cx,gy,gx,gy);
  }
  link(gx,gy,cx,cy);
  lord.x=cx;lord.y=cy;
  f.stairs={x:cx+7*dx,y:cy+7*dy};
  f.causeway={x:gx,y:gy,dx,dy};
  finishStone(f,room);
}
