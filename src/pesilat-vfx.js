// Pesilat's spell language: a four-petal seal, a jade sash and gold knots.
// Draw in camera-local pixels with the same 2:1 foreshortening as the floor.
// No canvas filters, particles or textures are allocated during playback.
import { TILE_W } from './config.js';

const JADE='#77e8ce', ICE='#a3e9ff', GOLD='#ffbd5c', IVORY='#fff2cf';
const PI=Math.PI, TAU=2*PI, UNIT=TILE_W/Math.SQRT2;
const {sin,cos}=Math;

const cues={
  gema_telapak:'silatWave', langkah_kabut:'silatStep',
  cermin_batin:'silatGuard', pusar_bayu:'silatVortex', gong_langit:'silatGong',
};

// Snapshot the facing at emission. Rendering and lighting can run at
// different rates, but neither pass changes gameplay or starts a sound.
export function prepareSilat(e,options,audio) {
  const {move,stage=1,dx=1,dy=0,hit=false,color}=options;
  e.move=move;
  e.stage=stage;
  e.hit=!!hit;
  if(move==='cermin_batin' && stage===1 && options.follow) e.follow=options.follow;
  e.angle=Math.atan2(dy,dx);
  const strike=move==='strike', step=move==='langkah_kabut', gong=move==='gong_langit';
  e.color=color || (gong || (strike && stage===4) ? GOLD : move==='cermin_batin' ? ICE : JADE);
  if (strike || step) {
    const reach=e.radius*(step?1:.78);
    e.to={x:e.x+cos(e.angle)*reach,y:e.y+sin(e.angle)*reach};
  }
  const sound=strike ? 'silat'+stage : gong && stage>0 ? 'silatPulse'
    : move==='cermin_batin' && stage===2 ? 'silatCounter' : cues[move];
  if (sound) audio?.play?.(sound,{stage,hit:e.hit,pan:(step?.41:strike?.23:.08)*cos(e.angle+PI/4)});
}

function line(ctx,width,color,alpha) {
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.globalAlpha=alpha;
  ctx.stroke();
}

function glow(ctx,color,width,alpha,simple) {
  if (!simple) {
    // Under torchlight an additive edge alone disappears into pale stone.
    // A translucent green contour separates the hot centre from the floor.
    const old=ctx.globalCompositeOperation;
    ctx.globalCompositeOperation='source-over';
    line(ctx,width*2.12,'#224641',alpha*.57);
    ctx.globalCompositeOperation=old;
    line(ctx,width*3.1,color,alpha*.22);
  }
  line(ctx,width,color,alpha);
  if (!simple) line(ctx,width*.37,IVORY,alpha*.9);
}

function oval(ctx,x,y,r,ratio=.5) {
  ctx.beginPath();
  ctx.ellipse(x,y,r,r*ratio,0,0,TAU);
}

// A closed leaf pinched at both ends. Draw paired loops in a single path.
function seal(ctx,x,y,r,angle,color,alpha,count=4,squash=.5) {
  ctx.beginPath();
  for (let i=0;i<count;i++) {
    const a=angle+i*TAU/count;
    const dx=cos(a)*r,dy=sin(a)*r;
    const width=count===4?.285:.158;
    const ax=x+dx*.48,ay=y+dy*.48*squash;
    ctx.moveTo(x+dx*.13,y+dy*.13*squash);
    ctx.quadraticCurveTo(ax-dy*width,ay+dx*width*squash,x+dx,y+dy*squash);
    ctx.quadraticCurveTo(ax+dy*width,ay-dx*width*squash,x+dx*.13,y+dy*.13*squash);
  }
  ctx.fillStyle=color;
  ctx.globalAlpha=alpha*.13;
  ctx.fill();
  line(ctx,.72,color,alpha);
}

// Open ornaments leave gaps through which enemy warning geometry is visible.
function crown(ctx,r,a,n,color,alpha,simple) {
  ctx.beginPath();
  for(let i=0;i<n;i++) {
    const t=a+i*TAU/n, span=PI*.68/n;
    ctx.moveTo(cos(t-span)*r,sin(t-span)*r*.5);
    ctx.ellipse(0,0,r,.5*r,0,t-span,t+span);
    const x=cos(t)*r,y=sin(t)*r*.5;
    ctx.moveTo(x-1.28,y);
    ctx.lineTo(x,y-1.9);
    ctx.lineTo(x+1.28,y);
    ctx.lineTo(x,y+1.9);
    ctx.closePath();
  }
  glow(ctx,color,.7,alpha,simple);
}

