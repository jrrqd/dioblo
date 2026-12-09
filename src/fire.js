// Shared envelope for the advancing spell front and the light it casts.
export function fireReach(age) {
  return .1 + .87 * (1 - (1-age)**2);
}

export function torchPulse(time, seed) {
  return 1 + .085*Math.sin(time*5.3+seed) + .054*Math.sin(time*9.7+seed*2) + .026*Math.sin(time*16.3+seed*.7) + .014*Math.sin(time*24.7+seed*1.4);
}

// One depth-tested plane per plume. UV height starts at the brazier lip.
export function flame(vertices,x,z,base,width,height,time,seed,opacity,lean=0) {
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]) {
    const side=u*width*.65 + lean*v;
    vertices.push(x+side,base+v*height,z-side,u,v,0,time,seed,opacity,-3);
  }
}

export function fireFan(vertices,event,simple,steady,halos) {
  const age=event.t/event.life;
  // Space plumes by the width of the arc. Six narrow arms should not each
  // carry as many plumes as a full circle.
  const count=Math.max(3,Math.min(simple?6:17,Math.ceil(event.radius*event.arc*(simple?1.4:3.1))));
  for(let i=0;i<count;i++) {
    const fraction=(i+.5)/count;
    const angle=event.angle+(fraction*2-1)*event.arc;
    const seed=event.seed+i*2.4;
    const depth=event.radius*fireReach(age)*(.77+.2*Math.cos(seed));
    const width=(.51+.40*Math.sin(Math.PI*age))*(.88+.12*Math.cos(seed));
    const height=(1.28+.95*Math.sin(seed)**2)*(1-.55*age);
    const fade=Math.min(1,(1-age)*2.65)*.83;
    const dx=Math.cos(angle)*depth, dz=Math.sin(angle)*depth;
    if(!simple) {
      const trail=.44+.26*Math.sin(seed+age*4);
      flame(vertices,event.x+dx*trail,event.y+dz*trail,.035,width*.96,
        height*.58,event.t*1.12,seed+2,fade*.54,(dx-dz)*.075);
      // Low-lying incandescent coal bed trailing closer to the caster
      if(i%2===0) {
        const bed=.22+.16*Math.cos(seed+age*3.2);
        flame(vertices,event.x+dx*bed,event.y+dz*bed,.02,width*.72,
          height*.36,event.t*.88,seed+5.1,fade*.38,(dx-dz)*.04);
      }
      if(halos && i%2===0)fireHalo(halos,event.x+dx,event.y+dz,fade*.86,.62);
    }
    flame(vertices,event.x+dx,event.y+dz,.035,
      width,height,steady?0:event.t,seed,fade,.22*(Math.cos(angle)-Math.sin(angle)));
  }
}

// One additive batch for the air around every visible brazier.
export function fireHalo(out,x,z,pulse,height=1.92,tint=null) {
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
    const side=u*1.13;
    out.push(x+side,height+v*1.9,z-side,u,v,0,(tint?tint[0]*1.45:1.65)*pulse,(tint?tint[1]*1.3:.54)*pulse,(tint?tint[2]*1.3:.095)*pulse,-2);
  }
}

