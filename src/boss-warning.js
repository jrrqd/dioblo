// Draw the exact primitives used by dangerAt(). Coordinates below are world
// tiles, isometrically projected once per pattern, including its wall mask.
const TAU=2*Math.PI;
const SAFE='#97f5d3';

function outline(ctx,z) {
  if(z.type==='disc') {
    ctx.moveTo(z.x+z.radius,z.y);
    ctx.arc(z.x,z.y,z.radius,0,TAU);
    if(z.inner) {
      ctx.moveTo(z.x+z.inner,z.y);
      ctx.arc(z.x,z.y,z.inner,0,TAU,true);
    }
  } else if(z.type==='sector') {
    ctx.moveTo(z.x,z.y);
    ctx.arc(z.x,z.y,z.radius,z.angle-z.arc*.5,z.angle+z.arc*.5);
    ctx.closePath();
  } else {
    const a=z.angle+Math.PI/2;
    ctx.moveTo(z.x-z.dy*z.width,z.y+z.dx*z.width);
    ctx.arc(z.x,z.y,z.width,a,a+Math.PI);
    ctx.arc(z.x+z.dx*z.length,z.y+z.dy*z.length,z.width,a+Math.PI,a+TAU);
    ctx.closePath();
  }
}

// Thin secondary marks are always inset. Only the continuous bright rim
// means danger, so an ornament never enlarges or obscures the hit footprint.
function engraving(ctx,c,z,u,scale) {
  ctx.save();
  ctx.translate(z.x,z.y);
  ctx.beginPath();
  if(z.type==='lane') {
    ctx.rotate(z.angle);
    const length=z.length,w=z.width;
    if(c.shape==='wave'||c.shape==='tide') {
      for(let side=-1;side<=1;side+=2) {
        for(let i=0;i<=24;i++) {
          const t=i/24;
          const y=side*w*(.63+.18*Math.sin(t*TAU*3-u*TAU));
          if(i===0)ctx.moveTo(0,y);
          else ctx.lineTo(t*length,y);
        }
      }
    } else if(c.kind==='fault') {
      ctx.moveTo(0,0);
      for(let i=1;i<=12;i++) {
        const y=w*.47*Math.sin(i*2.64),x=length*i/12;
        ctx.lineTo(x,y);
        if(i%3===1) {
          ctx.lineTo(x+.32,Math.sign(y)*w*.87);
          ctx.moveTo(x,y);
        }
      }
    } else if(c.shape==='rush') {
      for(let i=0;i<5;i++) {
        const x=length*(i+.5)/5;
        for(let side=-1;side<=1;side+=2) {
          ctx.moveTo(x-.14,side*w*.87);ctx.lineTo(x,side*w*.62);
        }
      }
    } else if(c.kind==='clock' || c.shape==='cross') {
      // Inset directional tick notches along chronos spokes & shadow knots
      const ticks=Math.max(4,Math.floor(length));
      for(let i=1;i<ticks;i++) {
        const x=length*i/ticks;
        ctx.moveTo(x,-w*.55);ctx.lineTo(x,w*.55);
      }
    }
  } else if(z.type==='sector') {
    ctx.rotate(z.angle);
    const r=z.radius;
    if(c.shape==='wheel'||c.shape==='wings') {
      ctx.moveTo(r*.19,0);
      ctx.quadraticCurveTo(r*.69,r*.14,r*.92,0);
      ctx.quadraticCurveTo(r*.58,-r*.14,r*.19,0);
    } else {
      // Inset cleave arc inside melee sectors (Jaws of Time, Spirit Embrace)
      ctx.arc(0,0,r*.72,-z.arc*.38,z.arc*.38);
    }
  } else if(z.inner) {
    const count=c.kind==='eclipse'?24:12;
    const r=z.inner;
    for(let i=0;i<count;i++) {
      const a=i*TAU/count;
      const dx=Math.cos(a),dy=Math.sin(a);
      const long=i%3===0;
      const outer=r+(long ? .78 : .43);
      ctx.moveTo(dx*outer,dy*outer);
      ctx.lineTo(dx*(r+.13),dy*(r+.13));
      if(long) {
        ctx.moveTo(dx*(r+.43)-dy*.15,dy*(r+.43)+dx*.15);
        ctx.lineTo(dx*(r+.13),dy*(r+.13));
        ctx.lineTo(dx*(r+.43)+dy*.15,dy*(r+.43)-dx*.15);
      }
    }
    if(c.kind==='eclipse') {
      ctx.moveTo(r+.95,0);
      ctx.arc(0,0,r+.95,0,TAU);
    }
  } else if(c.kind==='blossom') {
    for(let i=0;i<5;i++) {
      ctx.moveTo(.09,0);
      ctx.quadraticCurveTo(.5,.31,.73,0);
      ctx.quadraticCurveTo(.5,-.31,.09,0);
      ctx.rotate(TAU/5);
    }
  } else if(c.kind==='seals') {
    for(let i=0;i<3;i++) {
      ctx.moveTo(-.54,-.54);ctx.lineTo(.54,-.54);
      ctx.lineTo(.54,.54);ctx.lineTo(-.54,.54);ctx.closePath();
      ctx.rotate(Math.PI/6);
    }
  } else if(c.shape==='disc'||c.shape==='leap'||c.shape==='stones'||c.shape==='pools') {
    // Concentric fracture ring strictly inset inside impact discs
    const r=z.radius*.62;
    ctx.moveTo(r,0);ctx.arc(0,0,r,0,TAU);
    for(let i=0;i<4;i++) {
      const a=i*Math.PI*.5+Math.PI*.25;
      ctx.moveTo(Math.cos(a)*r*.38,Math.sin(a)*r*.38);
      ctx.lineTo(Math.cos(a)*r*.94,Math.sin(a)*r*.94);
    }
  }
  ctx.strokeStyle='#210f18';ctx.lineWidth=1.8/scale;ctx.globalAlpha=.51;ctx.stroke();
  ctx.strokeStyle='#fff1c9';ctx.lineWidth=.8/scale;ctx.globalAlpha=.78;ctx.stroke();
  ctx.restore();
}