function rays(ctx,x,y,r,u,n,angle,color,alpha,flat) {
  const squash=flat?.5:.92;
  ctx.beginPath();
  for(let i=0;i<n;i++) {
    const a=angle+i*TAU/n, dx=cos(a),dy=sin(a);
    const tail=r*(.14+u*.57), tip=tail+r*(i%2?.21:.41)*(1-u*.54);
    const w=i%2?.55:1.07;
    ctx.moveTo(x+dx*tail-dy*w,y+(dy*tail+dx*w)*squash);
    ctx.lineTo(x+dx*tip,y+dy*tip*squash);
    ctx.lineTo(x+dx*tail+dy*w,y+(dy*tail-dx*w)*squash);
    ctx.closePath();
  }
  ctx.fillStyle=color;
  ctx.globalAlpha=alpha;
  ctx.fill();
}

function combo(ctx,e,r,a,u,f,simple) {
  const stage=e.stage, heavy=stage>=3, end=stage===4;
  const reach=r*(.54+.36*(1-(1-u)**3));
  const x=cos(a)*reach,y=sin(a)*reach*.5-8.8;
  const side=stage%2 ? -1 : 1;
  const width=heavy?6.1:3.85;
  // Bent strands trail the contact point, alternating sides on each beat.
  ctx.beginPath();
  for(let i=0;i<(simple?1:3);i++) {
    const h=side*(i-1.4)*width;
    const sx=x*.19+sin(a)*h,sy=(y+8.8)*.19-8.8-cos(a)*h*.65;
    ctx.moveTo(sx,sy);
    ctx.bezierCurveTo(sx+cos(a)*3.4,sy-side*width,x*.81+sin(a)*h,y-h*.53,x,y);
  }
  glow(ctx,e.color,heavy?1.15:.82,f*(e.hit?.86:.6),simple);
  if (end) {
    oval(ctx,0,0,r*(.51+.49*u));
    glow(ctx,GOLD,1.6,f,simple);
    if (!simple) {
      crown(ctx,r*(.55+.48*u),a,8,JADE,.91*f,true);
      seal(ctx,0,0,r*(.34+.34*u),a+PI/8,GOLD,.75*f,4,.5);
    }
  }
  if (!e.hit) return;
  const size=(heavy?11.5:7.6)*(.56+u*.75);
  oval(ctx,x,y,size,.81);
  glow(ctx,e.color,heavy?1.5:1.08,.96*f,simple);
  if (stage===2) {
    ctx.beginPath();
    ctx.ellipse(x-cos(a)*4.7,y-sin(a)*2.35,size*.77,size*.53,0,a+1,a+5.2);
    line(ctx,1.02,JADE,.82*f);
  }
  if (!simple && heavy) {
    seal(ctx,x,y,size*1.18,a+PI/4,IVORY,.9*f,4,.9);
    // Expanding inner impact shock ring on beats 3 and 4
    oval(ctx,x,y,size*(.45+.7*u),.81);
    line(ctx,.7,end?GOLD:JADE,.72*f*(1-u*.5));
  }
  rays(ctx,x,y,heavy?21:13,u,simple?4:heavy?12:8,a+side*.27,IVORY,f,false);
  // Crisp diamond flash knot at impact centre
  const k=heavy?2.4:1.6;
  ctx.beginPath();
  ctx.moveTo(x,y-k);ctx.lineTo(x+k,y);ctx.lineTo(x,y+k);ctx.lineTo(x-k,y);
  ctx.closePath();
  ctx.fillStyle=IVORY;
  ctx.globalAlpha=f;
  ctx.fill();
}

