import {drawMastery} from './skill-tree-vfx.js';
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
  const count=simple ? 3 : 8;
  const wake=event.kind==='wake';
  const dx=Math.cos(event.angle), dy=Math.sin(event.angle);
  const distance=event.radius*(steady ? .4 : u);
  const vx=(dx-dy)*10*cam.zoom;
  const vy=(dx+dy)*5*cam.zoom;
  for(let i=0;i<count;i++) {
    const f=i/(count-1), a=event.seed+f*TAU+(steady||wake ? 0 : u*1.4);
    let length=4.5;
    if(wake) {
      const side=(f-.5)*.78;
      cam.project(event.x+dx*distance-dy*side,event.y+dy*distance+dx*side,point);
      point.y-=3+f*4.5;
      length=.36+.42*Math.sin(f*Math.PI);
    } else {
      const swirlR=event.radius*(.55+.14*Math.sin(f*Math.PI*2))*(1-(steady?0:u*.28));
      cam.project(event.x+Math.cos(a)*swirlR,event.y+Math.sin(a)*swirlR,point);
      point.y-=steady ? 5 : (u*24+f*6)*cam.zoom;
      length=4+3*Math.sin(f*Math.PI);
    }
    ctx.beginPath();
    if(wake)ctx.moveTo(point.x-vx*length,point.y-vy*length);
    else ctx.moveTo(point.x,point.y+length);
    ctx.lineTo(point.x,point.y);
    if(!simple)stroke(ctx,3.4,event.color,fade*.24);
    stroke(ctx,.9,event.color,fade);
    if(!simple)stroke(ctx,.45,'#fffbe0',fade*.85);
    ctx.fillStyle='#fffad8';
    ctx.globalAlpha=fade;
    ctx.fillRect(point.x-.75,point.y-.75,1.5,1.5);
  }
}

function slashRibbon(ctx, cam, e, sweep, start, tail, lift, segments, outerMul, innerMul, point) {
  ctx.beginPath();
  for(let j=0;j<=segments;j++) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97+outerMul*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    if(!j)ctx.moveTo(point.x,point.y-lift);
    else ctx.lineTo(point.x,point.y-lift);
  }
  for(let j=segments-1;j>=0;j--) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97-innerMul*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    ctx.lineTo(point.x,point.y-lift);
  }
  ctx.closePath();
}

function slash(ctx, cam, e, u, fade, simple, point) {
  const segments=simple ? 12 : 24;
  const sweep=e.arc*(.27+.73*Math.min(1,u*3.6));
  const start=e.angle-e.arc;
  // Trailing afterimage ghost ribbon adds weight and speed to the swing.
  const tail=Math.max(0,(u-.32)/.68);
  const lift=cam.zoom*5.7;
  if(!simple && u>.08) {
    const ghostU=Math.max(0,u-.14);
    const ghostSweep=e.arc*(.27+.73*Math.min(1,ghostU*3.6));
    const ghostTail=Math.max(0,(ghostU-.28)/.72);
    slashRibbon(ctx,cam,e,ghostSweep,start,ghostTail,lift-cam.zoom*.5,14,.06,.24,point);
    ctx.globalAlpha=fade*.28;
    ctx.fillStyle=e.color;
    ctx.fill();
  }
  // Primary outer hot edge pass
  ctx.beginPath();
  for(let j=0;j<=segments;j++) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97+.115*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    if(!j)ctx.moveTo(point.x,point.y-lift);
    else ctx.lineTo(point.x,point.y-lift);
  }
  if(!simple)stroke(ctx,4.4,e.color,fade*.28);
  stroke(ctx,1.05,'#fff9e0',fade);
  for(let j=segments-1;j>=0;j--) {
    const f=j/segments, a=start+2*sweep*(tail+(1-tail)*f);
    const r=e.radius*(.97-.195*Math.sin(Math.PI*f));
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    ctx.lineTo(point.x,point.y-lift);
  }
  ctx.closePath();
  ctx.globalAlpha=fade*.78;
  ctx.fillStyle=e.color;
  ctx.fill();
  // Shearing metallic sparks along the leading blade tip
  if(!simple && u<.78) {
    const tipAngle=start+2*sweep;
    const tx=-Math.sin(tipAngle), ty=Math.cos(tipAngle);
    ctx.beginPath();
    for(let i=0;i<3;i++) {
      const a=tipAngle-i*.16;
      const r=e.radius*(.95+i*.06+u*.18);
      cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
      const sx=point.x, sy=point.y-lift+(i-1)*1.4;
      const len=(4.5+i*2.2)*cam.zoom*(1-u*.5);
      ctx.moveTo(sx,sy);
      ctx.lineTo(sx+(tx-ty)*len*.42,sy+(tx+ty)*len*.22-i*.8);
    }
    stroke(ctx,1.1,'#fff7d6',fade*.92);
  }
}

