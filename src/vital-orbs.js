// Reuse the engraved frames across the run. Only the liquid and its highlights move.
import { clamp } from './config.js';
import { getFontScale } from './ui.js';
import { t } from './i18n.js';

const TAU = Math.PI * 2;
const RADIUS = 17.7;
const DIAMETER = 58;
const SCALE = 3;

function disc(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

function layer() {
  const c = document.createElement('canvas');
  c.width = c.height = DIAMETER * SCALE;
  const ctx = c.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.translate(DIAMETER / 2, DIAMETER / 2);
  return ctx;
}

function makeVessel(red) {
  const ctx = layer();
  const brass = ctx.createLinearGradient(-14, -22, 18, 23);
  brass.addColorStop(0, '#ffdfa1');
  brass.addColorStop(.19, '#b78854');
  brass.addColorStop(.35, '#453322');
  brass.addColorStop(.67, '#e4be7a');
  brass.addColorStop(.85, '#644a35');
  brass.addColorStop(1, '#ae7f47');
  disc(ctx, 0, 0, 22.5);
  ctx.fillStyle = brass;
  ctx.fill();
  disc(ctx, 0, 0, 21.5);
  ctx.fillStyle = '#1a1818';
  ctx.fill();
  ctx.strokeStyle = brass;
  ctx.lineWidth = .5;
  for (let i = 0; i < 24; i++) {
    // Paired rice grains, joined at the outer border.
    ctx.rotate(TAU / 24);
    ctx.beginPath();
    ctx.ellipse(0, -20.1, .8, 1.15, .65, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(1.7, -20, .8, 1.15, -.65, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(1.5,-22,5,-21);
    ctx.quadraticCurveTo(2.4,-19.4,0,-18.8);
    ctx.quadraticCurveTo(-2.4,-19.4,-5,-21);
    ctx.quadraticCurveTo(-1.5,-22,0,-26);
    ctx.fillStyle = brass;
    ctx.fill();
    disc(ctx,0,-21.5,1.3);
    ctx.fillStyle = red ? '#9e2b24' : '#0e6083';
    ctx.fill();
  }
  disc(ctx,0,0,RADIUS + .5);
  ctx.strokeStyle = brass;
  ctx.lineWidth = .75;
  ctx.stroke();
  const empty = ctx.createRadialGradient(-5,-7,1,0,1,21);
  empty.addColorStop(0,'#302d35');
  empty.addColorStop(1,'#03070a');
  ctx.fillStyle = empty;
  ctx.fill();

  const liquid = layer();
  const paint = liquid.createLinearGradient(-5,-18,5,19);
  paint.addColorStop(0,red ? '#ffa778' : '#c6f6ff');
  paint.addColorStop(.23,red ? '#f35a36' : '#43c6ee');
  paint.addColorStop(.57,red ? '#a50c21' : '#174995');
  paint.addColorStop(1,red ? '#3a0613' : '#0c133e');
  liquid.fillStyle = paint;
  disc(liquid,0,0,RADIUS);
  liquid.fill();

  const glass = layer();
  const highlight = glass.createRadialGradient(-4,-6,3,0,0,18);
  highlight.addColorStop(0,'rgba(255,237,218,.16)');
  highlight.addColorStop(.57,'rgba(10,5,8,.05)');
  highlight.addColorStop(.9,'rgba(10,5,8,.5)');
  highlight.addColorStop(1,'rgba(10,5,8,.88)');
  glass.fillStyle = highlight;
  disc(glass,0,0,RADIUS);
  glass.fill();
  glass.beginPath();
  glass.ellipse(-6,-10,6.5,2.25,-.56,0,TAU);
  glass.fillStyle='rgba(255,250,226,.31)';
  glass.fill();
  glass.strokeStyle='rgba(255,253,222,.6)';
  glass.lineWidth=.72;
  glass.beginPath();
  glass.arc(0,0,15,3.35,4.4);
  glass.stroke();
  return { frame:ctx.canvas, liquid:liquid.canvas, glass:glass.canvas };
}

function paint(ctx,image) {
  ctx.drawImage(image,-DIAMETER/2,-DIAMETER/2,DIAMETER,DIAMETER);
}

function contents(ctx, s, time, steady, red) {
  const r = RADIUS;
  const level = r * (1 - 2*s.level);
  if (s.level <= .001) return;
  if (s.level >= .999) {
    paint(ctx,s.liquid);
    return;
  }
  const amp = steady ? 0 : Math.min(2.5, .45+s.energy+Math.abs(s.tilt)*.35);
  const surface = x => level + Math.sin(x*.23+time*2.7)*amp + (steady ? 0 : s.tilt*x/r);
  ctx.save();
  disc(ctx,0,0,r);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-r,surface(-r));
  for(let x=-16;x<=18;x+=2)ctx.lineTo(x,surface(x));
  ctx.strokeStyle = red ? '#ffa779' : '#acecfd';
  ctx.lineWidth = .95;
  ctx.stroke();
  ctx.lineTo(r,r+1);
  ctx.lineTo(-r,r+1);
  ctx.closePath();
  ctx.clip();
  paint(ctx,s.liquid);
  ctx.restore();
}

export class VitalOrbs {
  constructor() {
    this.states = {};
  }

  draw(ctx, {key,x,y,value,max,time,px,py,reducedMotion}) {
    const red = key==='hp';
    const pct = max>0 ? clamp(value/max,0,1) : 0;
    const s = this.states[key] ||= { ...makeVessel(red),level:pct,last:pct,time,px,py,energy:0,tilt:0,flash:0 };
    const dt = clamp(time-s.time,0,.05);
    const change = pct-s.last;
    const velocity = dt ? clamp(((px-s.px)-(py-s.py))/dt,-5,5) : 0;
    s.energy = Math.min(2,s.energy*Math.exp(-dt*3)+Math.abs(change)*7);
    s.tilt += (velocity*.35-s.tilt)*Math.min(1,dt*7);
    if (change) {
      s.flash=1;
      s.healing=change>0;
    }
    s.flash = Math.max(0,s.flash-dt*2.6);
    s.level += (pct-s.level)*Math.min(1,dt*10);
    if(reducedMotion || pct===0 || time<s.time)s.level=pct;
    s.last=pct;
    s.time=time;
    s.px=px;
    s.py=py;

    ctx.save();
    ctx.translate(x,y);
    paint(ctx,s.frame);
    contents(ctx,s,time,reducedMotion,red);
    if(!reducedMotion && s.level>.09) {
      ctx.fillStyle=red?'rgba(255,208,172,.25)':'rgba(190,244,255,.34)';
      for(let i=0;i<4;i++) {
        const yy=13-((time*(3+i*.7)+i*8)%26);
        if(yy<18*(1-2*s.level)+2)continue;
        disc(ctx,Math.sin(time*.8+i*2)*8,yy,.45+i*.12);
        ctx.fill();
      }
    }
    paint(ctx,s.glass);
    if(s.flash && !reducedMotion) {
      ctx.globalAlpha=s.flash*.27;
      ctx.fillStyle=s.healing?'#fffbe0':'#ff8060';
      disc(ctx,0,0,RADIUS);
      ctx.fill();
      ctx.globalAlpha=1;
    }
    if(red && pct>0 && pct<.25) {
      ctx.strokeStyle='#ff6747';
      ctx.lineWidth=.95;
      ctx.globalAlpha=reducedMotion?.66:.66+.25*Math.sin(time*4.5);
      disc(ctx,0,0,23.1);
      ctx.stroke();
      ctx.globalAlpha=1;
    }
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const scale=Math.min(getFontScale(),1.4);
    ctx.font='600 '+7.2*scale+'px system-ui,sans-serif';
    ctx.fillStyle='#e9d4af';
    ctx.fillText(t(red?'DARAH':'ROH'),0,-31,48);
    ctx.fillStyle='rgba(6,10,14,.54)';
    ctx.fillRect(-19,2,38,11);
    ctx.font='bold '+8.1*scale+'px system-ui,sans-serif';
    ctx.fillStyle=red?'#ffead3':'#d6f9ff';
    ctx.fillText(Math.ceil(value)+'/'+Math.ceil(max),0,7.5,36);
    ctx.restore();
  }
}
