import { W,H } from '../config.js';

// Keep the local name anchored. Pack other labels around it in stable
// roster order. A short line identifies the owner of a displaced label.
export function drawPartyPlates(g,ctx){
  const placed=g.partyPlates ||= [], point=g._platePoint ||= {};
  const scale=g.cam.canvasScale||1;
  placed.length=0;
  let widest=0;
  ctx.save();ctx.font='600 7px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='bottom';
  for(let i=-1;i<g.allies.length;i++){
    const a=i<0?g.player:g.allies[i],name=i<0?g.own.name:a.name;
    if(a.dead && (g.watching || a.deadT>35))continue;
    const p=g.cam.project(a.x,a.y,point);
    const anchor=W/2+(p.x-W/2)*scale, top=H/2+(p.y-H/2-32*g.cam.zoom)*scale;
    if(anchor<0||anchor>W||top<2||top>H)continue;
    const plate=a.nameplate ||= {};
    const warded=i<0 && g.own.warded && !a.dead;
    if(plate.name!==name || plate.warded!==warded){
      plate.warded=warded;
      plate.name=name;
      plate.w=Math.min(76,Math.max(16,ctx.measureText(name).width+(warded?13:6)));
    }
    // A shorter label must clear both half-widths, including the ward
    // shield on the local hero, when both anchors align vertically.
    const half=plate.w/2,step=half+Math.max(widest,plate.w)/2+2;
    // Try above, left and right before stepping up another row.
    let found=false;
    for(let row=0;row<=placed.length && !found;row++){
      const y=Math.max(9,Math.min(H-3,top))-row*11;
      if(y<9)break;
      for(let col=0;col<=placed.length*2;col++){
        const x=Math.max(half+1,Math.min(W-half-1,anchor+Math.ceil(col/2)*step*(col%2?1:-1)));
        let free=true;
        for(const b of placed){
          if(Math.abs(b.y-y)<10.5 && Math.abs(b.x-x)<half+b.w/2+1){free=false;break;}
        }
        if(free){plate.x=x;plate.y=y;found=true;break;}
        if(col>=2 && row<placed.length && y>=20)break;
      }
    }
    if(!found)continue;
    const {x,y,w}=plate;
    if(Math.hypot(x-anchor,y-top)>3){
      ctx.strokeStyle='#ebd3a6a0';ctx.lineWidth=.6;
      ctx.beginPath();ctx.moveTo(x,y+1);ctx.lineTo(anchor,top+2);ctx.stroke();
    }
    plate.actor=a;placed.push(plate);
    widest=Math.max(widest,w);
  }
  for(const {actor,x,y,w,name,warded} of placed){
    const tracked=g.watching===actor || g.routeStop?.target===actor;
    ctx.fillStyle='#130e0ddd';ctx.fillRect(x-w/2,y-8,w,10);
    ctx.fillStyle=actor===g.player?'#ffda91':tracked?'#85fff2':'#b6e0cf';
    ctx.fillText(name,x+(warded?3:0),y,w-(warded?12:6));
    if(warded){
      const left=x-w/2+1.5;
      ctx.beginPath();ctx.moveTo(left,y-6);ctx.lineTo(left+5,y-6);
      ctx.lineTo(left+4.5,y-2.5);ctx.lineTo(left+2.5,y-1);ctx.lineTo(left+.5,y-2.5);
      ctx.closePath();ctx.fillStyle='#a8e9ec';ctx.fill();
    }
    ctx.fillStyle='#6c3930';ctx.fillRect(x-w/2,y+1,w,1);
    const critical=actor.hp*4<=actor.maxHp;
    ctx.fillStyle=actor.dead?'#777':critical?'#ff8678':'#92ab78';
    ctx.fillRect(x-w/2,y+1,w*Math.max(0,actor.hp)/(actor.maxHp||1),1);
  }
  ctx.restore();
}
