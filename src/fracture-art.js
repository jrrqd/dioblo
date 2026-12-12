// Fracture poses are evaluated from impact age. Late snapshots and slow frames
// land on the same pile as uninterrupted play. Nothing here consumes game RNG.
import { W,H } from './config.js';
import { mulberry32 } from './dungeon.js';

const tau=Math.PI*2,gravity=250;
const stone=['#241f1e','#524942','#918475','#d2b991'];
const slate=['#201d20','#474344','#7d7974','#b6aaa0'];
const clay=['#391b18','#9d4529','#eb8a41','#ffcd83'];
const glaze=['#142125','#21504b','#55978c','#f0bf61'];
const wood=['#32170d','#854023','#c18244','#ffd38b'];
const silk=['#290e13','#731921','#bc3630','#ffc465'];
const forms={
  wall:{height:12,size:1,count:13,palette:stone,accent:slate},
  pillar:{height:17,size:.91,count:11,palette:slate,accent:stone},
  rubble:{height:3,size:.7,count:8,palette:stone,accent:slate},
  urn:{height:7,size:.73,count:10,palette:clay,accent:glaze},
  banner:{height:13,size:.84,count:8,palette:wood,accent:silk},
};
const variants=new Map();
const point={};
let smoke,flare;

function softSpot(c,x,y,r,core,edge){
  const wash=c.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,core);wash.addColorStop(1,edge);
  c.fillStyle=wash;c.fillRect(x-r,y-r,r*2,r*2);
}

// Two shared brushes. Build the dust from overlapping translucent lobes to
// keep its silhouette soft without doing per-particle blurs on mobile.
function brush(dust){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const c=canvas.getContext('2d');
  if(!dust)softSpot(c,48,48,48,'#ffb051','#f5590000');
  else{
    const r=mulberry32(807);
    for(let i=0;i<26;i++){
      const a=r()*tau,d=r()*24;
      softSpot(c,48+Math.cos(a)*d,48+Math.sin(a)*d,11+r()*13,
        i<13?'#74584270':'#e0caa254','#90765f00');
    }
  }
  return canvas;
}

function shard(c,p,x,y,angle,lift){
  const [dark,side,top,rim]=p.palette;
  c.save();
  c.translate(x,y);c.rotate(angle);c.scale(p.w,p.h);
  c.beginPath();c.moveTo(-1,.03);c.lineTo(-.48,-.78);c.lineTo(1,-.3);
  c.lineTo(p.cut,.59);c.lineTo(-.56,.8);c.closePath();
  c.fillStyle=dark;c.fill();
  c.beginPath();c.moveTo(-1,.03);c.lineTo(-.48,-.78);c.lineTo(1,-.3);
  c.lineTo(.25,.19);c.closePath();c.fillStyle=top;c.fill();
  c.beginPath();c.moveTo(.25,.19);c.lineTo(1,-.3);c.lineTo(p.cut,.59);
  c.lineTo(-.56,.8);c.closePath();c.fillStyle=side;c.fill();
  c.beginPath();c.moveTo(-.48,-.78);c.lineTo(1,-.3);c.lineTo(-.41,-.5);
  c.fillStyle=lift>7?'#ffdf9b':rim;c.fill();
  c.restore();
}

function plan(kind,seed){
  const form=forms[kind] || forms.rubble;
  // Fixed set of templates per material. Cache the exact last frame so
  // old impacts cost one blit each, regardless of how many shards settled.
  const variant=(seed^(seed>>>8))&3,key=kind+variant;
  if(variants.has(key))return variants.get(key);
  const random=mulberry32(kind.charCodeAt(0)*71+variant*101);
  const pieces=[];
  for(let i=0;i<form.count;i++){
    const a=i*2.4+random(),d=(2+random()*10)*form.size;
    const height=form.height*(.35+random()*.9),speed=12+random()*40;
    const down=Math.sqrt(speed*speed+2*gravity*height);
    const flight=(speed+down)/gravity,bounce=2*down*.24/gravity;
    const size=(1.2+random()*1.8)*form.size;
    const splinter=kind==='banner' && i%3!==0;
    pieces.push({x:d*Math.cos(a),y:d*.5*Math.sin(a),height,speed,flight,bounce,
      w:size*(splinter?1.95:1),h:size*(splinter ? .31 : .57+random()*.4),
      angle:(random()-.5)*1.6,spin:(random()-.5)*15,cut:.15+random()*.72,
      palette:i%3===0?form.accent:form.palette});
  }
  pieces.sort((a,b)=>a.y-b.y);
  const pile=document.createElement('canvas');
  pile.width=128;pile.height=80;
  const c=pile.getContext('2d');
  c.translate(64,40);c.scale(4,4);
  c.save();c.scale(1,.5);
  softSpot(c,0,0,14*form.size,'#100c0bdf','#0e090600');
  c.restore();
  for(let i=0;i<38;i++){
    const a=random()*tau,d=random()*13*form.size;
    const x=d*Math.cos(a),y=d*Math.sin(a)*.5;
    c.fillStyle=form.palette[i%3];c.fillRect(x,y,.3+random()*.9,.24+random()*.46);
  }
  for(const p of pieces){
    c.fillStyle='#0b0506ad';c.beginPath();
    c.ellipse(p.x+.35,p.y+.65,p.w*1.24,p.h*.84,p.angle,0,tau);c.fill();
    shard(c,p,p.x,p.y,p.angle,0);
  }
  const result={form,pile,pieces};
  variants.set(key,result);
  return result;
}

