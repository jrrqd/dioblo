// Seals are arranged in row-major order in courts/seals.webp. Each floor
// owns a single court, even after victory. Only its light and weather change.
export const courts={
  buto_ijo:       {index:0,fire:[.85,1,.29],sky:[.68,.88,.66],weather:1},
  sundel_bolong: {index:1,fire:[.52,.72,1],sky:[.72,.69,.96],weather:0},
  rangda:        {index:2,fire:[1,.29,.13],sky:[1,.66,.59],weather:3},
  bujang_ganong: {index:3,fire:[1,.63,.17],sky:[.72,.81,.92],weather:2},
  nyai_roro_kidul:{index:4,fire:[.12,.98,.91],sky:[.49,.91,.89],weather:4},
  batara_kala:   {index:5,fire:[.79,.36,1],sky:[.85,.62,.99],weather:5},
};

export const courtFragment=`
uniform sampler2D seals;
uniform vec4 court;
uniform vec4 ritual;
uniform vec4 omen;
uniform vec3 axis;
// Height-independent light ripples belong to the floor. They never change
// collision, safe areas or the timing of the warning.
vec3 surge(vec3 base) {
  vec2 d=world.xz-omen.xy;
  float r=length(d);
  float u=omen.z;
  float fade=1.-smoothstep(.54,1.,u);
  if(omen.w<1.5){
    // A ring of darkness chases a bright rim. The safe eye stays illuminated.
    float front=1.8+10.8*(1.-(1.-u)*(1.-u));
    float rim=1.-smoothstep(.0,.36,abs(front-r));
    float night=smoothstep(1.7,2.1,r)*(1.-smoothstep(front,front+1.25,r));
    vec3 aura=axis.z>.5?vec3(.64,.30,1.):vec3(.98,.16,.36);
    return base*(1.-night*fade*.76)+aura*rim*fade*.72;
  }
  float across=dot(vec2(-axis.y,axis.x),d);
  float along=dot(axis.xy,d)+1.5;
  float lane=axis.z<.5?abs(across):abs(across-3.15*clamp(floor(across/3.15+.5),-1.,1.));
  float width=axis.z<.5?1.32:.92;
  float mask=(1.-smoothstep(width*.66,width,lane))*smoothstep(-.2,.4,along);
  float v=11.5*(1.-(1.-u)*(1.-u))-along;
  float ripple=.5+.5*cos(v*6.+sin(across*8.)+sin(across*3.-u*10.));
  float wash=mask*smoothstep(-.45,.18,v)*(1.-smoothstep(2.2,7.8,v))*fade;
  return mix(base,vec3(.04,.44,.49)+vec3(.34,.48,.54)*ripple, wash*.88);
}
uniform vec3 fireTint;
vec3 stoneSeal(vec3 stoneColor) {
  vec2 d=world.xz-court.xy;
  float rr=dot(d,d)*court.z*court.z;
  if(rr>=1.)return stoneColor;
  // Rotate 45 degrees so the painting faces the orthographic camera.
  vec2 p=vec2(d.x-d.y,d.x+d.y)*(.35355339*court.z);
  vec2 atlasCell=vec2(mod(court.w,3.),floor(court.w/3.));
  vec2 uv=(atlasCell+.5+p*.995)/vec2(3.,2.);
  vec3 relief=texture2D(seals,uv).rgb;
  float edge=1.-smoothstep(.945,1.,rr);
  float outerRing=smoothstep(.865,.885,rr)*(1.-smoothstep(.895,.915,rr));
  float innerRing=smoothstep(.54,.555,rr)*(1.-smoothstep(.565,.58,rr));
  float phaseHeat=clamp((ritual.z-1.)*.55,0.,1.);
  float inlay=smoothstep(.20,.56,relief.r);
  // Keep the inlay below the fight's contrast range, especially under tells.
  float value=dot(relief,vec3(.27,.62,.11));
  vec3 pigment=mix(vec3(value),relief,.82);
  vec3 stained=stoneColor*.33+pigment*(.40+color*.47);
  stained+=fireTint*(outerRing*(.26+phaseHeat*.24)+innerRing*(.12+phaseHeat*.16)+inlay*ritual.x*(.075+phaseHeat*.05));
  return mix(stoneColor,stained,edge*ritual.y*(.81-.26*ritual.w));
}`;

