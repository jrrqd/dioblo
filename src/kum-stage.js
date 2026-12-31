// Presentation follows simulation transitions, including a late join. Nothing
// in this module decides a hit, changes a floor tile or spends a player input.
import { KUM,insideKum } from './kumbookarno.js';
import { warmGiant,sealArt } from './kum-art.js';
import { drawBossWarning } from './boss-warning.js';
import { isFloorAt } from './dungeon.js';

const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const gates=new WeakMap();

function openings(f,r){
  const spans=[];
  // Only passages through the room boundary are sealed. Keep wall faces clear.
  for(let side=0;side<4;side++){
    const dx=side%2,dy=1-dx,sign=side<2?-1:1;
    const x=r.x+(dx||sign<0?0:r.w),y=r.y+(dy||sign<0?0:r.h);
    const n=dx?r.w:r.h;
    let start=-1;
    for(let i=0;i<=n;i++){
      const u=x+dx*i,v=y+dy*i;
      if(i<n && isFloorAt(f,u-dy,v-dx) && isFloorAt(f,u,v)){
        if(start===-1)start=i;
      }else if(start>=0){
        spans.push([x+dx*start,y+dy*start,u,v]);
        start=-1;
      }
    }
  }
  return spans;
}
function burst(g,e,size,color){
  g.combatVfx.emit('ring',e.x,e.y,{radius:size,color,life:.52});
  g.combatVfx.emit('rise',e.x,e.y,{radius:size*.65,color:'#ffd17e',life:.7});
  if(!g.app.data.settings.reducedMotion)g.fx.shake(Math.min(4,size*1.4));
}
function announce(g,e,kind){
  g.bossCue={id:KUM,kind,at:g.floorT,x:e.x,y:e.y,phase:e.phase};
  g.audio.boss?.(kind==='victory'?null:KUM,e.phase);
  if(kind!=='victory'){
    e.showRoarUntil=g.floorT+(kind==='intro'?.88:.55);
    g.audio.play('giantRoar');
    burst(g,e,kind==='intro'?3.6:2.8,'#ff6534');
  }
}

export function frameGiant(g){
  if(g.kumPlan||g.kumRoom)warmGiant();
  const cam=g.cam,t=g.floorT,steady=g.app.data.settings.reducedMotion;
  let stage=g.giantStage;
  if(stage && stage.floor!==g.floor)stage=g.giantStage=null;
  const e=g.kumRoom && g.enemies.find(a=>a.type===KUM&&!a.dead);
  const focus=g.watching||g.player;
  if(e){
    const step=Math.hypot(e.x-(e.footX??e.x),e.y-(e.footY??e.y));
    if(e.anim==='walk')e.giantStride=((e.giantStride||0)+step*3.25)%4;
    e.footX=e.x;e.footY=e.y;
  }
  if(!e || !insideKum(g.kumRoom,focus)){
    if(stage){
      if(!e && !focus.dead && !steady){
        g.brokenSeals={at:t,room:stage.room,floor:g.floor};
      }
      if(!e && !focus.dead)announce(g,stage.actor,'victory');
      else if(g.audio.guardian===KUM)g.audio.boss(null);
      g.giantStage=null;
    }
    if(!steady && stage)g.giantOutro={at:t,lift:cam.giantLift,floor:g.floor};
    const out=g.giantOutro;
    cam.giantLift=out && !steady && out.floor===g.floor ? out.lift*(1-clamp((t-out.at)*3)) : 0;
    if(!cam.giantLift)g.giantOutro=null;
    return;
  }
  if(!stage){
    stage=g.giantStage={floor:g.floor,room:g.kumRoom,actor:e,start:t,phase:e.phase,healsUsed:e.healsUsed||0};
    announce(g,e,'intro');
  }
  if(e.healsUsed>stage.healsUsed){
    stage.healsUsed=e.healsUsed;
    stage.phase=e.phase;
    announce(g,e,'heal');
    const rage=Math.min(3,e.healsUsed);
    g.combatVfx.emit('rise',e.x,e.y,{radius:2.4+rage*.45,color:rage>=3?'#ffaa38':'#ff3226',life:1.1});
    if(rage>=2)g.combatVfx.emit('ring',e.x,e.y,{radius:2.8+rage*.55,color:rage>=3?'#ffd066':'#ff5a2e',life:.6});
    if(rage>=3 && !steady)g.fx?.shake?.(4.5);
  }else if(e.phase!==stage.phase){
    stage.phase=e.phase;
    announce(g,e,'phase');
  }
  // Keep the giant's head below the plaque, with space for the hero's feet
  // above the skill belt. Aim inversion uses this same shift.
  const scale=cam.zoom===1?1.48:1;
  const lift=steady?1:clamp((t-stage.start)*4);
  const offset=5*cam.zoom*scale;
  const feet=(focus.x+focus.y-cam.x-cam.y)*offset;
  const boss=(e.x+e.y-cam.x-cam.y)*offset;
  const desired=Math.max(0,Math.min(54-feet,51-boss))/scale;
  const elapsed=Math.max(0,t-(stage.last??t));
  stage.lift=steady ? 46/scale : (stage.lift??desired)+(desired-(stage.lift??desired))*(1-Math.exp(-elapsed*5));
  stage.last=t;
  cam.giantLift=stage.lift*lift;
  if(stage.state!==e.state){
    stage.state=e.state;
    stage.change=t;
    if(e.state==='wind')g.audio.play(e.cast?.kind==='roll'?'giantWind':'giantLift');
    if(e.state==='charge')g.audio.play('giantRoll');
    if(e.state==='attack'){
      g.audio.play('giantImpact');
      burst(g,e,e.cast?.kind==='quake'?e.cast.radius:1.9,'#ff8846');
    }
  }
}