function mist(ctx,r,a,u,f,simple) {
  const dx=cos(a),dy=sin(a);
  const n=simple?2:4;
  for(let i=0;i<n;i++) {
    const side=i%2?-1:1, d=(i<2?3.5:6.6)*side;
    const tail=u*u, head=Math.min(1,.22+u*3.5);
    const sx=r*tail*dx-dy*d, sy=(r*tail*dy+dx*d)*.5-6;
    const ex=r*head*dx, ey=r*head*dy*.5-6;
    ctx.beginPath();
    ctx.moveTo(sx,sy);
    ctx.bezierCurveTo(sx+dx*r*.33,sy+dy*r*.15-d,ex-dx*r*.36-dy*d,ey-dy*r*.17+d,ex,ey);
    glow(ctx,i===0?IVORY:JADE,i<2?1.42:.72,f*(i<2?.94:.62),simple);
  }
  if(!simple) {
    for(let i=0;i<3;i++) {
      const k=Math.min(1,u*.64+i*.17);
      const x=r*k*dx,y=r*k*dy*.5-6;
      oval(ctx,x,y,3.4+3.1*u,1.5);
      line(ctx,.58,JADE,f*(.42+i*.15));
    }
    // Leading kinetic wind-cut chevron
    const lead=Math.min(1,.25+u*3.2);
    const lx=r*lead*dx, ly=r*lead*dy*.5-6;
    ctx.beginPath();
    ctx.moveTo(lx-dx*4.5-dy*4,ly-dy*2.25+dx*2);
    ctx.lineTo(lx,ly);
    ctx.lineTo(lx-dx*4.5+dy*4,ly-dy*2.25-dx*2);
    line(ctx,.95,IVORY,f*.85);
  }
}

function mirror(ctx,r,u,f,simple,counter) {
  const radius=counter ? r*(.34+.66*u) : r*(.57+.09*Math.sin(u*PI));
  const lift=counter ? 8 : 10;
  if(counter) {
    // Parry detonation: shattering mirror shards + radiant ice-ivory shockwave
    rays(ctx,0,-lift,r*1.32,u,simple?6:14,.12,ICE,f,false);
    seal(ctx,0,-lift,radius,.4,IVORY,f,4,.8);
    if(!simple) {
      // Batched crystalline parry shards bursting outward
      ctx.beginPath();
      for(let i=0;i<8;i++) {
        const a=i*TAU/8+.25;
        const dist=radius*(.55+.52*u);
        const sx=cos(a)*dist, sy=-lift+sin(a)*dist*.82;
        const sz=2.6*(1-u*.45);
        ctx.moveTo(sx+cos(a)*sz,sy+sin(a)*sz*.82);
        ctx.lineTo(sx-sin(a)*sz*.5,sy+cos(a)*sz*.4);
        ctx.lineTo(sx-cos(a)*sz*.6,sy-sin(a)*sz*.5);
        ctx.lineTo(sx+sin(a)*sz*.5,sy-cos(a)*sz*.4);
        ctx.closePath();
      }
      ctx.fillStyle=IVORY;
      ctx.globalAlpha=f*.82;
      ctx.fill();
      oval(ctx,0,-lift,radius*1.12,.91);
      line(ctx,1.15,ICE,f*.88);
    }
  } else {
    // Four framed panes model a clear shell around the character silhouette.
    for(let i=0;i<4;i++) {
      const t=PI/4+i*PI/2, end=t+PI*.39;
      ctx.beginPath();
      ctx.ellipse(0,-lift,radius,radius*.91,0,t,end);
      ctx.lineTo(cos(end)*radius*.87,-lift+sin(end)*radius*.79);
      ctx.ellipse(0,-lift,radius*.87,radius*.79,0,end,t,true);
      ctx.closePath();
      ctx.fillStyle=ICE;
      ctx.globalAlpha=f*.26;
      ctx.fill();
      glow(ctx,ICE,.82,f,simple);
    }
    if (!simple) {
      // Travelling specular crystal shimmer glints along the four panes
      ctx.beginPath();
      for(let i=0;i<4;i++) {
        const gA=PI/4+i*PI/2+PI*(.08+.24*((u*1.6+i*.25)%1));
        ctx.moveTo(cos(gA)*radius*.98,-lift+sin(gA)*radius*.89);
        ctx.lineTo(cos(gA+.1)*radius*.88,-lift+sin(gA+.1)*radius*.80);
      }
      line(ctx,.95,IVORY,f*.9);
      crown(ctx,radius*1.1,u*.53,4,GOLD,f,true);
    }
  }
  oval(ctx,0,-lift,radius,.91);
  line(ctx,.7,IVORY,f*.88);
}

