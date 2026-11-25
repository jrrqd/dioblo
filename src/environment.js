// Small world-anchored atmospheric effects, independent of combat particles.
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
