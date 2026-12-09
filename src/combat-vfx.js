// Transient world events have no gameplay side effects.
import { prepareSilat, drawSilat } from './pesilat-vfx.js';
import { W, H } from './config.js';

export const ELEMENT_COLORS = {
  physical:'#e5caa1', fire:'#ff8c3c', shock:'#9bcfff', poison:'#9ccc63', spirit:'#bc9aff',
};
const TAU = Math.PI*2;
const EVENT_CAP = 40;
const ORIGIN = -Math.PI/2;

function stroke(ctx, width, color, opacity) {
  ctx.lineWidth=width;
  ctx.strokeStyle=color;
  ctx.globalAlpha=opacity;
  ctx.stroke();
}

function streaks(ctx, cam, event, u, fade, simple, steady, point) {
  const count=simple ? 3 : 7;
  const wake=event.kind==='wake';
  const dx=Math.cos(event.angle), dy=Math.sin(event.angle);
  const distance=event.radius*(steady ? .4 : u);
  const vx=(dx-dy)*10*cam.zoom;
  const vy=(dx+dy)*5*cam.zoom;
  for(let i=0;i<count;i++) {
    const f=i/(count-1), a=event.seed+f*TAU;
    let length=4;
    if(wake) {
      const side=(f-.5)*.7;
      cam.project(event.x+dx*distance-dy*side,event.y+dy*distance+dx*side,point);
      point.y-=3+f*4;
      length=.32+.38*Math.sin(f*Math.PI);
    } else {
      cam.project(event.x+Math.cos(a)*event.radius*.6,event.y+Math.sin(a)*event.radius*.6,point);
      point.y-=steady ? 5 : (u*22+f*5)*cam.zoom;
    }
    ctx.beginPath();
    if(wake)ctx.moveTo(point.x-vx*length,point.y-vy*length);
    else ctx.moveTo(point.x,point.y+length);
    ctx.lineTo(point.x,point.y);
    if(!simple)stroke(ctx,3,event.color,fade*.22);
    stroke(ctx,.8,event.color,fade);
    ctx.fillStyle='#fffad8';
    ctx.fillRect(point.x-.6,point.y-.6,1.2,1.2);
  }
}

function slash(ctx, cam, e, u, fade, simple, point) {
  const segments=simple ? 12 : 22;
  const sweep=e.arc*(.27+.73*Math.min(1,u*3.4));
  const start=e.angle-e.arc;
  // One tapered ribbon with a fine hot edge. The trailing edge dissipates
  // first, preserving a sense of direction during the recovery pose.
  const tail=Math.max(0,(u-.34)/.66);
  const lift=cam.zoom*5.7;
  ctx.beginPath();
  for(let j=0;j<=segments;j++) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97+.105*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    if(!j)ctx.moveTo(point.x,point.y-lift);
    else ctx.lineTo(point.x,point.y-lift);
  }
  if(!simple)stroke(ctx,3.6,e.color,fade*.26);
  stroke(ctx,.85,'#fff3ce',fade);
  for(let j=segments-1;j>=0;j--) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97-.18*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    ctx.lineTo(point.x,point.y-lift);
  }
  ctx.closePath();
  ctx.globalAlpha=fade*.8;
  ctx.fillStyle=e.color;
  ctx.fill();
}

