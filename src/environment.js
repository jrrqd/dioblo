// Small world-anchored atmospheric effects, independent of combat particles.
let crown;
function bakeCrown(){
  // One stamp per phase keeps gradients off the Canvas fallback's hot path.
  const strip=document.createElement('canvas');
  strip.width=64*12;strip.height=64;
  const c=strip.getContext('2d');
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    c.save();c.translate(i*64+32,40);
    const glow=c.createRadialGradient(0,-8,0,0,-8,31);
    glow.addColorStop(0,'#ffb431bc');glow.addColorStop(.44,'#ff6f1e4a');glow.addColorStop(1,'#ff751500');
    c.fillStyle=glow;c.fillRect(-32,-40,64,64);
    for(let n=-1;n<=1;n++){
      const h=(n?12:21)+Math.sin(a*2+n*3)*2.4+Math.cos(a+n);
      const skew=Math.sin(a+n)*3;
      const heat=c.createLinearGradient(0,0,0,-h);
      heat.addColorStop(0,'#fff9bb');heat.addColorStop(.45,'#ffce45');
      heat.addColorStop(1,'#ff68176c');
      const x=n*4;
      c.fillStyle=heat;c.beginPath();c.moveTo(x-3,0);
      c.bezierCurveTo(x-5,-h*.48,x+skew,-h*.68,x+skew*1.4,-h);
      c.bezierCurveTo(x+skew+2,-h*.56,x+6,-h*.31,x+2,0);
      c.fill();
    }
    c.restore();
  }
  return strip;
}

export function brazierFire(ctx,x,y,time,seed,settings){
  const phase=settings.reducedMotion?0:Math.floor(time*14+seed)%12;
  crown ||= bakeCrown();
  ctx.drawImage(crown,phase*64,0,64,64,x-14,y-17.5,28,28);
  torchAtmosphere(ctx,x,y-5,time,seed,settings);
}

export function torchAtmosphere(ctx,x,y,time,seed,settings={}) {
  if(settings.lowQuality)return;
  const t=settings.reducedMotion?0:time;
  ctx.save();
  for(let i=0;i<4;i++){
    const age=(t*.24+i*.25+seed*.13)%1;
    ctx.globalAlpha=(1-age)*.11;ctx.fillStyle='#b7ac8d';
    ctx.beginPath();ctx.ellipse(x+Math.sin(age*5+seed)*3,y-8-age*23,1+age*4,.7+age*2,0,0,Math.PI*2);ctx.fill();
  }
  if(!settings.reducedMotion)for(let i=0;i<3;i++){
    const age=(t*.55+i/3+seed*.21)%1;ctx.globalAlpha=(1-age)*.5;ctx.fillStyle='#e2a157';
    ctx.fillRect(x+Math.sin(seed+i+age*7)*2,y-age*16,.5,.8);
  }
  ctx.restore();
}
export function stairBeacon(ctx,x,y,time,settings={}) {
  ctx.save();const pulse=settings.reducedMotion?1:.85+Math.sin(time*2)*.15;
  ctx.strokeStyle='#c9b97d';ctx.globalAlpha=.65*pulse;ctx.lineWidth=.7;
  ctx.beginPath();ctx.ellipse(x,y,13,6,0,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-4,y-19+i*3);ctx.lineTo(x,y-17+i*3);ctx.lineTo(x+4,y-19+i*3);ctx.stroke();}
  ctx.restore();
}
