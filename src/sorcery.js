// One four-frame sequence per move. Everything below is visual and uses
// the existing cast clock, so hit-stop, pause and slow motion stay in sync.
import { BOSS_MOVES } from './boss-moves.js';
import { visibleAt } from './boss-patterns.js';

const rows=Object.fromEntries(Object.values(BOSS_MOVES).flatMap(moves=>
  moves.map(({kind},row)=>[kind,row])));
const sheets=new Map();
const TAU=Math.PI*2;
const clamp=u=>Math.max(0,Math.min(1,u));
export function loadSorcery(id) {
  if(typeof Image==='undefined'||!Object.hasOwn(BOSS_MOVES,id))return null;
  if(sheets.has(id))return sheets.get(id);
  const image=new Image();
  if(sheets.size>=2)sheets.delete(sheets.keys().next().value);
  image.src=new URL('../assets/painted/sorcery/'+id+'.webp',import.meta.url).href;
  const sheet={image,ready:image.decode().then(()=>true,()=>false)};
  sheets.set(id,sheet);
  return sheet;
}

// Emitted quads carry their grounding point, size, elevation and opacity.
// Ground and airborne effects share one time line on both rendering paths.
export function visitSorcery(scene,emit) {
  const settings=scene.app?.data?.settings||{};
  if(settings.reducedMotion)return;
  const simple=settings.lowQuality;
  for(const e of scene.enemies||[]){
    const c=e.cast;
    if(!c?.boss||c.cancelled||e.dead)continue;
    const row=rows[c.kind],id=e.type;
    const flip=c.dx<c.dy;
    const sprite=(x,y,age,size,alpha=1,height=0,flat=false,reverse=flip)=>{
      if(age<0||age>=1||alpha<=0)return;
      if(!visibleAt(c,x,y))return;
      const col=Math.min(3,Math.floor(age*4));
      emit(id,row*4+col,x,y,size,alpha*clamp((1-age)*5),height,flat,reverse);
    };
    if(e.state==='wind'){
      const t=clamp(1-e.wind/c.windup);
      if(c.kind==='eclipse'||c.kind==='wrath'){
        // The central eye opens behind the guardian. Keep the safe floor clear.
        const lift=c.kind==='eclipse'?8:6;
        sprite(c.x-.36,c.y-.36,.03+t*.46,34+35*t,t*.97,lift);
        if(!simple && t>.35){
          const pulse=.5+.5*Math.sin(t*14);
          sprite(c.x-.36,c.y-.36,.08+t*.42,42+40*t,(t-.35)*.45*(.7+.3*pulse),lift+1.2,false,!flip);
        }
      }else if(c.kind==='landslide' && e.wind<.32){
        for(const z of c.marks)sprite(z.x,z.y,.07,23,clamp((.32-e.wind)*10),e.wind*e.wind*495);
      }else if(c.kind==='seals'||c.kind==='blossom'||c.kind==='whirlpool'){
        for(const z of c.marks)sprite(z.x,z.y,t*.4,18+t*11,t*.69,.1,true);
      }
      continue;
    }
    if(e.state==='charge'){
      for(let j=1;j<=(simple?1:4);j++){
        const d=c.at-j*.36;
        if(d>=0)sprite(c.x+c.dx*d,c.y+c.dy*d,.12+j*.16,18+j*1.6,.76-j*.11,j*.6);
      }
      continue;
    }
    if(e.state!=='attack')continue;
    const u=e.animT/(c.finisher?42:31);
    if(u>=1)continue;
    if(c.kind==='eclipse'||c.kind==='wrath'){
      sprite(c.x-.36,c.y-.36,.5+.5*u,69+u*15,.96,8-u*6);
      if(!simple && u<.72){
        const r=1.1+u*2.4;
        for(let j=0;j<4;j++){
          const a=j*TAU/4+u*.8;
          sprite(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,.45+u*.5,28+u*10,.46*(1-u/.72),2,false,j%2===0);
        }
      }
      continue;
    }
    if(c.shape==='rush'){
      sprite(e.x,e.y,u,29,.78);
      continue;
    }
    if(c.shape==='fan')continue;
    for(const z of c.zones){
      if(z.type==='lane') {
        const sea=c.shape==='wave'||c.shape==='tide';
        if(sea){
          // A single advancing crest, with small spray trailing behind it.
          const run=1-(1-u)**2;
          const d=z.length*run;
          sprite(z.x+z.dx*d,z.y+z.dy*d,u,45,.96,0,false,z.dx<z.dy);
          if(!simple)for(let j=1;j<=3;j++){
            const tail=d-j*.88;
            if(tail<0)continue;
            const side=.34*Math.sin(j*2.1+z.x);
            const x=z.x+z.dx*tail-z.dy*side,y=z.y+z.dy*tail+z.dx*side;
            if(visibleAt(c,x,y))emit(id,4+Math.min(3,Math.floor(u*4)),x,y,23-j*2,.54*(1-u),0,false,j%2===0);
          }
          continue;
        }
        const count=simple?3:6;
        for(let j=0;j<count;j++){
          const f=(j+.45)/count;
          const t=(u-f*.27)/.73;
          const d=z.length*f;
          sprite(z.x+z.dx*d,z.y+z.dy*d,t,19+4*Math.sin(j*1.7),.87,0,false,z.dx<z.dy);
        }
      }else if(z.type==='sector'){
        if(c.shape==='wheel'||c.shape==='wings') {
          const d=z.radius*(.22+.74*(1-(1-u)**2));
          const a=z.angle;
          const rev=Math.cos(a)<Math.sin(a);
          sprite(z.x+d*z.dx,z.y+d*z.dy,u,c.shape==='wheel'?31:43,.95,3,false,rev);
          if(!simple && u>.12){
            const dTrail=z.radius*(.22+.74*(1-(1-(u-.12))**2));
            sprite(z.x+dTrail*z.dx,z.y+dTrail*z.dy,u-.12,c.shape==='wheel'?25:34,.44*(1-u),2.2,false,rev);
          }
          continue;
        }
        const count=simple?2:5;
        for(let j=0;j<count;j++){
          const f=(j+.5)/count;
          const a=z.angle+(f-.5)*z.arc;
          const d=z.radius*(.53+.38*Math.sin(f*Math.PI));
          const t=(u-f*.22)/.78;
          sprite(z.x+d*Math.cos(a),z.y+d*Math.sin(a),t,c.shape==='wheel'?26:29,.87,0,false,Math.cos(a)<Math.sin(a));
        }
      }else if(z.inner || c.kind==='stomp' || c.kind==='sundown'){
        const count=simple?6:12;
        for(let j=0;j<count;j++){
          const a=j*TAU/count;
          const d=z.inner?z.inner+.6+(z.radius-z.inner-.9)*u:z.radius*(.51+.45*u);
          const age=(u-.03*(j%3))/.94;
          sprite(z.x+Math.cos(a)*d,z.y+Math.sin(a)*d,age,z.inner?25:20,.76,0,false,j%2===0);
        }
      }else{
        if(c.kind==='whirlpool')sprite(z.x,z.y,u,40,.98,.08,true);
        else {
          const blossom=c.kind==='blossom'||c.kind==='veilstep';
          sprite(z.x,z.y,u,blossom?36:32,.92,blossom?u*11:0);
        }
      }
    }
  }
  for(const p of scene.projectiles||[]){
    if(!p.bossSource||p.dead)continue;
    const id=p.bossSource.type;
    const index=(id==='bujang_ganong'?0:4)+Math.floor(p.t*12)%4;
    const rev=p.dx<p.dy;
    emit(id,index,p.x,p.y,17.5,.96,3,false,rev);
    if(!simple && Number.isFinite(p.dx+p.dy)){
      emit(id,index,p.x-p.dx*.28,p.y-p.dy*.28,12.5,.42,2.6,false,rev);
    }
  }
}