function bolt(ctx, cam, e, p, q, u, fade, simple, steady) {
  const spirit=e.color===ELEMENT_COLORS.spirit;
  const lift=cam.zoom*9;
  const dx=q.x-p.x, dy=q.y-p.y;
  const distance=Math.sqrt(dx*dx+dy*dy)||1;
  const segments=simple ? 5 : Math.min(20,Math.max(9,Math.ceil(distance/6.5)));
  ctx.beginPath();
  ctx.moveTo(p.x,p.y-lift);
  for(let i=1;i<=segments;i++) {
    const f=i/segments;
    const wave=spirit ? Math.sin(f*TAU*2-u*8.5) : Math.sin(i*12.1+e.seed+Math.floor(u*5)*2.3);
    const offset=steady ? 0 : wave*Math.sin(Math.PI*f)*Math.min(distance*.2,7.8);
    const x=p.x+dx*f+offset*dy/distance;
    const y=p.y+dy*f-offset*dx/distance-lift;
    ctx.lineTo(x,y);
    if(!simple && !spirit && i%3===1 && i<segments-1) {
      const branch=(i%2?1:-1)*(.42+Math.abs(wave)*.25);
      ctx.lineTo(x+offset*branch+dx*.05,y+offset*.85-dy*.07);
      ctx.moveTo(x,y);
    }
  }
  if(!simple)stroke(ctx,6.8,e.color,fade*.2);
  stroke(ctx,2.35,e.color,fade*.82);
  stroke(ctx,.8,'#fffef4',fade);
  if(simple)return;
  // Twin counter-phase spirit filament for Dukun spirit bolts
  if(spirit && !steady) {
    ctx.beginPath();
    ctx.moveTo(p.x,p.y-lift);
    for(let i=1;i<=segments;i++) {
      const f=i/segments;
      const wave=-Math.sin(f*TAU*2-u*8.5+.9);
      const offset=wave*Math.sin(Math.PI*f)*Math.min(distance*.14,5.4);
      ctx.lineTo(p.x+dx*f+offset*dy/distance,p.y+dy*f-offset*dx/distance-lift);
    }
    stroke(ctx,1.05,'#e7d8ff',fade*.55);
  }
  // Target discharge core + micro shock ring + corona needles
  const coreR=2.8*(1-u)+.6;
  ctx.beginPath();
  ctx.arc(q.x,q.y-lift,coreR,0,TAU);
  ctx.fillStyle='#fff7de';
  ctx.globalAlpha=fade;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(q.x,q.y-lift,2.5+u*7.5,0,TAU);
  stroke(ctx,.85,e.color,fade*.62);
  ctx.beginPath();
  for(let i=0;i<5;i++) {
    const a=e.seed+i*TAU/5+u*.6;
    ctx.moveTo(q.x+Math.cos(a)*1.5,q.y-lift+Math.sin(a)*1.5);
    ctx.lineTo(q.x+Math.cos(a)*(3.5+u*10),q.y-lift+Math.sin(a)*(3.5+u*10));
  }
  stroke(ctx,.8,e.color,fade);
}