function flying(c,p,t,alpha){
  const elapsed=t-p.flight;
  const left=Math.max(0,p.bounce-elapsed);
  const height=elapsed<0?p.height+p.speed*t-.5*gravity*t*t:
    .5*gravity*Math.max(0,elapsed)*left;
  // Pieces start spread across the width of the standing object.
  const u=elapsed<0 ? .32+.5*t/p.flight : 1-.18*(left/p.bounce)**2;
  const x=p.x*u,y=p.y*u;
  c.globalAlpha=alpha*.52/(1+height*.18);c.fillStyle='#120b09';
  c.beginPath();c.ellipse(x,y+.5,p.w,p.h*.68,0,0,tau);c.fill();
  c.globalAlpha=alpha;
  shard(c,p,x,y-height,p.angle+p.spin*(Math.max(0,-elapsed)+Math.min(left,p.bounce)*.42),height);
}

function impact(c,form,t,offset,low){
  const {height,size}=form;
  smoke ||= brush(true);
  flare ||= brush(false);
  c.save();
  // Short bloom and hot, tapering grit follow the impact, with no full-screen flash.
  c.globalCompositeOperation='lighter';
  if(t<.19){
    const r=size*(16+48*t);
    c.globalAlpha=.82*(1-t/.19);
    c.drawImage(flare,-r,-height-r,r*2,r*2);
  }
  if(t<.42){
    for(let i=0;i<(low?6:13);i++){
      const a=offset+i*2.4,life=.21+(i%5)*.05;
      if(t>=life)continue;
      const k=t/life,d=size*(3+(1-(1-k)**2)*(10+(i%4)*4));
      const dx=Math.cos(a),dy=Math.sin(a)*.7;
      const x=dx*d,y=dy*d-height-20*t+80*t*t;
      c.globalAlpha=1-k;c.strokeStyle=i%3?'#ffaf50':'#fff2ba';
      c.lineWidth=.5+(1-k)*.55;c.beginPath();c.moveTo(x,y);
      c.lineTo(x-dx*6*(1-k),y-dy*6*(1-k));c.stroke();
    }
  }
  c.restore();
  // Primary blast followed by shorter ground-level puffs as pieces land.
  for(let i=0;i<(low?4:9);i++){
    const late=i%2===1,age=t-(late ? .35 : 0);
    if(age<0 || age>.82)continue;
    const u=age/.82,a=offset+i*2.4,d=size*(late?7+6*u:(12+i)*(1-(1-u)**4));
    const radius=size*(late?6+9*u:9+13*u)*(1+.18*Math.cos(a*3));
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.47-(late?3*u:height*.5+6*u);
    c.globalAlpha=(late ? .59 : .84)*(1-u)**1.6;
    c.drawImage(smoke,x-radius,y-radius*.78,radius*2,radius*1.56);
  }
}

// Screen-space pass after the world transform and before the HUD.
export function drawFractures(ctx,scene){
  const list=scene.fractures;
  if(!list?.length)return;
  const {cam}=scene,s=cam.canvasScale||1,z=cam.zoom*s;
  const {lowQuality,reducedMotion}=scene.app.data.settings;
  const hero=scene.watching || scene.player;
  let budget=lowQuality?2:5;
  for(let i=list.length-1;i>=0;i--){
    const f=list[i];
    const t=reducedMotion || budget===0?Infinity:f.age;
    const p=cam.project(f.x,f.y,point);
    const x=W*.5+(p.x-W*.5)*s,y=H*.5+(p.y-H*.5)*s;
    const pad=(t<1.2?45:16)*z;
    if(x < -pad || x>W+pad || y < -pad || y>H+pad)continue;
    const {form,pile,pieces}=plan(f.kind,f.seed);
    const d2=(hero.x-f.x)**2+(hero.y-f.y)**2;
    const alpha=Math.min(.91,.19+d2*.54);
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);
    if(t<1.2){
      budget--;
      impact(ctx,form,t,((f.seed*137)&255)*tau/256,lowQuality);
    }
    const settled=Math.min(1,Math.max(0,(t-.79)/.21));
    if(settled>0){
      ctx.globalAlpha=alpha*settled;
      ctx.drawImage(pile,-16,-10,32,20);
    }
    if(settled<1){
      const opacity=(alpha+(1-alpha)*Math.max(0,1-t*1.75))*(1-settled);
      for(const piece of pieces)flying(ctx,piece,t,opacity);
    }
    ctx.restore();
  }
}