export function drawSorcery(ctx,cam,scene) {
  ctx.save();
  const point={};
  visitSorcery(scene,(id,index,x,y,size,alpha,height,flat,flip)=>{
    const sheet=loadSorcery(id)?.image;
    if(!sheet?.naturalWidth)return;
    const w=sheet.width/4,h=sheet.height/4;
    const p=cam.project(x,y,point);
    ctx.save();ctx.translate(p.x,p.y-height*cam.zoom);
    ctx.scale(cam.zoom*(flip?-1:1),cam.zoom*(flat?.5:1));
    ctx.globalAlpha=alpha;
    ctx.drawImage(sheet,index%4*w,(index>>2)*h,w,h,-size*.5,-size*(flat?.5:.88),size,size);
    ctx.restore();
  });
  ctx.restore();
}

const quad=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
export function batchSorcery(groups,scene) {
  visitSorcery(scene,(id,index,x,y,size,alpha,height,flat,flip)=>{
    const sheet=loadSorcery(id)?.image;
    if(!sheet?.naturalWidth)return;
    let batch=groups.get(sheet);
    if(!batch){batch=[];groups.set(sheet,batch);}
    for(const [u,v] of quad){
      const side=(u-.5)*size/20*(flip?-1:1);
      const fore=flat?(v-.5)*size/20:0;
      const elevation=(height+(flat?0:(.88-v)*size))/13+.056;
      const s=(index%4+.005+u*.99)/4;
      const t=((index>>2)+.005+v*.99)/4;
      batch.push(x+side+fore,elevation,y-side+fore,s,t,alpha,1.09,1.065,1.025,-6);
    }
  });
}