function bolt(ctx, cam, e, p, q, u, fade, simple, steady) {
  const spirit=e.color===ELEMENT_COLORS.spirit;
  const lift=cam.zoom*9;
  const dx=q.x-p.x, dy=q.y-p.y;
  const distance=Math.sqrt(dx*dx+dy*dy)||1;
  const segments=simple ? 5 : Math.min(18,Math.max(8,Math.ceil(distance/7)));
  ctx.beginPath();
  ctx.moveTo(p.x,p.y-lift);
  for(let i=1;i<=segments;i++) {
    const f=i/segments;
    const wave=spirit ? Math.sin(f*TAU*2-u*8) : Math.sin(i*12.1+e.seed+Math.floor(u*4)*2.3);
    const offset=steady ? 0 : wave*Math.sin(Math.PI*f)*Math.min(distance*.19,7);
    const x=p.x+dx*f+offset*dy/distance;
    const y=p.y+dy*f-offset*dx/distance-lift;
    ctx.lineTo(x,y);
    if(!simple && !spirit && i%4===1 && i<segments-1) {
      ctx.lineTo(x+offset*.35+dx*.04,y+offset*.8-dy*.07);
      ctx.moveTo(x,y);
    }
  }
  if(!simple)stroke(ctx,6,e.color,fade*.18);
  stroke(ctx,2.25,e.color,fade*.78);
  stroke(ctx,.7,'#fffdf0',fade);
  if(simple)return;
  ctx.beginPath();
  ctx.arc(q.x,q.y-lift,2.4*(1-u)+.5,0,TAU);
  ctx.fillStyle='#fff5d8';
  ctx.fill();
  ctx.beginPath();
  for(let i=0;i<4;i++) {
    const a=e.seed+i*TAU/4;
    ctx.moveTo(q.x,q.y-lift);
    ctx.lineTo(q.x+Math.cos(a)*(3+u*9),q.y-lift+Math.sin(a)*(3+u*9));
  }
  stroke(ctx,.75,e.color,fade);
}

function ring(ctx, cam, e, p, u, fade, simple, steady) {
  const impact=e.kind==='impact';
  const reach=steady ? 1 : impact ? .28+u*.72 : 1-.42*(1-u)**3;
  const r=e.radius*cam.zoom*Math.SQRT2*10*reach;
  ctx.beginPath();
  ctx.ellipse(p.x,p.y,r,r*.5,0,0,TAU);
  if(!simple)stroke(ctx,3,e.color,fade*.2);
  stroke(ctx,.8,e.color,fade);
  if(simple)return;
  ctx.beginPath();
  if(impact) {
    const y=p.y-8*cam.zoom;
    const extent=5+Math.min(1,e.radius)*11;
    for(let i=0;i<7;i++) {
      const a=i*TAU/7+e.seed;
      const radius=extent*(.64+.36*Math.sin(i*2.4+e.seed));
      const vx=Math.cos(a)*radius,vy=Math.sin(a)*radius;
      ctx.moveTo(p.x+vx*u,y+vy*u);
      ctx.lineTo(p.x+vx*(u+.47),y+vy*(u+.47));
    }
    stroke(ctx,1.5,e.color,fade);
    stroke(ctx,.55,'#fffce4',fade);
  } else {
    for(let i=0;i<8;i++) {
      const a=ORIGIN+i*TAU/8+u*.42;
      ctx.ellipse(p.x,p.y,r*.87,r*.435,0,a,a+.49);
    }
    stroke(ctx,.6,e.color,fade*.76);
  }
}

function fireFallback(ctx, cam, e, p, u, fade, simple, point) {
  ctx.beginPath();
  ctx.moveTo(p.x,p.y);
  const r=e.radius*(.45+.55*u);
  for(let i=0;i<=20;i++) {
    const a=e.angle+e.arc*(i/10-1);
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    ctx.lineTo(point.x,point.y);
  }
  ctx.closePath();
  ctx.fillStyle=e.color;
  ctx.globalAlpha=fade*.38;
  ctx.fill();
  stroke(ctx,.8,e.color,fade);
  if(simple)return;
  for(let i=0;i<9;i++) {
    const a=e.angle+e.arc*((2*i+1)/9-1);
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    const {x,y}=point;
    ctx.beginPath();
    ctx.moveTo(x-2,y);
    ctx.quadraticCurveTo(x-5,y-7,x+Math.sin(i+u*8)*4,y-9-(1-u)*8);
    ctx.quadraticCurveTo(x+5,y-5,x+2,y);
    ctx.fill();
    stroke(ctx,.55,'#ffdb98',fade*.7);
  }
}

export class CombatVfx {
  constructor(audio=null) {
    this.audio=audio;
    this.events=[];
    this.origin={x:0,y:0};
    this.point={x:0,y:0};
  }

