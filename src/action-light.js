import { fireReach } from './fire.js';
// Four local lights fit the WebGL 1 minimum fragment-uniform budget alongside the lanterns.
export class ActionLight {
  constructor() {
    this.positions = new Float32Array(16);
    this.colors = new Float32Array(12);
    this.sources = [];
  }

  collect(scene, hero, settings) {
    const sources = this.sources;
    sources.length = 0;
    const limit = settings.lowQuality ? 2 : 4;
    const add = (x, y, height, radius, color, energy) => {
      const distance = (x-hero.x)**2 + (y-hero.y)**2;
      const score = energy / (1 + distance*.045);
      if (distance > 210 || energy < .035 || (sources.length===limit && score<=sources[limit-1].score)) return;
      const source = {x,y,height,radius,color,energy,score};
      let i = sources.findIndex(other=>score>other.score);
      if(i<0)i=sources.length;
      sources.splice(i,0,source);
      if(sources.length>limit)sources.pop();
    };
    for(const e of scene.combatVfx?.events || []) {
      const u=e.t/e.life, fade=Math.max(0,1-u*u);
      let x=e.x, y=e.y, height=.78, energy=.96;
      if(e.kind==='wake') {
        x+=Math.cos(e.angle)*e.radius*u; y+=Math.sin(e.angle)*e.radius*u; height=.32;
      } else if(e.kind==='cone' || e.kind==='slash') {
        const reach=e.radius*(e.kind==='cone' ? fireReach(u)*.79 : .7);
        x+=Math.cos(e.angle)*reach; y+=Math.sin(e.angle)*reach;
      } else if(e.to) {
        x=e.to.x; y=e.to.y;
        add((e.x+x)/2,(e.y+y)/2,.85,2.1,e.color,.76*fade);
      } else if(e.kind==='gather') {
        energy=.36;
      } else if(e.kind==='rise') {
        height=.3+u*1.5;
      }
      add(x,y,height,Math.min(4,.95+e.radius*.68),e.color,energy*fade);
    }
    for(const p of scene.projectiles || [])if(!p.dead)add(p.x,p.y,.84,1.55,p.color,.68);
    for(const e of scene.enemies || [])if(!e.dead && e.state==='wind') {
      const charge=Math.max(0,1-Math.max(0,e.wind)/Math.max(.01,e.cast?.windup??e.def.attack.windup));
      const tone=e.cast?.color||'#ff854f';
      add(e.x,e.y,e.isBoss?1.3:.64,e.isBoss?2.5:1.5,tone,.22+.57*charge);
      if(e.cast?.boss && charge>.6 && !settings.reducedMotion){
        for(const pin of e.cast.marks)if(!pin.inner)
          add(pin.x,pin.y,.36,1.3,tone,(charge-.6)*.93);
      }
    }
    for(const z of scene.zones || [])add(z.x,z.y,.2,z.r,z.color,.42*Math.min(1,z.t*3));
    for(const p of scene.pickups || [])if(!p.dead && p.kind==='item' && p.item?.rarity!=='putih') {
      add(p.x,p.y,.44,1.15,p.color,.23);
    }
    this.colors.fill(0);
    sources.forEach((s,i)=>{
      const color=parseInt(s.color.slice(1),16);
      const power=s.energy*(settings.reducedMotion?.32:1);
      this.positions.set([s.x,s.height,s.y,1/(s.radius*s.radius)],4*i);
      this.colors.set([(color>>16)/255*power,(color>>8&255)/255*power,(color&255)/255*power],3*i);
    });
  }

  halos(vertices) {
    for(const s of this.sources) {
      const hex=parseInt(s.color.slice(1),16);
      const color=[hex>>16,hex>>8&255,hex&255].map(v=>v/255*s.energy);
      const radius=Math.min(1.1,s.radius*.39);
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
        // Screen-facing halo; normal.xy carries its signed radial coordinates.
        const side=u*radius*.66;
        vertices.push(s.x+side,s.height+v*radius,s.y-side,u,v,0,...color,-2);
      }
    }
  }
}
