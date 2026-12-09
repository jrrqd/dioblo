import { courtFor, view, pedestals, guardians } from './boss-court.js';
import { weather } from './realm-weather.js';
import { torchPulse } from './fire.js';

function css(rgb,a=1){
  return 'rgba('+rgb.map(v=>Math.round(v*255)).join(',')+','+a+')';
}

export class CanvasCourt {
  constructor(f){
    this.info=courtFor(f);
    const a=this.info;
    if(!a || typeof Image==='undefined')return;
    this.view=view(a.id);
    this.seals=view('seals');
    this.bowls=view('braziers');
    this.statues=view('shrines');
    this.tint=css(a.fire,.66);
    this.sky=css(a.sky,.55);
    this.p={};
  }
  begin(ctx,cam){
    const a=this.info;
    this.near=!!this.view && Math.hypot(cam.x-a.x,cam.y-a.y)<a.radius+9;
    if(!this.near)return;
    if(this.view.naturalWidth){
      ctx.save();
      ctx.drawImage(this.view,-8-Math.sin(cam.x*.04)*7,-8-Math.sin(cam.y*.04)*7,496,286);
      ctx.restore();
    }
    cam.project(a.x,a.y,this.p);
  }
  local(x,y){
    if(!this.near || !this.info)return false;
    const span=Math.max(9,(this.info.half||9)+2);
    return Math.abs(x+.5-this.info.x)<=span && Math.abs(y+.5-this.info.y)<=span;
  }
  seal(ctx,scene){
    if(!this.near || !this.seals.naturalWidth)return;
    const im=this.seals,w=im.width/3,h=im.height/2;
    const {index,radius,fire}=this.info;
    const r=radius*14.142*scene.cam.zoom;
    const {x,y}=this.p;
    const boss=scene.hud.activeElite;
    const phase=boss?.dead?0:(boss?.phase||1);
    const winding=boss?.state==='wind'||boss?.state==='charge';
    ctx.save();ctx.translate(x,y);ctx.scale(1,.5);
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
    ctx.clip();
    ctx.fillStyle='#090b16';ctx.globalAlpha=.48;ctx.fill();
    ctx.globalAlpha=winding?.41:.65;
    ctx.drawImage(im,w*(index%3),h*Math.floor(index/3),w,h,-r,-r,2*r,2*r);
    // Outer and inner ceremonial rings glow brighter as the guardian enrages.
    const heat=phase>1?Math.min(1,(phase-1)*.45+(winding?.2:0)):(winding?.15:0);
    ctx.globalAlpha=.26+heat*.42;
    ctx.strokeStyle=css(fire,1);
    ctx.lineWidth=1.6*scene.cam.zoom;
    ctx.beginPath();ctx.arc(0,0,r*.94,0,Math.PI*2);ctx.stroke();
    if(phase>1){
      ctx.globalAlpha=.18+heat*.28;
      ctx.lineWidth=1.1*scene.cam.zoom;
      ctx.beginPath();ctx.arc(0,0,r*.74,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  stand(ctx,p,statue,time,settings,seed){
    const image=statue?this.statues:this.bowls;
    if(!image?.naturalWidth)return false;
    const box=(statue?guardians:pedestals)[this.info.index];
    const h=statue?32:26,w=h*box[2]/box[3];
    ctx.save();ctx.translate(p.x,p.y-9);
    if(statue){
      const aura=ctx.createRadialGradient(0,-h*.35,2,0,-h*.35,w*.95);
      aura.addColorStop(0,css(this.info.fire,.24));aura.addColorStop(1,css(this.info.fire,0));
      ctx.fillStyle=aura;ctx.fillRect(-w,-h,w*2,h*1.15);
    }
    ctx.drawImage(image,...box,-w*.5,-h,w,h);
    if(!statue){
      const t=settings.reducedMotion?0:time;
      const flame=16*torchPulse(t,seed);
      const tint=this.info.fire;
      ctx.translate(0,-h*.88);
      const glow=ctx.createRadialGradient(0,-4,1,0,-4,23);
      glow.addColorStop(0,css(tint,.66));glow.addColorStop(1,css(tint,0));
      ctx.fillStyle=glow;ctx.fillRect(-23,-27,46,46);
      for(let i=-1;i<=1;i++){
        const ht=flame*(i===0?1:.63+.18*Math.sin(t*8+seed+i));
        const x=i*2.1,lean=Math.sin(t*5+seed+i*3)*2.6;
        const grad=ctx.createLinearGradient(0,0,0,-ht);
        grad.addColorStop(0,'#fff6d6');grad.addColorStop(.54,css(tint,.96));grad.addColorStop(1,css(tint,.24));
        ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(x-2.3,0);
        ctx.bezierCurveTo(x-4.2,-ht*.5,x+lean,-ht*.6,x+lean,-ht);
        ctx.bezierCurveTo(x+lean+1,-ht*.51,x+4.2,-ht*.44,x+2.1,0);ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }
  atmosphere(ctx,cam,time,settings) {
    if(this.near)weather(ctx,this.info.weather,cam,time,settings);
  }
}
