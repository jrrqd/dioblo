// A last gesture after the guardian falls. Coordinates follow the camera and
// the living player. This never creates an item or changes the combat clock.
import { paintRelic } from './reward-art.js';

const themes={
  kumbookarno:['#ff8138',10,-2.4],
  buto_ijo:['#d5ea76',4,1.1],
  sundel_bolong:['#ffa3c6',5,-1.65],
  rangda:['#ff695b',8,1.9],
  bujang_ganong:['#ffad49',6,2.4],
  nyai_roro_kidul:['#67f7ed',3,-2.25],
  batara_kala:['#db9dff',9,-1.45],
};
const tau=Math.PI*2;
const clamp=n=>Math.max(0,Math.min(1,n));

export function drawFarewell(ctx,g){
  const c=g.bossCue;
  if(c?.kind!=='victory'||!themes[c.id]||!Number.isFinite(c.x))return;
  const age=g.floorT-c.at,settings=g.app.data.settings;
  if(age<0||age>1.16||settings.reducedMotion)return;
  const [color,count,spin]=themes[c.id];
  const from=g.cam.project(c.x,c.y),p=g.player,to=g.cam.project(p.x,p.y);
  const zoom=g.cam.zoom;
  ctx.save();
  ctx.translate(from.x,from.y);
  ctx.scale(zoom,zoom);
  ctx.globalCompositeOperation='lighter';
  // Ascending spirit light pillar at the guardian's fall site.
  const pillar=clamp(age/.52);
  if(pillar<1){
    const k=Math.sin(pillar*Math.PI);
    const pw=4+10*(1-pillar),ph=28+46*pillar;
    ctx.globalAlpha=k*.48;
    ctx.fillStyle=color;
    ctx.fillRect(-pw*.5,-ph,pw,ph);
    ctx.globalAlpha=k*.72;
    ctx.fillStyle='#fff6d4';
    ctx.fillRect(-pw*.18,-ph*.85,pw*.36,ph*.85);
  }
  // Project the broken outer and inner ritual seals at ground level.
  const open=clamp(age/.72),r=7+36*(1-(1-open)**3);
  ctx.save();ctx.scale(1,.5);
  ctx.strokeStyle=color;ctx.lineWidth=.88;
  ctx.globalAlpha=Math.sin(open*Math.PI)*.72;
  for(let i=0;i<count;i++){
    const a=tau*i/count+open*spin*.45;
    ctx.beginPath();ctx.arc(0,0,r,a,a+tau*.78/count);ctx.stroke();
  }
  if(!settings.lowQuality){
    ctx.strokeStyle='#fff3cc';ctx.lineWidth=.58;
    ctx.globalAlpha=Math.sin(open*Math.PI)*.52;
    for(let i=0;i<count;i++){
      const a=tau*i/count-open*spin*.65;
      ctx.beginPath();ctx.arc(0,0,r*.58,a,a+tau*.52/count);ctx.stroke();
    }
  }
  ctx.restore();
  const dx=(to.x-from.x)/zoom,dy=(to.y-from.y)/zoom;
  for(let j=0;j<count;j++){
    const t=clamp((age-.12-.15*j/count)/.87);
    if(t===0||t===1)continue;
    const u=t*t*(3-2*t),k=Math.sin(t*Math.PI);
    const angle=j*tau/count+spin*t;
    const x=dx*u+Math.cos(angle)*k*25;
    const y=(dy-12)*u-8*(1-u)-k*(27+10*Math.sin(angle));
    ctx.globalAlpha=k*.84;
    ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(x,y,1.35,2.0,angle,0,tau);ctx.fill();
    ctx.fillStyle='#fff5ce';ctx.fillRect(x-.52,y-.52,1.04,1.04);
    if(settings.lowQuality)continue;
    ctx.globalAlpha=.4*k;ctx.strokeStyle=color;ctx.lineWidth=.72;
    ctx.beginPath();ctx.moveTo(x,y);
    for(let i=1;i<=7;i++){
      const v=Math.max(0,t-i*.017),w=v*v*(3-2*v),f=Math.sin(v*Math.PI),a=j*tau/count+spin*v;
      ctx.lineTo(dx*w+Math.cos(a)*f*25,(dy-12)*w-8*(1-w)-f*(27+10*Math.sin(a)));
    }
    ctx.stroke();
  }
  // Only show a trophy in campaign. Practice has no drops.
  if(g.relicNotice?.id===c.id && age>.19){
    const v=clamp((age-.19)/.86),f=Math.sin(Math.PI*v),u=v**3;
    const rx=dx*u,ry=-10+u*(dy-4)-28*f,rs=8+12*f;
    if(!settings.lowQuality){
      ctx.globalAlpha=Math.min(1,f*2)*.48;
      ctx.fillStyle=color;
      ctx.beginPath();ctx.arc(rx,ry,rs*.78,0,tau);ctx.fill();
    }
    ctx.globalAlpha=Math.min(1,f*3);
    ctx.globalCompositeOperation='source-over';
    paintRelic(ctx,c.id,rx,ry,rs);
  }
  ctx.restore();
}