// Reuse the regular guardian warning painter, with a clip at the sealed edge.
export function giantWarning(ctx,g,e,progress){
  const c=e.cast,r=g.kumRoom;
  if(!r||!c)return;
  const {x,y,w,h}=r;
  const roll=c.kind==='roll',a=Math.atan2(c.dy,c.dx);
  const zone=roll?{type:'lane',angle:a,dx:c.dx,dy:c.dy,x:c.x,y:c.y,length:c.travel,width:c.radius}:
    {type:'disc',x:c.x,y:c.y,radius:c.radius};
  const cast={...c,zones:[zone],clip:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]};
  drawBossWarning(ctx,g.cam,{game:g,state:e.state,x:e.x,y:e.y,cast},progress,g._scratch);
}

function seal(ctx,p,q,k,flame){
  const left=p.x<q.x?p:q,right=p.x<q.x?q:p;
  const width=right.x-left.x;
  // Project both posts onto the isometric segment. Split very wide exits
  // into short spans so links and ward faces keep their proportions.
  const count=Math.max(1,Math.round(width/(36*k)));
  const w=width/count,h=Math.max(11*k,Math.min(17*k,w*.44));
  ctx.save();
  ctx.translate(left.x,left.y);
  ctx.transform(1,(right.y-left.y)/width,0,1,0,0);
  const grad=ctx.createLinearGradient(0,2*k,0,-h*1.35);
  grad.addColorStop(0,'#ff952d96');grad.addColorStop(.38,'#cc301d56');grad.addColorStop(1,'#82100800');
  ctx.fillStyle=grad;ctx.fillRect(0,-h*1.35,width,h*1.35+2*k);
  if(sealArt?.naturalWidth){
    for(let i=0;i<count;i++){
      ctx.drawImage(sealArt,i*w-k,-h,w+2*k,h);
      if(flame){
        ctx.globalCompositeOperation='lighter';
        ctx.fillStyle='#ff621840';
        ctx.beginPath();ctx.arc((i+.5)*w,-h*.5,h*.22,0,tau);ctx.fill();
        ctx.globalCompositeOperation='source-over';
      }
    }
  }else{
    ctx.strokeStyle='#ffbc64';ctx.lineWidth=k;
    ctx.strokeRect(0,-h*.5,width,h*.5);
  }
  ctx.restore();
}