  emit(kind,x,y,options={}) {
    const {radius=1,color=ELEMENT_COLORS.physical,angle=0,arc=Math.PI,to=null,life=.45}=options;
    if(this.events.length>=EVENT_CAP)this.events.shift();
    const event={kind,skill:options.skill,x,y,radius,color,angle,arc,to:to?{x:to.x,y:to.y}:null,
      life,t:0,seed:kind==='pesilat'?0:Math.random()*10};
    if(kind==='pesilat') prepareSilat(event,options,this.audio);
    this.events.push(event);
  }

  update(dt=1/60) {
    let count=0;
    for(const event of this.events) {
      if (event.follow) {
        if (event.follow.silatGuard<=0) continue;
        event.x=event.follow.x;
        event.y=event.follow.y;
      }
      event.t+=dt;
      if(event.t<event.life)this.events[count++]=event;
    }
    this.events.length=count;
  }

  reset() { this.events.length=0; }

  addLights(lighting,cam,{reducedMotion,lowQuality}={}) {
    if(reducedMotion)return;
    const first=Math.max(0,this.events.length-(lowQuality?4:12));
    for(let i=first;i<this.events.length;i++) {
      const e=this.events[i], source=e.kind==='pesilat' && e.to ? e.to : e;
      const p=cam.project(source.x,source.y,this.origin);
      if(p.x< -100||p.x>W+100||p.y< -100||p.y>H+100)continue;
      lighting.add(p.x,p.y-6,Math.min(100,25+e.radius*16),e.color,(1-e.t/e.life)*.35);
    }
  }

  draw(ctx,cam,{reducedMotion,lowQuality}={},worldFire=false) {
    if(!this.events.length)return;
    const simple=lowQuality||reducedMotion;
    const first=lowQuality?Math.max(0,this.events.length-12):0;
    ctx.save();
    ctx.globalCompositeOperation=reducedMotion?'source-over':'screen';
    ctx.lineCap='round';
    for(let i=first;i<this.events.length;i++) {
      const e=this.events[i];
      if(worldFire && e.kind==='cone')continue;
      const u=e.t/e.life, fade=(1-u)*(reducedMotion?.38:.9);
      const p=cam.project(e.x,e.y,this.origin);
      if((!e.to || e.kind==='pesilat')&&(p.x< -150||p.x>W+150||p.y< -100||p.y>H+100))continue;
      switch(e.kind) {
        case 'pesilat':
          drawSilat(ctx,cam,e,p,u,simple,reducedMotion);
          break;
        case 'wake':
        case 'rise':
          streaks(ctx,cam,e,u,fade,simple,reducedMotion,this.point);
          break;
        case 'gather': {
          const r=(1-u)*8;
          ctx.fillStyle=e.color;
          ctx.globalAlpha=fade;
          for(let i=0;i<(simple?3:6);i++) {
            const a=e.seed+i*Math.PI/3;
            ctx.fillRect(p.x+Math.cos(a)*r,p.y-3-u*9+Math.sin(a)*r*.5,1.5,1.5);
          }
          break;
        }
        case 'slash':
          slash(ctx,cam,e,reducedMotion?.25:u,fade,simple,this.point);
          break;
        case 'dart': {
          const target=cam.project(e.to.x,e.to.y,this.point);
          const dx=target.x-p.x,dy=target.y-p.y;
          const head=reducedMotion?.75:u,tail=Math.max(0,head-.24);
          ctx.beginPath();
          ctx.moveTo(p.x+dx*tail,p.y+dy*tail-6);
          ctx.lineTo(p.x+dx*head,p.y+dy*head-6);
          stroke(ctx,1.1,e.color,fade);
          break;
        }
        case 'bolt':
          if(e.to)bolt(ctx,cam,e,p,cam.project(e.to.x,e.to.y,this.point),u,fade,simple,reducedMotion);
          break;
        case 'cone':
          fireFallback(ctx,cam,e,p,u,fade,simple,this.point);
          break;
        default:
          ring(ctx,cam,e,p,u,fade,simple,reducedMotion);
      }
    }
    ctx.restore();
  }
}
