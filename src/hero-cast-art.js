// Painted fragments live in world space. Both renderers composite them through
// the active camera after actors, using the same gameplay positions and clock.
import { W, H } from './config.js';
import { CLASSES } from './classes.js';

const classes = ['satria', 'dukun'];
const moves = new Map();
for (const cls of classes) {
  [CLASSES[cls].startSkills[0], ...CLASSES[cls].skills].forEach((id,row) => moves.set(id,{cls,row}));
}
const sheets = new Map();
const tau = Math.PI * 2;

export function warmHeroCastArt(cls) {
  if (!classes.includes(cls) || typeof Image === 'undefined') return null;
  if (!sheets.has(cls)) {
    const image = new Image();
    image.src = new URL('../assets/painted/hero-casts/'+cls+'.webp',import.meta.url).href;
    sheets.set(cls,image);
  }
  return sheets.get(cls);
}

// emit(move, frame, worldX, worldY, height, width, aspect, angle, opacity).
// Only real hits and live zones create target marks. Steady mode preserves
// feedback with single fixed poses and no orbit, spin, or traveling echoes.
export function visitHeroCastArt(scene,emit) {
  const cls=scene.char?.cls;
  if(!classes.includes(cls))return;
  const settings=scene.app?.data?.settings||{};
  const still=!!settings.reducedMotion, lean=still||settings.lowQuality;
  const clock=still?0:scene.floorT||0;
  const pose=t=>still?1:Math.min(3,Math.max(0,Math.floor(t*4)));
  for(const e of scene.combatVfx?.events||[]) {
    if(!moves.has(e.skill))continue;
    const age=e.t/e.life;
    if(age>=1)continue;
    const t=still?.42:age;
    const alpha=Math.min(1,(1-age)*4)*(still?.55:.92);
    const a=e.angle, r=e.radius;
    const mark=(x,y,z,w,h=1,rot=0,opacity=1)=>
      emit(e.skill,pose(t),x,y,z,w,h,rot,alpha*opacity);
    const offset=(angle,rad,z,w,h=1,rot=0,opacity=1)=>
      mark(e.x+Math.cos(angle)*rad,e.y+Math.sin(angle)*rad,z,w,h,rot,opacity);
    switch(e.skill) {
      case 'sabet':
      case 'sabet_ganda': {
        const twin=e.skill==='sabet_ganda';
        for(let j=0;j<(twin?2:1);j++) {
          const angle=a+(twin?j*Math.PI:0)+(t-.5)*(twin?3.9:2.2);
          offset(angle,r*.79,8,twin?23:18,.64,Math.atan2((Math.cos(angle)-Math.sin(angle))*.5,-Math.sin(angle)-Math.cos(angle)));
        }
        break;
      }
      case 'lunging_kaki': {
        const count=lean?1:4;
        for(let j=0;j<count;j++)offset(a,r*Math.max(0,t-j*.13),1,19-j*1.7,.65,0,1-j*.14);
        break;
      }
      case 'sabuk_angin':
        mark(e.x,e.y,1,Math.max(18,r*23*(1-t*.64)),.5,t*.16);
        break;
      case 'tahan_diri':
        offset(a,.6,12,22+t*7,1,0);
        break;
      case 'kris_sembah':
        mark(e.x,e.y,12+t*8,24,.95);
        break;
      case 'kembang_api': {
        const count=lean?1:3;
        for(let j=0;j<count;j++) {
          const angle=a+(count===1?0:j-1)*e.arc*.66;
          offset(angle,r*(.3+t*.66),5,22+t*9,.93,0);
        }
        break;
      }
      case 'rantai_roh':
      case 'jangkar':
        if(e.to) {
          const chain=e.skill==='rantai_roh';
          const u=chain?t:1-t;
          if(!lean)mark(e.x+(e.to.x-e.x)*u,e.y+(e.to.y-e.y)*u,8,13);
          mark(e.to.x,e.to.y,chain?8:1,chain?17:24,chain?1:.78);
        }
        break;
      case 'teluk':
        mark(e.x,e.y,1,r*(14+8*t),.5);
        break;
      case 'panggil_penanggalan':
        mark(e.x,e.y,8+10*t,30);
        break;
    }
  }

  if(cls==='dukun') {
    for(const p of scene.projectiles||[])if(!p.dead&&p.castArt==='panggil') {
      emit('panggil',pose((p.t*3)%1),p.x,p.y,10,16,1,0,still?.65:.95);
    }
    for(const z of scene.zones||[])if(z.kind==='mud'&&z.t>0) {
      emit('teluk',pose((clock*.8)%1),z.x,z.y,0,z.r*21,.5,0,Math.min(.64,z.t));
    }
    for(const a of scene.allies||[])if(a.kind==='penanggalan'&&a.t>0) {
      emit('panggil_penanggalan',pose((clock*1.7)%1),a.x,a.y,8,17,1,0,Math.min(.66,a.t));
    }
  } else {
    const p=scene.player;
    for(const buff of p?.effects||[])if(buff.t>0&&(buff.id==='tahan_diri'||buff.id==='kris_sembah')) {
      const guard=buff.id==='tahan_diri';
      const orbit=guard?clock*1.65:0;
      emit(buff.id,guard?1:pose((clock*.8)%1),p.x+.63*Math.cos(orbit),p.y+.63*Math.sin(orbit),guard?8:13,
        guard?13:12,1,0,Math.min(.72,buff.t));
    }
  }
}

export function drawHeroCastArt(ctx,scene) {
  const image=sheets.get(scene.char?.cls);
  if(!image?.complete||!image.naturalWidth)return;
  const cam=scene.cam, point={}, cell=image.naturalWidth/4;
  visitHeroCastArt(scene,(id,frame,x,y,z,width,aspect,angle,alpha)=>{
    cam.project(x,y,point);
    const size=width*cam.zoom;
    if(point.x< -size||point.x>W+size||point.y< -size||point.y>H+size)return;
    ctx.save();
    ctx.translate(point.x,point.y-z*cam.zoom);
    ctx.rotate(angle);
    ctx.globalAlpha=alpha;
    const height=size*aspect;
    ctx.drawImage(image,frame*cell,moves.get(id).row*cell,cell,cell,-size/2,-height/2,size,height);
    ctx.restore();
  });
}
