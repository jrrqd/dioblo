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
    ctx.fillStyle = red ? '#b53028' : '#127098';
    ctx.fill();
    disc(ctx,-.35,-21.85,.45);
    ctx.fillStyle = red ? 'rgba(255,205,175,.72)' : 'rgba(195,245,255,.78)';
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
  if (s.level <= .001 && (!red || (s.trail || 0) <= .001)) return;
  ctx.save();
  disc(ctx,0,0,r);
  ctx.clip();
  // Trailing damage ghost band shows recent HP loss clearly
  if (red && !steady && s.trail > s.level + .008) {
    const trailY = r * (1 - 2*s.trail);
    ctx.fillStyle = 'rgba(255, 206, 122, .48)';
    ctx.fillRect(-r, trailY, r * 2, Math.max(1, level - trailY + 2));
  }
  if (s.level >= .999) {
    paint(ctx,s.liquid);
  } else if (s.level > .001) {
    const amp = steady ? 0 : Math.min(2.6, .48+s.energy+Math.abs(s.tilt)*.35);
    const surface = x => level
      + Math.sin(x*.23+time*2.8)*amp
      + (steady ? 0 : Math.sin(x*.41-time*3.9)*amp*.32 + s.tilt*x/r);
    // Subtle back-crest meniscus for depth
    if (!steady) {
      ctx.beginPath();
      ctx.moveTo(-r, level + Math.sin(-r*.21-time*2.2)*amp*.65);
      for(let x=-16;x<=18;x+=3)ctx.lineTo(x, level + Math.sin(x*.21-time*2.2)*amp*.65);
      ctx.strokeStyle = red ? 'rgba(255,140,104,.42)' : 'rgba(128,225,255,.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-r,surface(-r));
    for(let x=-16;x<=18;x+=2)ctx.lineTo(x,surface(x));
    ctx.lineTo(r,r+1);
    ctx.lineTo(-r,r+1);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    paint(ctx,s.liquid);
    // Soft luminous shimmer band just beneath the liquid meniscus
    if (!steady) {
      const shimmerX = Math.sin(time * 1.35) * 6;
      const glow = ctx.createRadialGradient(shimmerX, level + 3, 1, shimmerX, level + 4, 13);
      glow.addColorStop(0, red ? 'rgba(255,214,164,.32)' : 'rgba(205,250,255,.36)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.restore();
    // Crisp bright meniscus rim stroke
    ctx.beginPath();
    ctx.moveTo(-r,surface(-r));
    for(let x=-16;x<=18;x+=2)ctx.lineTo(x,surface(x));
    ctx.strokeStyle = red ? '#ffbe94' : '#c8f4ff';
    ctx.lineWidth = 1.05;
    ctx.stroke();
  }
  ctx.restore();
}

export class VitalOrbs {
  constructor() {
    this.states = {};
  }

  draw(ctx, {key,x,y,value,max,time,px,py,reducedMotion}) {
    const red = key==='hp';
    const pct = max>0 ? clamp(value/max,0,1) : 0;
    const s = this.states[key] ||= { ...makeVessel(red),level:pct,trail:pct,last:pct,time,px,py,energy:0,tilt:0,flash:0 };
    const dt = clamp(time-s.time,0,.05);
    const change = pct-s.last;
    const velocity = dt ? clamp(((px-s.px)-(py-s.py))/dt,-5,5) : 0;
    s.energy = Math.min(2,s.energy*Math.exp(-dt*3)+Math.abs(change)*7.5);
    s.tilt += (velocity*.35-s.tilt)*Math.min(1,dt*7);
    if (change) {
      s.flash=1;
      s.healing=change>0;
    }
    s.flash = Math.max(0,s.flash-dt*2.6);
    s.level += (pct-s.level)*Math.min(1,dt*10);
    s.trail = pct >= s.trail ? pct : Math.max(pct, s.trail - dt * .32);
    if(reducedMotion || pct===0 || time<s.time) { s.level=pct; s.trail=pct; }
    s.last=pct;
    s.time=time;
    s.px=px;
    s.py=py;

    ctx.save();
    ctx.translate(x,y);
    paint(ctx,s.frame);
    contents(ctx,s,time,reducedMotion,red);
    if(!reducedMotion && s.level>.08) {
      ctx.save();
      disc(ctx,0,0,RADIUS);
      ctx.clip();
      for(let i=0;i<6;i++) {
        const yy=14-((time*(2.8+i*.65)+i*5.3)%28);
        if(yy<18*(1-2*s.level)+1.5)continue;
        const bx=Math.sin(time*(.75+i*.15)+i*2.1)*(7.5-(i%2)*2.2);
        const br=.42+(i%3)*.18;
        ctx.fillStyle=red?'rgba(255,216,180,.30)':'rgba(198,247,255,.38)';
        disc(ctx,bx,yy,br);
        ctx.fill();
      }
      ctx.restore();
    }
    paint(ctx,s.glass);
    if(s.flash && !reducedMotion) {
      ctx.globalAlpha=s.flash*.3;
      ctx.fillStyle=s.healing?'#fffbe0':'#ff8060';
      disc(ctx,0,0,RADIUS);
      ctx.fill();
      ctx.strokeStyle=s.healing?'#fff6c4':'#ff9a76';
      ctx.lineWidth=1.1;
      ctx.globalAlpha=s.flash*.65;
      disc(ctx,0,0,RADIUS+.3);
      ctx.stroke();
      ctx.globalAlpha=1;
    }
    if(red && pct>0 && pct<.25) {
      // Double-beat cardiac danger pulse around the HP vessel
      const beat = reducedMotion
        ? .68
        : .48 + .38 * Math.pow(Math.max(0, Math.sin(time * 5.2)), 2)
            + .18 * Math.pow(Math.max(0, Math.sin(time * 5.2 - .85)), 2);
      ctx.strokeStyle='#ff5638';
      ctx.lineWidth=1.15;
      ctx.globalAlpha=clamp(beat,0,1);
      disc(ctx,0,0,23.2);
      ctx.stroke();
      if(!reducedMotion) {
        ctx.strokeStyle='#ff9a76';
        ctx.lineWidth=.75;
        ctx.globalAlpha=clamp(beat*.52,0,1);
        disc(ctx,0,0,24.6 + (beat-.48)*2.4);
        ctx.stroke();
      }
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