function spiral(ctx,r,u,f,simple) {
  const count=simple?2:3,segments=simple?8:17;
  for(let i=0;i<count;i++) {
    const a=TAU*i/count+u*2.65;
    ctx.beginPath();
    for(let j=0;j<=segments;j++) {
      const k=j/segments, t=a+k*3.75;
      const end=r*(1-.88*k)*(.98-.37*u);
      const x=end*cos(t),y=end*sin(t)*.5-8*k;
      if(!j)ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    glow(ctx,i===1?GOLD:JADE,1.26,f,simple);
  }
}

function gong(ctx,e,r,u,f,simple) {
  const cast=e.stage===0, final=e.stage===3;
  const reach=cast ? (.78-.48*u) : (1-.66*(1-u)**3);
  const d=r*reach,angle=e.stage*PI/8+u*.28;
  oval(ctx,0,0,d);
  glow(ctx,cast?JADE:GOLD,final?1.85:1.24,f,simple);
  crown(ctx,d*.93,angle,final?12:8,cast?GOLD:JADE,f,simple);
  if(!simple && !cast) {
    // Broad, translucent bronze wavefront with a clear centre. The previous
    // ring lingers under the new pulse instead of flashing across the screen.
    ctx.beginPath();
    ctx.ellipse(0,0,d*.985,d*.4925,0,0,TAU);
    ctx.ellipse(0,0,d*.89,d*.445,0,0,TAU,true);
    ctx.fillStyle=GOLD;
    ctx.globalAlpha=f*.16;
    ctx.fill();
  }
  if(!simple || final) {
    seal(ctx,0,0,d*.86,angle+PI/4,IVORY,f*.82,final?8:4);
    oval(ctx,0,0,d*.67);
    line(ctx,.68,GOLD,f*.84);
    if(final && !simple) {
      oval(ctx,0,0,d*.44);
      line(ctx,.58,JADE,f*.72);
    }
  }
  if (simple) return;
  // Light columns grow only at the perimeter, leaving the hero legible.
  const n=final?12:8;
  ctx.beginPath();
  for(let i=0;i<n;i++) {
    const a=i*TAU/n+angle;
    const x=d*cos(a),y=d*sin(a)*.5;
    const h=(final?23:15)*(i%2?.45:1)*(.27+.73*sin(PI*u));
    ctx.moveTo(x-1.45,y);
    ctx.lineTo(x,y-h);
    ctx.lineTo(x+1.45,y);
    ctx.closePath();
  }
  ctx.fillStyle=cast?JADE:GOLD;
  ctx.globalAlpha=f*.55;
  ctx.fill();
  if(final) rays(ctx,0,0,r*1.13,u,16,angle,IVORY,f*.86,true);
}

export function drawSilat(ctx,cam,e,p,age,simple,steady) {
  // In reduced motion the geometry is held at a single readable key pose.
  // No spin, outward motion, secondary flares or rapidly flashing accents.
  const u=steady?.55:age;
  const hold=e.move==='cermin_batin' && e.stage===1;
  const f=(steady?.43:.93)*(1-age**(hold?4:1.53));
  const r=Math.max(1,e.radius*UNIT),a=e.angle+PI/4;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(cam.zoom,cam.zoom);
  switch(e.move) {
    case 'strike': combo(ctx,e,r,a,u,f,simple); break;
    case 'langkah_kabut': mist(ctx,r,a,u,f,simple); break;
    case 'cermin_batin': mirror(ctx,r,u,f,simple,e.stage===2); break;
    case 'gong_langit': gong(ctx,e,r,u,f,simple); break;
    case 'pusar_bayu':
      if(e.stage===1) {
        spiral(ctx,r,u,f,simple);
        break;
      }
      // The condensed centre detonates with the same four-leaf imprint.
    case 'gema_telapak': {
      const release=e.stage===2;
      const d=r*(release?1-.65*(1-u)**3:1-.64*u);
      oval(ctx,0,0,d);
      glow(ctx,release?GOLD:JADE,1.54,f,simple);
      seal(ctx,0,0,d*.91,PI/4,release?JADE:IVORY,f);
      if(release) rays(ctx,0,-3,r*1.24,u,simple?6:12,PI/8,IVORY,f,true);
      else if(!simple) crown(ctx,r,.65*u,4,GOLD,f,true);
      break;
    }
  }
  ctx.restore();
}
