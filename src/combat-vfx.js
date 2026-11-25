// World-space visual events: gameplay owns hit tests; these never apply damage.
import { W, H } from './config.js';
export const ELEMENT_COLORS={physical:'#e5caa1',fire:'#ff8c3c',shock:'#9bcfff',poison:'#9ccc63',spirit:'#bc9aff'};
export class CombatVfx {
 constructor(){this.events=[];}
 emit(kind,x,y,{radius=1,color=ELEMENT_COLORS.physical,angle=0,arc=Math.PI,to=null,life=.45}={}){
  if(this.events.length>=40)this.events.shift();
  this.events.push({kind,x,y,radius,color,angle,arc,to:to?{x:to.x,y:to.y}:null,life,t:0,seed:Math.random()*10});
 }
 update(dt=1/60){for(const e of this.events)e.t+=dt;this.events=this.events.filter(e=>e.t<e.life);}
 reset(){this.events.length=0;}
 addLights(lighting,cam,{reducedMotion,lowQuality}={}){
  if(reducedMotion)return;
  for(const e of this.events.slice(-(lowQuality?4:12))){const p=cam.project(e.x,e.y);if(p.x< -100||p.x>W+100||p.y< -100||p.y>H+100)continue;lighting.add(p.x,p.y-6,Math.min(100,25+e.radius*16),e.color,(1-e.t/e.life)*.35);}
 }
 draw(ctx,cam,{reducedMotion,lowQuality}={}){
  ctx.save();ctx.globalCompositeOperation=reducedMotion?'source-over':'screen';
  const events=this.events.slice(-(lowQuality?12:40));
  for(const e of events){
   const u=e.t/e.life,fade=(1-u)*(reducedMotion?.32:.8),p=cam.project(e.x,e.y);
   if(!e.to&&(p.x< -150||p.x>W+150||p.y< -100||p.y>H+100))continue;
   ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.lineWidth=1;ctx.globalAlpha=fade;
   if(e.kind==='bolt'&&e.to){
    const q=cam.project(e.to.x,e.to.y);ctx.beginPath();ctx.moveTo(p.x,p.y-10);
    const segments=lowQuality?5:9;
    for(let i=1;i<=segments;i++){const f=i/segments,j=i===segments?0:Math.sin(i*12.7+e.seed)*(reducedMotion?0:4);ctx.lineTo(p.x+(q.x-p.x)*f+j,p.y+(q.y-p.y)*f-10-j*.5);}
    if(!reducedMotion){ctx.lineWidth=4;ctx.globalAlpha=fade*.18;ctx.stroke();}
    ctx.lineWidth=1;ctx.globalAlpha=fade;ctx.stroke();continue;
   }
   const radius=e.radius*(e.kind==='impact'?.3+u*.7:reducedMotion?1:.65+Math.sin(Math.min(1,u*2)*Math.PI/2)*.35);
   const arc=e.kind==='slash'||e.kind==='cone'?e.arc:Math.PI;
   const start=e.angle-arc,end=e.angle+arc;
   ctx.beginPath();
   if(e.kind==='cone')ctx.moveTo(p.x,p.y);
   for(let i=0;i<=32;i++){const a=start+(end-start)*i/32,point=cam.project(e.x+Math.cos(a)*radius,e.y+Math.sin(a)*radius);if(i===0&&e.kind!=='cone')ctx.moveTo(point.x,point.y);else ctx.lineTo(point.x,point.y);}
   if(e.kind==='cone'){ctx.closePath();ctx.globalAlpha=fade*.3;ctx.fill();}
   if(!reducedMotion){ctx.lineWidth=e.kind==='slash'?5:3;ctx.globalAlpha=fade*.2;ctx.stroke();}
   ctx.lineWidth=e.kind==='slash'?1.6:.8;ctx.globalAlpha=fade;ctx.stroke();
   if(e.kind==='impact'&&!reducedMotion){for(let i=0;i<6;i++){const a=i*Math.PI/3+e.seed;ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*u*7,p.y-7+Math.sin(a)*u*5);ctx.lineTo(p.x+Math.cos(a)*(4+u*15),p.y-7+Math.sin(a)*(3+u*9));ctx.stroke();}}
   if(e.kind==='cone'&&!reducedMotion&&!lowQuality){for(let i=0;i<9;i++){const a=start+(end-start)*(i+.5)/9,d=e.radius*(.2+.8*u),q=cam.project(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d);ctx.globalAlpha=fade*.65;ctx.beginPath();ctx.moveTo(q.x-2,q.y);ctx.quadraticCurveTo(q.x-5,q.y-7,q.x+Math.sin(i+u*8)*4,q.y-9-(1-u)*8);ctx.quadraticCurveTo(q.x+5,q.y-5,q.x+2,q.y);ctx.closePath();ctx.fill();ctx.strokeStyle='#ffdc92';ctx.lineWidth=.6;ctx.stroke();ctx.strokeStyle=e.color;}}
  }
  ctx.restore();
 }
}