function progressMarks(ctx,c,z,u,scale) {
  if(z.type==='disc') {
    const radius=z.radius;
    ctx.beginPath();
    ctx.arc(z.x,z.y,radius,-Math.PI*.75,-Math.PI*.75+TAU*u);
    ctx.lineWidth=2.6/scale;
    ctx.stroke();
    if(z.inner) {
      ctx.beginPath();
      ctx.arc(z.x,z.y,z.inner,0,TAU);
      ctx.fillStyle=ctx.strokeStyle=SAFE;
      ctx.globalAlpha=.11;
      ctx.fill();
      ctx.globalAlpha=.95;
      ctx.lineWidth=1.65/scale;
      ctx.stroke();
      ctx.strokeStyle=c.color;
      return;
    }
    // Inward-pointing barbs distinguish a marked impact from a safe eye.
    const inset=radius*(.34+.46*(1-u));
    ctx.beginPath();
    for(let i=0;i<4;i++) {
      const dx=i%2?0:i===0?1:-1;
      const dy=i%2?i===1?1:-1:0;
      const x=z.x+dx*inset,y=z.y+dy*inset;
      ctx.moveTo(x+dx*.16-dy*.12,y+dy*.16+dx*.12);
      ctx.lineTo(x,y);
      ctx.lineTo(x+dx*.16+dy*.12,y+dy*.16-dx*.12);
    }
    ctx.lineWidth=1.3/scale;ctx.stroke();
    return;
  }
  if(z.type==='sector') {
    ctx.beginPath();
    ctx.arc(z.x,z.y,z.radius*(.12+.88*u),z.angle-z.arc*.5,z.angle+z.arc*.5);
    ctx.lineWidth=1.45/scale;
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  for(let i=0;i<3;i++) {
    const d=z.length*(i+u)/3;
    const x=z.x+z.dx*d,y=z.y+z.dy*d;
    const half=z.width*.47;
    ctx.moveTo(x-z.dx*.2-z.dy*half,y-z.dy*.2+z.dx*half);
    ctx.lineTo(x,y);
    ctx.lineTo(x-z.dx*.2+z.dy*half,y-z.dy*.2-z.dx*half);
  }
  ctx.lineWidth=1.12/scale;
  ctx.stroke();
}

export function drawBossWarning(ctx,cam,e,u,scratch) {
  const c=e.cast;
  const p=cam.project(c.x,c.y,scratch);
  const scale=cam.zoom*Math.SQRT2*10;
  const steady=e.game.app.data.settings.reducedMotion;
  const impact=e.state==='attack';
  const moving=e.state==='charge';
  if(moving && c.hit)return;
  if(impact && (c.cancelled||c.shape==='fan'||c.shape==='rush'||e.animT>=12))return;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(scale,scale*.5);
  ctx.rotate(Math.PI/4);
  ctx.translate(-c.x,-c.y);
  ctx.beginPath();
  ctx.moveTo(c.clip[0].x,c.clip[0].y);
  for(let i=1;i<c.clip.length;i++)ctx.lineTo(c.clip[i].x,c.clip[i].y);
  ctx.closePath();
  ctx.clip();
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();
  for(const zone of c.zones)outline(ctx,zone);
  const lockIn=!impact && u>.82;
  const pulse=steady||impact?0:Math.sin(u*TAU*3)*.035;
  ctx.fillStyle='#430f1c';
  ctx.globalAlpha=impact?0:(.15+(c.finisher?.05:0));
  ctx.fill();
  ctx.fillStyle=c.color;
  const fade=impact?Math.max(0,1-e.animT/12):1;
  ctx.globalAlpha=impact?(steady ? .2 : .48)*fade:(.12+.115*u+pulse);
  ctx.fill();
  ctx.globalAlpha=fade*.94;
  ctx.lineWidth=(c.finisher?4.2:3.5)/scale;
  ctx.strokeStyle='#2a1118';
  ctx.stroke();
  ctx.lineWidth=(c.finisher?2.05:1.48)/scale;
  ctx.strokeStyle=lockIn?'#fff4cd':c.color;
  ctx.stroke();
  if(!impact) {
    ctx.strokeStyle=lockIn?'#fff4cd':c.color;
    for(const zone of c.zones) {
      if(!e.game.app.data.settings.lowQuality && c.shape!=='fan')
        engraving(ctx,c,zone,steady ? .5 : u,scale);
      progressMarks(ctx,c,zone,moving?1:u,scale);
    }
    // Countdown at the caster stays readable when the edges are offscreen.
    const cx=moving?e.x:c.x,cy=moving?e.y:c.y;
    ctx.beginPath();
    ctx.arc(cx,cy,.62,0,TAU);
    ctx.lineWidth=1.1/scale;
    ctx.strokeStyle='rgba(255,242,206,.28)';ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx,cy,.62,-Math.PI*.75,-Math.PI*.75+TAU*u);
    ctx.lineWidth=(c.finisher?2.4:1.9)/scale;
    ctx.strokeStyle=lockIn?'#ffffff':'#fff2ce';ctx.stroke();
  }
  ctx.restore();
}
