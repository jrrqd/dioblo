// Canvas-native ceremonial vessels. No external assets or extra downloads.
import { text } from './ui.js';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function path(ctx, points, fill, stroke) {
  ctx.beginPath(); points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
}
export class VitalOrbs {
  constructor() { this.states = {}; }
  draw(ctx, { key, x, y, value, max, time, px, py, reducedMotion }) {
    const pct = max > 0 ? clamp(value/max,0,1) : 0;
    const s = this.states[key] ||= { level:pct, last:pct, time, px, py, energy:0, tilt:0, flash:0 };
    const dt = clamp(time-s.time,0,0.05);
    const change = pct-s.last;
    const movement = dt ? clamp(((px-s.px)-(py-s.py))/dt,-5,5) : 0;
    s.energy = Math.min(2, s.energy*Math.exp(-dt*3)+Math.abs(change)*7);
    s.tilt += (movement*0.35-s.tilt)*Math.min(1,dt*7);
    if(change) { s.flash=1; s.healing=change>0; }
    s.flash=Math.max(0,s.flash-dt*2);
    s.level += (pct-s.level)*Math.min(1,dt*9);
    if(reducedMotion) s.level=pct;
    Object.assign(s,{last:pct,time,px,py});
    const red=key==='hp', r=18, t=reducedMotion?0:time;
    const pulse=red&&pct>0&&pct<0.25?(reducedMotion?0.3:0.35+0.2*Math.sin(t*4)):0;
    ctx.save();ctx.translate(x,y);ctx.lineWidth=0.8;
    // Warm metal halo and recessed dark glass.
    const halo=ctx.createRadialGradient(0,0,16,0,0,28);
    halo.addColorStop(0,red?`rgba(220,43,30,${0.2+pulse})`:'rgba(41,143,220,0.25)');halo.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=halo;ctx.fillRect(-28,-28,56,56);
    const metal=ctx.createLinearGradient(-22,-24,20,25);
    metal.addColorStop(0,'#f2d49b');metal.addColorStop(.24,'#806044');metal.addColorStop(.5,'#2e2721');metal.addColorStop(.78,'#b38a50');metal.addColorStop(1,'#302419');
    circle(ctx,0,0,23);ctx.fillStyle=metal;ctx.fill();
    circle(ctx,0,0,20);ctx.fillStyle='#090e12';ctx.fill();
    // Batik kawung: paired seed-shaped petals around the bronze ring.
    for(let i=0;i<12;i++) {const a=i*TAU/12;ctx.save();ctx.rotate(a);ctx.strokeStyle='#dfbd78';ctx.beginPath();ctx.ellipse(0,-21.3,1.1,1.8,.6,0,TAU);ctx.stroke();ctx.restore();}
    ctx.save();circle(ctx,0,0,r);ctx.clip();
    const empty=ctx.createRadialGradient(-6,-8,1,0,0,23);empty.addColorStop(0,'#283038');empty.addColorStop(1,'#050709');ctx.fillStyle=empty;ctx.fillRect(-r,-r,r*2,r*2);
    if(s.level>0.001) {
      const level=r-2*r*s.level;
      const amp=reducedMotion?0:Math.min(2.6,0.45+s.energy+Math.abs(s.tilt)*.4);
      const surface = xx => level+Math.sin(xx*.23+t*2.7)*amp+Math.sin(xx*.46-t*3)*amp*.25+(reducedMotion?0:s.tilt*xx/r);
      ctx.beginPath();ctx.moveTo(-r,r+2);ctx.lineTo(-r,surface(-r));for(let xx=-r;xx<=r;xx++)ctx.lineTo(xx,surface(xx));ctx.lineTo(r,r+2);ctx.closePath();
      const liquid=ctx.createLinearGradient(-12,-18,9,20);
      for(const [stop,col] of red?[[0,'#ff9c79'],[.2,'#e74936'],[.5,'#a41326'],[1,'#310615']]:[[0,'#b4f4ff'],[.2,'#3db8ed'],[.5,'#1755ac'],[1,'#080d3d']])liquid.addColorStop(stop,col);
      ctx.fillStyle=liquid;ctx.fill();
      ctx.save();ctx.clip();
      // Interior veins of light drift with the liquid, and bubbles rise.
      for(let i=0;i<4;i++) {const yy=15-((t*(3+i*.7)+i*8)%35);const xx=Math.sin(t*.8+i*2)*10;circle(ctx,xx,yy,.55+i*.12);ctx.fillStyle=red?'rgba(255,179,133,.22)':'rgba(184,240,255,.32)';ctx.fill();}
      const glow=ctx.createRadialGradient(-7,-3,0,0,4,23);glow.addColorStop(0,'rgba(255,255,255,.18)');glow.addColorStop(1,'rgba(0,0,0,.4)');ctx.fillStyle=glow;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
      ctx.beginPath();for(let xx=-r;xx<=r;xx++)xx===-r?ctx.moveTo(xx,surface(xx)):ctx.lineTo(xx,surface(xx));ctx.strokeStyle=red?'#ffb093':'#b3f4ff';ctx.lineWidth=.7;ctx.stroke();
    }
    // Curved glass reflection, shaded edge, and a restrained recovery flash.
    const glass=ctx.createRadialGradient(-5,-7,5,0,0,19);glass.addColorStop(0,'rgba(255,255,255,0)');glass.addColorStop(.8,'rgba(0,0,0,.08)');glass.addColorStop(1,'rgba(0,0,0,.72)');ctx.fillStyle=glass;ctx.fillRect(-r,-r,2*r,2*r);
    ctx.beginPath();ctx.ellipse(-6,-10,6,2.5,-.5,0,TAU);ctx.fillStyle='rgba(255,241,220,.28)';ctx.fill();
    if(!reducedMotion&&s.flash){ctx.fillStyle=`rgba(${s.healing?'198,255,221':'255,168,139'},${s.flash*.18})`;ctx.fillRect(-r,-r,2*r,2*r);}
    ctx.restore();
    // Ceremonial silhouette outside the glass keeps the resource readable.
    if(red) {
      // Undulating keris blade at the left, hooked kerambit at the right.
      path(ctx,[[-22,12],[-26,7],[-24,2],[-28,-3],[-25,-8],[-27,-14],[-22,-26],[-23,-15],[-21,-10],[-24,-4],[-21,1],[-23,7],[-19,11]],'#a7aaa0','#e2cf9f');
      path(ctx,[[-28,12],[-17,9],[-16,12],[-27,15]],'#a37b43','#edc580');
      path(ctx,[[-24,14],[-21,13],[-18,22],[-22,24]],'#493024','#bc8c50');
      ctx.beginPath();ctx.moveTo(21,-22);ctx.bezierCurveTo(36,-5,28,10,19,13);ctx.bezierCurveTo(26,4,27,-4,21,-22);ctx.fillStyle='#9ba49d';ctx.fill();ctx.strokeStyle='#e2cf9f';ctx.stroke();
      circle(ctx,22,18,3);ctx.strokeStyle='#bd975b';ctx.lineWidth=2;ctx.stroke();
    } else {
      // Incense bowl and palm-leaf offerings at the foot of the spirit vessel.
      path(ctx,[[-14,18],[-10,25],[10,25],[14,18]],'#755033','#d7ae6c');
      path(ctx,[[-18,19],[-23,11],[-12,15],[-7,20]],'#63724b','#a5af76');
      path(ctx,[[18,19],[23,11],[12,15],[7,20]],'#63724b','#a5af76');
      for(let i=-1;i<=1;i++){ctx.strokeStyle='#d5ae71';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(i*4,19);ctx.lineTo(i*5,12);ctx.stroke();circle(ctx,i*5,12,.8);ctx.fillStyle='#ffd59a';ctx.fill();}
      for(let i=0;i<2;i++){ctx.beginPath();ctx.moveTo(23+i*2,7);ctx.bezierCurveTo(16+Math.sin(t+i)*3,-5,30,-8,22+Math.sin(t*.7+i)*3,-25);ctx.strokeStyle=`rgba(201,220,218,${.18+i*.08})`;ctx.lineWidth=1;ctx.stroke();}
    }
    ctx.restore();
    // Dark plaque separates digits from moving highlights.
    ctx.fillStyle='rgba(7,9,12,.85)';ctx.fillRect(x-23,y+5,46,11);
    text(ctx,Math.ceil(value)+'/'+max,x,y+6,red?'#ffe4cd':'#d9f3ff',{size:8,align:'center'});
    text(ctx,red?'DARAH':'ROH',x,y-32,'#e5c593',{size:8,align:'center'});
  }
}
