// One architectural footprint per guardian. The innermost six tiles stay
// clear for dodges. Only the outer terraces and staircase placement vary.
const profiles={
  buto_ijo:(a,b)=>Math.max(a,b)<=7 && a+b<=11,
  sundel_bolong:(a,b)=>a*a+b*b<=43 || (a-4)**2+(b-4)**2<=11,
  rangda:(a,b)=>Math.max(a,b)<=6 || Math.max(a,b)<=8 && Math.min(a,b)<=3,
  bujang_ganong:(a,b)=>a+b<=10 && Math.max(a,b)<=8 && (a+b<=9 || Math.min(a,b)>=4),
  nyai_roro_kidul:(a,b)=>a*a+b*b<=44 || Math.max(a,b)<=8 && (a<=2 || b<=2) || (a-5)**2+(b-5)**2<=4,
  batara_kala:(a,b)=>a*a+b*b<=60,
};

const FLOOR=1,WALL=2;
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
export const arenaSize=21;
export function carveCourt(f,id,cx,cy) {
  const shape=profiles[id] || profiles.buto_ijo;
  for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)
    if(shape(Math.abs(x),Math.abs(y)))f.tiles[(cy+y)*f.w+cx+x]=FLOOR;
  return {x:cx-8,y:cy-8,w:17,h:17,cx,cy,role:'boss',court:id};
}

export function finishStone(f,room) {
  const {w,h,tiles}=f;
  const {cx,cy}=room;
  const boundary=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x;
    if(tiles[k]===FLOOR)continue;
    let edge=false;
    for(let j=Math.max(y-1,0);j<=Math.min(y+1,h-1)&&!edge;j++)
      for(let i=Math.max(x-1,0);i<=Math.min(x+1,w-1);i++)
        if(tiles[j*w+i]===FLOOR){edge=true;break;}
    tiles[k]=edge?WALL:0;
    if(!edge||Math.abs(x-cx)>9||Math.abs(y-cy)>9)continue;
    const r=Math.hypot(x-cx,y-cy);
    if(r<=9.45)boundary.push({x,y,r});
  }
  // Pick actual wall tiles, including on non-convex courts. Skip any new
  // doorway punched through an existing torch on the approach.
  f.torches=f.torches.filter(t=>tiles[t.y*w+t.x]===WALL);
  const occupied=[];
  f.sentinels=[];
  const place=(angle,target)=>{
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let best,score=Infinity;
    for(const q of boundary){
      const cost=(q.x-cx-dx*8)**2+(q.y-cy-dy*8)**2;
      if(cost>=score||occupied.some(a=>(a.x-q.x)**2+(a.y-q.y)**2<5))continue;
      if(tiles[q.y*w+q.x]!==WALL)continue;
      best=q;score=cost;
    }
    if(best && score<12){
      occupied.push(best);
      target.push({x:best.x,y:best.y});
    }
  };
  for(let i=0;i<8;i++)place(Math.PI*(i+.5)/4,f.torches);
  for(let i=0;i<4;i++)place(Math.PI*(i+.5)/2,f.sentinels);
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
  const extent=24;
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
  const cx=horizontal?(side===0?width-11:10):clamp(hall.cx,10,width-11);
  const cy=horizontal?clamp(hall.cy,10,height-11):(side===1?height-11:10);
  const room=carveCourt(f,lord.type,cx,cy);
  f.rooms.push(room);
  function link(ax,ay,bx,by){
    for(let y=Math.min(ay,by)-1;y<=Math.max(ay,by)+1;y++)
      for(let x=Math.min(ax,bx)-1;x<=Math.max(ax,bx)+1;x++)tiles[y*width+x]=FLOOR;
  }
  const dx=horizontal?(side===0?1:-1):0,dy=horizontal?0:(side===1?1:-1);
  const gx=cx-11*dx,gy=cy-11*dy;
  if(horizontal){
    link(hall.cx,hall.cy,gx,hall.cy);
    link(gx,hall.cy,gx,gy);
  }else{
    link(hall.cx,hall.cy,hall.cx,gy);
    link(hall.cx,gy,gx,gy);
  }
  link(gx,gy,cx,cy);
  lord.x=cx;lord.y=cy;
  f.stairs={x:cx+5*dx,y:cy+5*dy};
  f.causeway={x:gx,y:gy,dx,dy};
  finishStone(f,room);
}