// Ejected chips follow a short ballistic arc in the isometric ground plane.
// Their endpoints are deterministic and independent of gameplay randomness.
function scatter(ctx,t,r,count){
  if(t<0 || t>=1)return;
  ctx.save();
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<count;i++){
    const a=i*2.4,reach=r*(.58+.42*Math.sin(i*3.71)**2);
    const u=Math.min(1,t*(1+.42*(i%3)));
    const x=Math.cos(a)*reach*u,y=Math.sin(a)*reach*u*.5;
    const z=4*u*(1-u)*(8+4*(i%5));
    const size=.9+i%4*.42;
    ctx.globalAlpha=(1-t)*.42;
    ctx.fillStyle='#150d0c';ctx.fillRect(x-size,y,2*size,size*.7);
    ctx.globalAlpha=1-t*t;
    ctx.fillStyle=i%2?'#764332':'#3f2925';
    ctx.beginPath();ctx.moveTo(x-size,y-z);
    ctx.lineTo(x,y-z-1.2*size);ctx.lineTo(x+size,y-z+.25*size);
    ctx.lineTo(x+.4*size,y-z+size);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffc367';ctx.fillRect(x-size*.42,y-z-size*.75,size,.65);
  }
  ctx.restore();
}
function wake(ctx,e,t,simple){
  const c=e.cast;
  if(!c)return;
  const dx=10*(c.dx-c.dy),dy=5*(c.dx+c.dy);
  const a=Math.atan2(dy,dx),run=Math.min(58,Math.hypot(dx,dy)*c.at);
  ctx.save();ctx.rotate(a);
  for(let i=0;i<(simple?4:10);i++){
    const y=(i%2?1:-1)*(13+Math.sin(i*5+t*22)*10);
    const l=run*(.6+.4*Math.cos(t*31+i*2));
    ctx.globalAlpha=.5;
    ctx.fillStyle=i%3?'#ff4915':'#ffcc70';
    ctx.beginPath();ctx.moveTo(-19,y-1.2);ctx.lineTo(-19-l,y*.75);
    ctx.lineTo(-14,y+1.2);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
export function giantEffects(ctx,g){
  const broken=g.brokenSeals;
  if(broken && (broken.floor!==g.floor || g.floorT-broken.at>.52))g.brokenSeals=null;
  const room=g.kumRoom || g.brokenSeals?.room;
  if(!room)return;
  const cam=g.cam,k=cam.zoom,settings=g.app.data.settings;
  const t=settings.reducedMotion?0:g.floorT;
  let entries=gates.get(room);
  if(!entries){entries=openings(g.floor,room);gates.set(room,entries);}
  ctx.save();
  for(const [x,y,u,v] of entries){
    const p=cam.project(x,y),q=cam.project(u,v);
    if(Math.max(p.x,q.x)<0||Math.min(p.x,q.x)>480||Math.max(p.y,q.y)<0||Math.min(p.y,q.y)>330)continue;
    if(!g.kumRoom){
      if(settings.reducedMotion)continue;
      const u=(g.floorT-broken.at)/.52;
      ctx.save();ctx.translate((p.x+q.x)*.5,(p.y+q.y)*.5-7*k);ctx.scale(k,k);
      scatter(ctx,u,22,settings.lowQuality?4:11);
      ctx.restore();
    }else seal(ctx,p,q,k,Math.sin(t*6)>0);
  }
  const stage=g.giantStage;
  if(stage){
    const e=stage.actor,p=cam.project(e.x,e.y);
    const rolling=e.state==='charge',rage=e.phase===2;
    ctx.translate(p.x,p.y);ctx.scale(k,k);
    ctx.globalCompositeOperation='lighter';
    if(e.healsUsed){
      const y=rolling?-25:e.state==='attack'?-23:-38;
      const glow=ctx.createRadialGradient(0,y,3,0,y,49);
      glow.addColorStop(0,'rgba(255,28,4,'+(.12+.035*e.healsUsed+.025*Math.sin(t*5))+')');
      glow.addColorStop(1,'rgba(226,8,0,0)');
      ctx.fillStyle=glow;ctx.fillRect(-49,y-49,98,98);
    }
    if(e.state==='attack' && !settings.reducedMotion){
      scatter(ctx,(t-stage.change)/.48,e.cast?.kind==='quake'?40:28,settings.lowQuality?7:19);
    }
    if(rolling){
      ctx.translate(0,-25);
      if(!settings.reducedMotion)wake(ctx,e,t,settings.lowQuality);
      for(let i=0;i<3;i++){
        const angle=(e.faceX>e.faceY?1:-1)*t*17+i*tau/3;
        ctx.beginPath();ctx.arc(0,0,27+i,angle,angle+1.65);
        ctx.strokeStyle=i===1?'#ffe68d':'#ff552a';ctx.lineWidth=i===1?1.2:2.6;ctx.stroke();
      }
    }
    if(!settings.reducedMotion && (rolling || rage || e.state==='wind')){
      const n=settings.lowQuality?8:22;
      for(let i=0;i<n;i++){
        const life=(t*1.56+i*.618)%1;
        const x=Math.sin(i*17.54)*(rolling?29:37),y=-(rolling?1:4)-life*(rolling?33:80);
        ctx.globalAlpha=(1-life)*.78;
        ctx.fillStyle=i%3?'#ff7032':'#ffdc7a';
        ctx.fillRect(x,y,.8,1+life*3);
      }
    }
  }
  ctx.restore();
}
