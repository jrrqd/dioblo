import { W, H } from '../config.js';
import { t } from '../i18n.js';
import { getFontScale } from '../ui.js';

const images = new Map();
export function painting(path) {
  if (typeof Image === 'undefined') return null;
  if (!images.has(path)) {
    const image = new Image();
    image.decoding = 'async';
    image.src = new URL('../../assets/' + path, import.meta.url).href;
    images.set(path, image);
  }
  const image = images.get(path);
  return image.complete && image.naturalWidth ? image : null;
}

export const GATE = 'cinematic/05-gate.webp';
export const COURT = 'cinematic/01-kraton.webp';
export const PORTRAITS = 'painted/portraits.webp';
export const GOLD = '#e9c68c';
export const IVORY = '#fff0d5';

export function lettering(ctx, value, x, y, size, color, options = {}) {
  const { serif = false, align = 'center', tracking = 0, width = W, fixed = false } = options;
  const height = fixed ? size : size * getFontScale();
  ctx.save();
  ctx.font = serif ? `normal ${height}px Georgia, 'Times New Roman', serif` : `500 ${height}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = tracking + 'px';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, width);
  ctx.restore();
}

export function diamond(ctx, x, y, r, color = GOLD) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y-r);
  ctx.lineTo(x+r*.7, y);
  ctx.lineTo(x, y+r);
  ctx.lineTo(x-r*.7, y);
  ctx.closePath();
  ctx.fill();
}

export function rule(ctx, x, y, width) {
  const line = ctx.createLinearGradient(x, 0, x+width, 0);
  line.addColorStop(0,'rgba(233,198,140,0)');
  line.addColorStop(.5,'rgba(233,198,140,.92)');
  line.addColorStop(1,'rgba(233,198,140,0)');
  ctx.fillStyle = line;
  ctx.fillRect(x,y,width,.45);
  diamond(ctx,x+width/2,y,2.1);
}

export function logo(ctx, y) {
  const metal = ctx.createLinearGradient(0,y-17,0,y+15);
  metal.addColorStop(0,'#fff1bc');
  metal.addColorStop(.45,'#f1dbb3');
  metal.addColorStop(.51,'#c19a62');
  metal.addColorStop(.87,'#d4b381');
  metal.addColorStop(1,'#845f36');
  ctx.save();
  ctx.shadowColor = '#130707';
  ctx.shadowBlur = 8;
  lettering(ctx, 'DIOBLO', W/2+2, y, 37, metal, {serif:true,tracking:3.4,fixed:true});
  ctx.restore();
  lettering(ctx, 'LOKA KADHATON', W/2+1, y+21, 8.2, IVORY, {serif:true,tracking:2.8,fixed:true});
}

export function backdrop(ctx,path,shade) {
  const image = painting(path);
  ctx.fillStyle = '#0f1116';
  ctx.fillRect(0,0,W,H);
  if (image) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image,0,0,W,H);
    ctx.restore();
  }
  const gradient = ctx.createLinearGradient(0,0,0,H);
  gradient.addColorStop(0,`rgba(5,6,10,${shade})`);
  gradient.addColorStop(.6,`rgba(5,6,10,${shade*.8})`);
  gradient.addColorStop(1,`rgba(5,6,10,${Math.min(1,shade+.5)})`);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,W,H);
}

export function torchlight(ctx, x, y, time, still) {
  const phase=time*4.4+x;
  const intensity=still ? .64 : .64+.07*Math.sin(phase)+.04*Math.sin(phase*2.1);
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=intensity;
  const light=ctx.createRadialGradient(x,y,0,x,y,34);
  light.addColorStop(0,'#ffbe56');
  light.addColorStop(.25,'rgba(242,88,20,.52)');
  light.addColorStop(1,'rgba(170,65,10,0)');
  ctx.fillStyle=light;
  ctx.fillRect(x-34,y-34,68,68);
  if(!still) {
    for(let i=0;i<15;i++){
      const life=(time*(.14+.017*(i%5))+i*.37)%1;
      const drift=(i%2===0 ? 1 : -1)*life*life*28;
      const px=x+drift+Math.sin(phase*.4+i)*life*8;
      ctx.globalAlpha=Math.sin(Math.PI*life)*.9;
      ctx.fillStyle=i%3===0?'#ffdfa2':'#fa8435';
      ctx.fillRect(px,y-life*(28+i*2),.6,1.2);
    }
  }
  ctx.restore();
}

export function contains(point, rect) {
  return point.inside && point.x>=rect.x && point.y>=rect.y &&
    point.x<rect.x+rect.w && point.y<rect.y+rect.h;
}

export function choice(ctx, rect, selected, primary=false) {
  const {x,y,w,h,label}=rect;
  ctx.fillStyle=selected?'#57331c':primary?'#392117':'rgba(8,10,14,.82)';
  ctx.fillRect(x,y,w,h);
  ctx.lineWidth=.5;
  ctx.strokeStyle=selected||primary?'#e2ba7a':'#806340';
  ctx.strokeRect(x+.25,y+.25,w-.5,h-.5);
  lettering(ctx,t(label),x+w/2,y+h/2,primary?9.8:8.5,selected||primary?IVORY:'#dbd1c0',{width:w-6});
}

export function waitForPaintings() {
  return Promise.all([...images.values()].map(image=>image.complete?null:new Promise(resolve=>{
    image.addEventListener('load',resolve,{once:true});
    image.addEventListener('error',resolve,{once:true});
  })));
}