export const pedestals=[[182,6,208,496],[664,6,208,496],[1148,6,205,496],[157,518,260,497],[654,518,219,497],[1120,518,257,497]];
export const guardians=[[197,1,204,500],[674,0,185,501],[1132,0,194,501],[175,505,211,512],[659,506,201,511],[1106,499,243,517]];
const views=new Map();
export function view(file) {
  let image=views.get(file);
  if(image)return image;
  image=new Image();
  image.src=new URL('../assets/painted/courts/'+file+'.webp',import.meta.url).href;
  if(views.size>=4)views.delete(views.keys().next().value);
  views.set(file,image);
  return image;
}
export function courtFor(f) {
  const spawn=f.monsters?.find(m=>m.lord);
  const style=courts[spawn?.type];
  if(!style)return null;
  const room=f.rooms.find(r=>r.role==='boss'||r.role==='arena');
  if(!room)return null;
  const span=Math.min(room.w,room.h);
  const radius=room.court?Math.max(6.8,span*.39):Math.max(2.3,span*.48);
  return {...style,id:spawn.type,x:room.cx+.5,y:room.cy+.5,radius,half:room.half||Math.floor(span/2)};
}

export class CourtLight {
  constructor(gl,program){
    this.gl=gl;
    for(const key of ['court','ritual','fireTint','skyTint','omen','axis'])this[key]=gl.getUniformLocation(program,key);
    gl.activeTexture(gl.TEXTURE2);
    this.texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,'seals'),2);
    gl.activeTexture(gl.TEXTURE0);
  }
  enter(f,scene) {
    this.info=courtFor(f);
    this.lord=scene.enemies?.find(e=>e.isBoss);
    this.view=null;
    this.ready=Promise.resolve();
    if(!this.info)return;
    this.view=view(this.info.id);
    this.seal ||= view('seals');
    this.bowls ||= view('braziers');
    this.statues ||= view('shrines');
    this.bowlBox=pedestals[this.info.index];
    this.statueBox=guardians[this.info.index];
    this.ready=Promise.allSettled([this.seal.decode(),this.view.decode(),this.bowls.decode(),this.statues.decode()]);
  }
  bind(cam,time,settings){
    const gl=this.gl, info=this.info;
    if(info && !this.uploaded && this.seal.naturalWidth){
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D,this.texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.seal);
      gl.activeTexture(gl.TEXTURE0);
      this.uploaded=true;
    }
    const near=info?Math.max(0,Math.min(1,(info.radius+9-Math.hypot(cam.x-info.x,cam.y-info.y))/6)):0;
    this.weight=near;
    const phase=this.lord?.dead?0:(this.lord?.phase||1);
    const e=this.lord;
    const charge=e?.dead||e?.cast?.cancelled?0:e?.state==='wind'?Math.min(1,Math.max(0,((e.cast?.windup||1)-e.wind)*6)):
      e?.state==='charge'?1:e?.state==='attack'?Math.max(0,1-e.animT/15):0;
    const pulse=settings.reducedMotion?0:Math.sin(time*(2+charge*3))*.12;
    const energy=Math.max(0,(phase-1)*.5+charge*.28+pulse);
    const cast=e?.cast;
    const eclipse=cast?.kind==='eclipse'||cast?.kind==='wrath';
    const tide=cast?.shape==='wave'||cast?.shape==='tide';
    const age=e?.animT/(cast?.finisher?42:31);
    const active=!settings.reducedMotion && !e?.dead && !cast?.cancelled;
    if(active && (eclipse||tide) && e.state==='attack' && age<1){
      gl.uniform4f(this.omen,cast.x,cast.y,age,eclipse?1:2);
      gl.uniform3f(this.axis,cast.dx,cast.dy,cast.finisher?1:0);
      if(cast.kind==='wrath')gl.uniform3f(this.axis,0,0,0);
    }else gl.uniform4f(this.omen,0,0,0,0);
    const dark=active && eclipse && e.state==='wind'?Math.max(0,1-e.wind/cast.windup):0;
    gl.uniform4f(this.ritual,energy,near,phase,charge);
    gl.uniform4f(this.court,info?.x||0,info?.y||0,near && this.uploaded?1/info.radius:0,info?.index||0);
    if(!near) {
      gl.uniform3f(this.fireTint,1,.41,.105);
      gl.uniform3f(this.skyTint,1,1,1);
      return;
    }
    const c=info.fire, sky=info.sky;
    gl.uniform3f(this.fireTint,1+(c[0]-1)*near,.41+(c[1]-.41)*near,.105+(c[2]-.105)*near);
    const dim=near*(1+energy*.17);
    const night=1-dark*.72;
    gl.uniform3f(this.skyTint,(1+(sky[0]-1)*dim)*night,(1+(sky[1]-1)*dim)*night,(1+(sky[2]-1)*dim)*night);
  }
  contains(x,y) {
    const a=this.info;
    return a && (x-a.x)**2+(y-a.y)**2<(a.radius+3.2)**2;
  }
  backdrop(ctx,cam){
    if(!this.view?.naturalWidth || !this.weight)return;
    ctx.save();ctx.globalAlpha=this.weight;
    ctx.drawImage(this.view,-8-Math.sin(cam.x*.04)*7,-8-Math.sin(cam.y*.04)*7,496,286);
    ctx.restore();
  }
}