function ring(ctx, cam, e, p, u, fade, simple, steady) {
  const impact=e.kind==='impact';
  const reach=steady ? 1 : impact ? .26+u*.74 : 1-.44*(1-u)**3;
  const r=e.radius*cam.zoom*Math.SQRT2*10*reach;
  ctx.beginPath();
  ctx.ellipse(p.x,p.y,r,r*.5,0,0,TAU);
  if(!simple)stroke(ctx,3.6,e.color,fade*.22);
  stroke(ctx,.95,e.color,fade);
  if(!simple && !steady && u<.5) {
    // Secondary hot inner shockwave ring snaps out quickly on impact/cast
    const innerR=r*(.52+u*.68);
    ctx.beginPath();
    ctx.ellipse(p.x,p.y,innerR,innerR*.5,0,0,TAU);
    stroke(ctx,.65,'#fff7dc',fade*(1-u*2)*.82);
  }
  if(simple)return;
  if(impact) {
    const y=p.y-8*cam.zoom;
    // Crisp white-hot 4-point star flash on early hit frames
    if(!steady && u<.42) {
      const fFlash=(1-u/.42)*fade;
      const star=(5+Math.min(1.2,e.radius)*8)*cam.zoom*(.45+u*.9);
      ctx.beginPath();
      ctx.moveTo(p.x-star,y);ctx.lineTo(p.x+star,y);
      ctx.moveTo(p.x,y-star*.78);ctx.lineTo(p.x,y+star*.78);
      stroke(ctx,1.4,'#fffef0',fFlash);
      ctx.beginPath();
      ctx.arc(p.x,y,2.2*cam.zoom*(1-u/.42),0,TAU);
      ctx.fillStyle='#fffef0';
      ctx.globalAlpha=fFlash;
      ctx.fill();
    }
    ctx.beginPath();
    const extent=5.5+Math.min(1.2,e.radius)*12;
    for(let i=0;i<9;i++) {
      const a=i*TAU/9+e.seed;
      const radius=extent*(.6+.4*Math.sin(i*2.4+e.seed));
      const vx=Math.cos(a)*radius,vy=Math.sin(a)*radius;
      ctx.moveTo(p.x+vx*u*.9,y+vy*u*.9);
      ctx.lineTo(p.x+vx*(u+.52),y+vy*(u+.52));
    }
    stroke(ctx,1.65,e.color,fade);
    stroke(ctx,.6,'#fffce4',fade);
  } else {
    // Rotating segmented rune arcs + radial ground fracture ticks for heavy skills
    ctx.beginPath();
    for(let i=0;i<8;i++) {
      const a=ORIGIN+i*TAU/8+u*.46;
      ctx.ellipse(p.x,p.y,r*.86,r*.43,0,a,a+.46);
    }
    stroke(ctx,.7,e.color,fade*.82);
    if(e.radius>=1.4) {
      ctx.beginPath();
      for(let i=0;i<6;i++) {
        const a=e.seed+i*TAU/6;
        const c=Math.cos(a), s=Math.sin(a);
        ctx.moveTo(p.x+c*r*.38,p.y+s*r*.19);
        ctx.lineTo(p.x+c*r*.74,p.y+s*r*.37);
      }
      stroke(ctx,.65,'#fff2cf',fade*.48);
    }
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
  ctx.globalAlpha=fade*.4;
  ctx.fill();
  stroke(ctx,.9,e.color,fade);
  if(simple)return;
  for(let i=0;i<9;i++) {
    const a=e.angle+e.arc*((2*i+1)/9-1);
    cam.project(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r,point);
    const {x,y}=point;
    const tipX=x+Math.sin(i+u*8.5)*4, tipY=y-10-(1-u)*9;
    ctx.beginPath();
    ctx.moveTo(x-2.3,y);
    ctx.quadraticCurveTo(x-5.2,y-7.5,tipX,tipY);
    ctx.quadraticCurveTo(x+5.2,y-5.5,x+2.3,y);
    ctx.fillStyle=e.color;
    ctx.globalAlpha=fade*.5;
    ctx.fill();
    stroke(ctx,.6,'#ffdf9e',fade*.78);
    // Hot inner flame tongue
    ctx.beginPath();
    ctx.moveTo(x-1,y-.5);
    ctx.quadraticCurveTo(x-2.2,y-4,tipX*.35+x*.65,tipY*.55+y*.45);
    ctx.quadraticCurveTo(x+2.2,y-3,x+1,y-.5);
    ctx.fillStyle='#fff3c4';
    ctx.globalAlpha=fade*.62;
    ctx.fill();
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
    if(kind==='mastery')event.mastery=options.mastery;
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
      const u=e.t/e.life;
      const boost=(e.kind==='impact'||e.kind==='slash') && u<.28 ? .46 : .35;
      lighting.add(p.x,p.y-6,Math.min(108,26+e.radius*16),e.color,(1-u)*boost);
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
        case 'mastery':
          drawMastery(ctx,cam,e,p,u,fade,simple,reducedMotion);
          break;
        case 'pesilat':
          drawSilat(ctx,cam,e,p,u,simple,reducedMotion);
          break;
        case 'wake':
        case 'rise':
          streaks(ctx,cam,e,u,fade,simple,reducedMotion,this.point);
          break;
        case 'gather': {
          const r=(1-u)*10;
          const count=simple?3:7;
          ctx.beginPath();
          for(let i=0;i<count;i++) {
            const a=e.seed+i*TAU/count+(reducedMotion?0:u*1.8);
            const sx=p.x+Math.cos(a)*(r+2.4), sy=p.y-3-u*9+Math.sin(a)*(r+2.4)*.5;
            const ex=p.x+Math.cos(a)*r, ey=p.y-3-u*9+Math.sin(a)*r*.5;
            ctx.moveTo(sx,sy);
            ctx.lineTo(ex,ey);
          }
          if(!simple)stroke(ctx,2.4,e.color,fade*.26);
          stroke(ctx,.95,e.color,fade);
          ctx.fillStyle='#fffbe4';
          ctx.globalAlpha=fade;
          for(let i=0;i<count;i++) {
            const a=e.seed+i*TAU/count+(reducedMotion?0:u*1.8);
            ctx.fillRect(p.x+Math.cos(a)*r-.65,p.y-3-u*9+Math.sin(a)*r*.5-.65,1.3,1.3);
          }
          break;
        }
        case 'slash':
          slash(ctx,cam,e,reducedMotion?.25:u,fade,simple,this.point);
          break;
        case 'dart': {
          const target=cam.project(e.to.x,e.to.y,this.point);
          const dx=target.x-p.x,dy=target.y-p.y;
          const head=reducedMotion?.75:u,tail=Math.max(0,head-.28);
          const hx=p.x+dx*head, hy=p.y+dy*head-6;
          ctx.beginPath();
          ctx.moveTo(p.x+dx*tail,p.y+dy*tail-6);
          ctx.lineTo(hx,hy);
          if(!simple)stroke(ctx,3.2,e.color,fade*.26);
          stroke(ctx,1.25,e.color,fade);
          if(!simple)stroke(ctx,.55,'#fffdf0',fade*.9);
          ctx.fillStyle='#fffbe6';
          ctx.globalAlpha=fade;
          ctx.fillRect(hx-.8,hy-.8,1.6,1.6);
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
