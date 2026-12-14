// A whole spell echo, even a four-link chain, occupies one bounded VFX slot.
// The server sends the hit coordinates. Nothing drawn here can select a foe.
import {TREE} from './skill-tree.js';

const TAU=Math.PI*2;
const end={};
let crest;
function prepareCrest(){
  if(crest || typeof Image==='undefined')return;
  crest=new Image();
  crest.src=new URL('../assets/painted/mastery-spirits.webp',import.meta.url).href;
}
function bloom(game,at,cls,path,rank,targets,spirit=true){
  if(!rank || !game.combatVfx)return;
  if(rank===3)prepareCrest();
  game.combatVfx.emit('mastery',at.x,at.y,{
    color:TREE[cls].colors[path],radius:.65+rank*.49,life:.32+.135*rank,
    mastery:{cls,path,rank,targets,spirit},
  });
}

export function showStep(game,at,cls,rank){
  bloom(game,at,cls,2,rank);
}
export function showMastery(game,e,local){
  bloom(game,e,e.cls,0,e.strike,e.targets);
  bloom(game,e,e.cls,1,e.vow,undefined,e.strike!==3);
  if(!local)return;
  if(e.healed){
    const p=game.cam.project(e.x,e.y);
    game.fx.number(p.x,p.y-37,'+'+e.healed,'#acf7bb');
  }
  if(e.strike===3 && e.targets.length){
    game.audio.play(({satria:'fire',pemburu:'bow',dukun:'magic',pesilat:'shock'})[e.cls]);
  }else if(e.vow===3 && e.healed)game.audio.play('ice');
}

function trace(c,color,width,alpha,simple){
  if(!simple){
    c.globalAlpha=alpha*.23;c.lineWidth=width*3.4;c.strokeStyle=color;c.stroke();
  }
  c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=color;c.stroke();
  if(!simple){
    c.globalAlpha=alpha*.82;c.lineWidth=width*.38;c.strokeStyle='#ffffed';c.stroke();
  }
}
function star(c,x,y,r,color,opacity){
  c.fillStyle=color;c.globalAlpha=opacity;
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.24,y-r*.2);
  c.lineTo(x+r*.8,y);c.lineTo(x+r*.21,y+r*.22);
  c.lineTo(x,y+r);c.lineTo(x-r*.23,y+r*.21);
  c.lineTo(x-r*.87,y);c.lineTo(x-r*.2,y-r*.22);c.closePath();c.fill();
}

// Tapered keris crescents, converging arrow trails, spirit arcs, palm lightning.
function contacts(c,cam,e,p,t,alpha,simple){
  const {cls,targets,rank}=e.mastery;
  let x=p.x,y=p.y-9*cam.zoom;
  for(let i=0;i<targets.length;i++){
    const to=targets[i];
    cam.project(to.x,to.y,end);
    const tx=end.x,ty=end.y-7*cam.zoom;
    const dx=tx-x,dy=ty-y;
    const chain=cls==='dukun';
    const phase=Math.max(0,Math.min(1,(t-(chain?i*.052:0))*3.8));
    const arc=chain?-17:cls==='satria'?-10:cls==='pemburu'?-2:0;
    const bend=cls==='satria'?(i%2?-11:11):0;
    c.beginPath();c.moveTo(x,y);
    const segments=simple?4:10;
    let sx=x,sy=y;
    for(let j=1;j<=segments;j++){
      const u=j/segments*phase,curve=4*u*(1-u);
      const bolt=cls==='pesilat'?Math.sin(j*8.4+i*1.4)*curve*4:0;
      sx=x+dx*u+bend*curve+bolt;
      sy=y+dy*u+arc*curve+bolt*.46;
      c.lineTo(sx,sy);
    }
    trace(c,e.color,.8+rank*.35,alpha*.9,simple);
    star(c,sx,sy,(2+rank)*cam.zoom,'#fff6d2',alpha);
    if(chain){x=tx;y=ty;}
  }
}

export function drawMastery(c,cam,e,p,u,alpha,simple,steady){
  const {rank,path}=e.mastery;
  const t=steady?.47:u;
  if(path===0)contacts(c,cam,e,p,t,alpha,simple);
  const rise=path===1?19*t:path===2?9*t:0;
  const rotation=steady?0:t*(path===2?2.7:.88);
  const radius=(9+rank*4)*(path===1?1-t*.2:.62+.56*Math.sin(t*Math.PI*.72));
  const count=simple?4:4+rank*2;
  c.save();c.translate(p.x,p.y);c.scale(cam.zoom,cam.zoom);
  // A single guardian answers the highest tier, including a joint strike
  // and healing cast. Keep the floor and hostile telegraphs unobstructed.
  if(rank===3 && e.mastery.spirit && crest?.naturalWidth){
    const cell=crest.naturalWidth/2,i=TREE[e.mastery.cls].spirit;
    const glow=Math.sin(Math.PI*t),w=(simple?39:53)+glow*11;
    c.globalAlpha=alpha*glow*(steady?.52:.9);
    c.drawImage(crest,(i%2)*cell+2,Math.floor(i/2)*cell+2,cell-4,cell-4,
      -w*.5,-w*.79-15-t*8,w,w*.9);
  }
  c.beginPath();
  for(let j=0;j<count;j++){
    const a=TAU*j/count+rotation,b=a+TAU*.76/count;
    const ax=Math.cos(a),ay=Math.sin(a),bx=Math.cos(b),by=Math.sin(b);
    const x=radius*ax,y=radius*.48*ay-rise;
    c.moveTo(x,y);
    if(path===2){
      c.quadraticCurveTo(x*.55,y*.5-rise,ax*(radius+6),y-9);
    }else{
      const l=path===1?1.42:1.23;
      c.quadraticCurveTo(ax*radius*l,ay*radius*.48*l-rise,bx*radius,by*radius*.48-rise);
    }
  }
  trace(c,e.color,.8+rank*.24,alpha,simple);
  if(rank>=2 && !simple){
    c.beginPath();
    for(let j=0;j<3;j++){
      const a=TAU*j/3-rotation;
      c.moveTo(Math.cos(a)*radius*.82,Math.sin(a)*radius*.39-rise*.68);
      c.ellipse(0,-rise*.68,radius*.82,radius*.39,0,a,a+1.57);
    }
    trace(c,e.color,.7,alpha*.85,false);
  }
  for(let i=0;i<count;i++){
    const angle=i*TAU/count+rotation;
    const lift=rank===3 && !simple?Math.sin(t*Math.PI)*((i%4)*4+4):0;
    star(c,Math.cos(angle)*radius,Math.sin(angle)*radius*.48-rise-lift,1+rank*.58,
      i%2?e.color:'#ffefbe',alpha);
  }
  c.restore();
}