export const fireShader = `
// Continuous value noise keeps adjacent pixels of a tongue moving together.
float emberHash(vec2 p) {
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float smokeField(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(emberHash(i),emberHash(i+vec2(1.,0.)),f.x),
             mix(emberHash(i+vec2(0.,1.)),emberHash(i+1.),f.x),f.y);
}
vec4 flamePixel(vec2 uv,float time,float seed,float strength) {
  float h=uv.y;
  float t=time*2.48+seed;
  float gust=sin(t*1.28-3.1*h)*.24+.11*sin(3.4*t-7.6*h);
  float x=uv.x-gust*h;
  vec2 flow=vec2(x*2.35+seed,h*3.6-t);
  float curl=smokeField(flow*.83)-.5;
  float fibre=smokeField(flow*vec2(2.35,1.86)+vec2(curl,-t*.29));
  float grains=smokeField(flow*vec2(5.33,3.8)+fibre);
  float noise=curl*.58+(fibre-.5)*.34+(grains-.5)*.15;
  x+=curl*(.21+.62*h)+.14*h*(fibre-.5);
  float taper=.73-.49*h+.09*sin(t*2.5+seed);
  float body=1.-length(vec2(x/taper,(h-.14)*1.37))+noise*(.78+h);
  float edges=(1.-smoothstep(.74,1.,abs(uv.x)))*(1.-smoothstep(.78,1.,h));
  float base=smoothstep(0.,.15,h+.025-abs(uv.x)*.08);
  float flameAlpha=smoothstep(-.17,.3,body)*base*edges;
  float energy=clamp(.12+.84*body+.21*(1.-h)+noise*.29,0.,1.);
  vec3 fire=mix(vec3(.64,.03,.005),vec3(1.,.24,.012),smoothstep(.08,.40,energy));
  fire=mix(fire,vec3(1.,.74,.14),smoothstep(.42,.76,energy));
  fire=mix(fire,vec3(1.,.98,.84),smoothstep(.74,.98,energy));
  // Hotter incandescent core near the brazier lip, subtle smoky ember-cool at high tips
  float coreHeat=smoothstep(.82,1.,energy)*(1.-smoothstep(.05,.38,h));
  fire=mix(fire,vec3(1.,1.,.96),coreHeat*.55);
  float tipCool=smoothstep(.68,1.,h)*(1.-smoothstep(.35,.75,energy));
  fire=mix(fire,vec3(.32,.07,.03),tipCool*.42);
  float spark=0.;
  for(int i=0;i<6;i++){
    float k=float(i);
    float age=fract(time*(.58+.14*k)+seed*.43+k*.19);
    float swirl=sin(seed+k*4.1+age*6.2)*(.14+.12*age);
    vec2 d=uv-vec2((k-2.5)*.22+gust*.58+swirl,.24+.74*age);
    d.y*=.44;
    float twinkle=.72+.28*sin(time*17.+k*6.3+seed);
    spark+=sin(age*3.14159)*twinkle*(1.-smoothstep(.011,.044,length(d)));
  }
  vec3 light=mix(fire,vec3(1.,.86,.38),clamp(spark,0.,1.));
  return vec4(light,clamp(flameAlpha+spark*.92,0.,1.)*strength);
}
`;

// Pressure reaches distant bowls later. A windup draws the flame in, then
// the expanding wave pushes it outward. Read only simulation time so pause
// and frame capture preserve the shape, light and cast-shadow relationship.
export function flameResponse(g,lord,x,y,steady,out){
  out.lean=0;out.power=1;
  if(steady)return out;
  const cast=lord?.cast;
  const cue=g.bossCue;
  let cx,cy,age,strength=0;
  if(cue?.kind==='victory' && g.floorT-cue.at<1.35){
    cx=cue.x;cy=cue.y;age=g.floorT-cue.at;strength=1.12;
  }else if(cast?.boss && !cast.cancelled && !lord.dead) {
    cx=cast.x;cy=cast.y;
    if(lord.state==='wind'){
      const u=Math.max(0,Math.min(1,1-lord.wind/cast.windup))**2;
      const side=(x-cx-y+cy)/Math.max(1,Math.hypot(x-cx,y-cy)*1.414);
      out.lean=-side*u*(cast.finisher?.51:.29);
      out.power=1+u*(cast.kind==='eclipse'||cast.kind==='wrath'?-.51:.28);
    }else if(lord.state==='attack'||lord.state==='charge'){
      age=lord.animT/60;strength=cast.finisher?1:.64;
    }
  }
  if(strength && Number.isFinite(cx+cy)){
    const d=Math.hypot(x-cx,y-cy),u=(age-d*.034)/.49;
    if(u>0 && u<1){
      const wave=strength*Math.sin(u*Math.PI)*(1-u*.57);
      out.lean+=wave*(x-cx-y+cy)/Math.max(1,d*1.414)*.95;
      out.power+=wave*.59;
    }
  }
  const hero=g.player;
  if(hero?.dashT>0){
    const dx=x-hero.x,dz=y-hero.y;
    const gust=Math.max(0,1-(dx*dx+dz*dz)/8)*Math.min(1,hero.dashT*.35);
    out.lean+=gust*(hero.dashX-hero.dashY)*.36;
    out.power+=gust*.31;
  } else if(hero?.silatFinishT>0){
    const dx=x-hero.x,dz=y-hero.y,d2=dx*dx+dz*dz;
    if(d2<14){
      const flare=(1-d2/14)*Math.min(1,hero.silatFinishT*3);
      out.lean+=flare*(dx-dz)*.18;
      out.power+=flare*.28;
    }
  }
  return out;
}
