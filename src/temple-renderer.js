import { giantPose } from './kum-art.js';
import { batchBiomeDetails } from './biome-details.js';
import { tirtaArt } from './tirta.js';
import { batchReward } from './reward-art.js';
import { batchSorcery } from './sorcery.js';
import { FloorMarks, markShader } from './floor-marks.js';
import { CourtLight, courtFragment } from './boss-court.js';
import { weather, brazierAir } from './realm-weather.js';
import { frames, realms } from './nusantara-art.js';
import { buildTile } from './stonework.js';
import { flame, fireHalo, fireFan, fireShader, torchPulse, flameResponse } from './fire.js';
import { ActionLight } from './action-light.js';
import { itemSeal, bloodStain, treasure, missile, groundSpell, spellVolume } from './dungeon-effects.js';
// World coordinates are (tile X, elevation, tile Y). The HUD remains in logical pixels.
import { W, H } from './config.js';
import { paintedFrame, propsSheet } from './painted.js';
import { CLASSES } from './classes.js';

const vertex = `
attribute vec3 position, normal, pigment;
attribute float glow;
uniform vec4 camera;
uniform vec2 shake;
varying vec3 world, face, color;
varying float emission;
uniform vec4 lamp;
uniform vec4 skyBeam;
uniform vec4 fires[8];
uniform vec3 fireTint,skyTint;
uniform vec4 actionPosition[4];
uniform vec3 actionColor[4];
vec3 actionLight(vec3 surface) {
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++) {
    vec3 d=actionPosition[i].xyz-position;
    float d2=dot(d,d);
    float pool=max(0.,1.-d2*actionPosition[i].w*.30);
    float facing=.45+.55*max(0.,dot(surface,d*inversesqrt(max(.001,d2))));
    sum+=actionColor[i]*pool*pool*facing;
  }
  return sum/(1.+max(sum.r,max(sum.g,sum.b))*.85);
}
vec3 firelight(vec3 surface) {
  vec3 sum=vec3(0.);
  for(int i=0;i<8;i++) {
    vec3 d=fires[i].xyz-position;
    float d2=dot(d,d);
    float facing=.46+.54*max(0.,dot(surface,d*inversesqrt(max(.001,d2))));
    float core=1./(1.+d2*1.4);
    vec3 tint=mix(fireTint,vec3(1.,.86,.52),core*.3);
    sum+=tint*4.25*fires[i].w*facing/(1.+d2*.48+d2*d2*.031);
  }
  return sum;
}
void main() {
  world=position; face=normal; color=pigment; emission=glow;
  if(glow>=0.) {
    vec3 n=normalize(normal);
    vec3 delta=lamp.xyz-position;
    float dist2=dot(delta,delta);
    float incidence=max(0.,dot(n,delta*inversesqrt(max(.001,dist2))));
    vec3 fill=vec3(.078,.12,.20)+vec3(.24,.29,.38)*max(dot(n,vec3(-.3,.82,-.46)),0.);
    vec3 rim=vec3(.18,.23,.34)*max(dot(n,vec3(.52,.44,.73)),0.);
    vec3 bounce=fireTint*(.09*max(0.,.5-n.y*.5));
    vec3 lantern=vec3(1.16,.69,.34)*(.39+incidence)*lamp.w/(1.+dist2*.192+dist2*dist2*.004);
    vec3 light=(fill+rim)*skyTint+bounce+lantern+firelight(n)+actionLight(n)*1.32;
    // Moving patches of skylight remain attached to the masonry as the
    // camera scrolls. Evaluate at mesh vertices, never per screen pixel.
    if(skyBeam.w>0. && glow==2.) {
      vec2 ground=position.xz+position.y*vec2(.32,.17);
      float band=sin(dot(ground,vec2(.74,.38))+skyBeam.w);
      float gap=sin(dot(ground,vec2(-.53,.93))-skyBeam.w*.57);
      light+=skyBeam.rgb*smoothstep(.35,1.85,band+gap)*(.5+.5*n.y);
    }
    color=pigment*(light+(glow==2.?0.:glow));
  } else if(glow== -1. || glow== -6.25) {
    vec3 delta=position-lamp.xyz;
    float warmth=1./(1.+dot(delta,delta)*.17);
    color*=vec3(.92,.96,1.04)+warmth*vec3(.33,.17,.065)+actionLight(vec3(.4,.8,.4))*.68+firelight(vec3(.4,.8,.4))*.45;
  }
  vec3 d = position - vec3(camera.x, 0., camera.y);
  vec2 pixel = vec2((d.x-d.z)*10., (d.x+d.z)*5.-d.y*13.)*camera.z + shake;
  gl_Position = vec4(pixel*vec2(2./480.,-2./270.), -(d.x+d.z+d.y)/128., 1.);
}`;
const fragment = `
precision highp float;
varying vec3 world, face, color;
varying float emission;
uniform sampler2D atlas;
uniform vec2 texel;
uniform vec4 lamp;
// Project in the same camera basis as the vertex shader. Thin out only the
// effects crossing the hero's face or torso, leaving floor contact intact.
float actorMask(){
  vec3 d=world-lamp.xyz;
  vec2 at=vec2((d.x-d.z)*10.,(d.x+d.z)*5.-d.y*13.);
  return .25+.75*smoothstep(.39,1.,length(at/vec2(10.,19.)));
}
uniform sampler2D stone;
uniform vec4 atmo;
uniform vec3 skyTint;
vec3 applyAtmo(vec3 c) {
  if(atmo.a<=.001)return c;
  vec2 dd=world.xz-lamp.xz;
  float fog=smoothstep(4.6,19.5,length(dd))*atmo.a;
  return mix(c,atmo.rgb,fog);
}
${fireShader}
${courtFragment}
${markShader}
void main() {
  if(emission>1.9) {
    vec2 uv=world.xz;
    bool wall=face.y<.5;
    if(wall) uv=vec2(world.x+world.z,-world.y);
    vec3 rock=texture2D(stone,uv*.125).rgb;
    // Reuse the stone sample to chip the mortar. Stagger courses on vertical
    // faces and catch a thin lip of the same light that illuminates the block.
    vec2 course=wall?uv*vec2(.84,2.6):uv;
    if(wall)course.x+=.5*mod(floor(course.y),2.);
    vec2 cell=fract(course+(rock.rg-.42)*.115);
    float edge=min(min(cell.x,cell.y),min(1.-cell.x,1.-cell.y));
    float bevel=smoothstep(.003,.046,edge);
    float lip=(1.-smoothstep(.04,.085,min(cell.x,cell.y)))*bevel;
    vec3 lit=color*mix(vec3(.11),vec3(2.68),rock)*(.56+.44*bevel+.27*lip);
    if(wall) {
      lit*=mix(.43,1.,smoothstep(0.,.56,world.y));
      float cap=1.-smoothstep(.02,.065,abs(world.y-.69));
      lit*=1.+.38*cap;
    }
    if(!wall && world.y<.05) {
      if(court.z>0.)lit=stoneSeal(lit);
      if(omen.w>0.)lit=surge(lit);
      if(screenUV.x>0.)lit=floorMarks(lit);
    }
    gl_FragColor=vec4(applyAtmo(lit),1.);
    return;
  }
  if(emission < -6.5) {
    // The GREATER depth pass restricts this ink to the hidden part of the hero.
    vec4 ink=texture2D(atlas,face.xy);
    if(ink.a<.38)discard;
    vec2 dx=vec2(texel.x*2.6,0.),dy=vec2(0.,texel.y*2.6);
    float cover=min(min(texture2D(atlas,face.xy+dx).a,texture2D(atlas,face.xy-dx).a),
                    min(texture2D(atlas,face.xy+dy).a,texture2D(atlas,face.xy-dy).a));
    float edge=1.-smoothstep(.25,.93,cover);
    vec3 silk=vec3(1.,.83,.47);
    float protection=face.z;
    gl_FragColor=vec4(mix(ink.rgb*1.12+vec3(.12,.078,.028),silk,edge),mix(.49,.95,protection)+(.46-.41*protection)*edge);
    return;
  }
  if(emission < -5.5) {
    vec4 magic=texture2D(atlas,face.xy);
    gl_FragColor=vec4(magic.rgb*color,magic.a*face.z*actorMask());
    return;
  }
  if(emission < -4.5) {
    float opacity=texture2D(atlas,face.xy).a*color.r;
    gl_FragColor=vec4(.019,.013,.032,opacity);
    return;
  }
  if(emission < -3.5) {
    float shade=max(0.,1.-dot(face.xy,face.xy));
    float ao=shade*shade*(.46+.62*shade*shade);
    gl_FragColor=vec4(.012,.014,.028,min(.92,ao*color.r));
    return;
  }
  if(emission < -2.5) {
    vec4 flameColor=flamePixel(face.xy,color.x,color.y,color.z);
    if(world.y>1.4 && ritual.y>0. && face.z>.5){
      float heat=flameColor.g;
      vec3 magic=mix(fireTint*.76,vec3(1.,.98,.85),smoothstep(.46,1.,heat));
      flameColor.rgb=mix(flameColor.rgb,magic,ritual.y*.98);
    }
    flameColor.a*=actorMask();
    gl_FragColor=flameColor;
    return;
  }
  if(emission < -1.5) {
    float r2=dot(face.xy,face.xy);
    if(r2>=1.) discard;
    float glow=(exp(-6.2*r2)*.48+exp(-2.1*r2)*.22)*(1.-r2);
    gl_FragColor=vec4(color,glow*.32);
    return;
  }
  if(emission < 0.) {
    vec4 ink = texture2D(atlas,face.xy);
    if(ink.a < .38) discard;
    vec3 lit=ink.rgb*color;
    // Erode the painted death pose from the hem upward. The grain lives in
    // atlas space so a camera movement cannot make the embers flicker.
    if(face.z>1.5){
      vec2 cell=floor(face.xy/texel*.24);
      float grain=fract(sin(dot(cell,vec2(27.31,17.79)))*4375.31);
      float ash=world.y*.38+.46*grain-(face.z-2.)*1.68;
      if(ash<0.)discard;
      lit+=vec3(1.38,.68,.17)*(1.-smoothstep(0.,.14,ash));
      gl_FragColor=vec4(lit,1.);
      return;
    }
    // A narrow reflected light on the painted contour. Bosses flare in phase 2+.
    if(face.z<-.5){
      vec2 delta=texel*(face.z> -1.5?1.45:3.1);
      float rim=1.-texture2D(atlas,face.xy-delta).a;
      float phaseBoost=clamp((ritual.z-1.)*.35+ritual.w*.45,0.,.95);
      vec3 bossRim=mix(vec3(.54,.72,.98),fireTint,.55+phaseBoost*.35)+vec3(.32,.24,.18)*phaseBoost;
      vec3 light=face.z> -1.5?vec3(1.,.86,.54):bossRim;
      float rimAmt=face.z> -1.5?.68:.50+phaseBoost*.42;
      lit+=light*rim*rimAmt;
    }
    lit=mix(lit,applyAtmo(lit),.55);
    gl_FragColor=vec4(lit,1.-max(0.,face.z));
    return;
  }
  gl_FragColor=vec4(applyAtmo(color),1.);
}`;
const colors = new Map();
function rgb(hex) {
  if (!colors.has(hex)) colors.set(hex, [hex>>16&255,hex>>8&255,hex&255].map(n=>n/255));
  return colors.get(hex);
}
// Static terrain has fixed isometric axes. Project small runs of triangles
// once at upload time, including seams, deep wall faces and rubble. At draw
// time trim only the two ends so a visible chunk still uses one draw call
// and keeps its original triangle order. Monuments use a separate batch.
const RUN=24;
function terrainBounds(data){
  const bounds=new Float32Array(Math.ceil(data.length/(RUN*10))*4);
  for(let start=0,j=0;start<data.length;start+=RUN*10,j+=4){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    const end=Math.min(data.length,start+RUN*10);
    for(let i=start;i<end;i+=10){
      const x=(data[i]-data[i+2])*10;
      const y=(data[i]+data[i+2])*5-data[i+1]*13;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    bounds[j]=left; bounds[j+1]=top; bounds[j+2]=right; bounds[j+3]=bottom;
  }
  return bounds;
}
function outside(bounds,i,left,top,right,bottom){
  return bounds[i]>right || bounds[i+1]>bottom || bounds[i+2]<left || bounds[i+3]<top;
}

class Mesh {
  constructor() { this.data=[]; this.monuments=[]; }
  tri(a,b,c,col,glow=0) {
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const length=Math.hypot(nx,ny,nz)||1;
    const [r,g,blue]=rgb(col);
    for(const p of [a,b,c])this.data.push(p[0],p[1],p[2],nx/length,ny/length,nz/length,r,g,blue,glow);
  }
  // Tapered columns also form roof tiers, stone bevels, armour and cloth.
  tier(x,y,z,rx,rz,topX,topZ,height,col,sides=4,glow=0,angle=Math.PI/4) {
    const ring=(i,h,a,b)=>[x+Math.cos(angle+i*2*Math.PI/sides)*a,h,z+Math.sin(angle+i*2*Math.PI/sides)*b];
    for(let i=0;i<sides;i++) {
      const a=ring(i,y,rx,rz), b=ring(i+1,y,rx,rz);
      const c=ring(i+1,y+height,topX,topZ), d=ring(i,y+height,topX,topZ);
      this.tri(a,d,c,col,glow);this.tri(a,c,b,col,glow);
      this.tri([x,y+height,z],c,d,col,glow);
    }
  }
}
// The plinths and stains are lit every frame, but their geometry is fixed.
// Keep only the current visible set in GPU memory. Compare actual inputs so
// camera scrolls, in-place edits, decal eviction and delayed court art all
// invalidate the right layer even when the number of objects stays constant.
class SurfaceLayer {
  constructor(gl,build) {
    this.buffer=gl.createBuffer();
    this.build=build;
    this.keys=[];
    this.capacity=0;
  }
  begin(simple=false) {
    this.used=0;
    this.first=Infinity;
    this.last=-1;
    // Each layer has a fixed vertex count per instance at a given quality.
    if(this.simple!==simple)this.stride=0;
    this.simple=simple;
  }
  add(x,y,r=0,seed=0) {
    const k=this.keys,index=this.used++,i=index*4;
    if(k[i]!==x || k[i+1]!==y || k[i+2]!==r || k[i+3]!==seed){
      this.first=Math.min(this.first,index);
      this.last=index;
      k[i]=x;k[i+1]=y;k[i+2]=r;k[i+3]=seed;
    }
  }
  draw(renderer) {
    const k=this.keys;
    k.length=this.used*4;
    if(!this.used)return;
    const gl=renderer.gl;
    if(!this.stride || this.used*this.stride>this.capacity){
      this.first=0;
      this.last=this.used-1;
    }
    if(this.last>=0){
      const m=new Mesh();
      for(let i=this.first*4;i<=this.last*4;i+=4){
        this.build(m,{x:k[i],y:k[i+1],r:k[i+2],seed:k[i+3]},this.simple);
      }
      this.stride=m.data.length/(this.last-this.first+1);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);
      // Spare room for incoming stains. Ordinary hits append just one
      // instance and avoid uploading all the preceding puddles again.
      if(this.used*this.stride>this.capacity){
        this.capacity=Math.ceil(this.used*1.35)*this.stride;
        gl.bufferData(gl.ARRAY_BUFFER,this.capacity*4,gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,this.first*this.stride*4,new Float32Array(m.data));
    }
    renderer.drawBuffer(this.buffer,this.used*this.stride/10);
  }
}

function plinth(m,{x,y:z}) {
  m.tier(x,0,z,.66,.66,.59,.59,.15,0x49454b);
  m.tier(x,.15,z,.54,.54,.38,.38,.60,0x323442);
  m.tier(x,.75,z,.44,.44,.49,.49,.09,0x88603b);
  m.tier(x,.84,z,.53,.53,.48,.48,.09,0x474041);
  m.tier(x,.93,z,.44,.44,.26,.26,.24,0x594139,8);
  m.tier(x,1.17,z,.26,.26,.48,.48,.21,0x4a2921,8);
  m.tier(x,1.38,z,.49,.49,.49,.49,.05,0x91502a,8);
  m.tier(x,1.43,z,.39,.39,.35,.35,.035,0xfa5511,8,.6);
}

const slate=[0x53576a,0x595869,0x55515b,0x4e5260];
const metal=0xc09450, dark=0x32323e;
function shrine(m,x,z,size=1) {
  for(let i=0;i<3;i++) {
    const w=(1.03-i*.23)*size;
    m.tier(x,i*.34*size,z,w,w,w*.72,w*.72,.34*size,slate[i]);
    m.tier(x,(i*.34+.29)*size,z,w*.78,w*.78,w*.8,w*.8,.055*size,metal);
  }
  m.tier(x,1.02*size,z,.28*size,.28*size,.025,.025,.48*size,0xf5b95a,6,.55);
}
function gateway(m,x,z) {
  for(const side of [-1,1]) {
    const px=x+side*.76;
    m.tier(px,0,z,.52,.55,.38,.43,1.4,dark);
    m.tier(px,1.35,z,.56,.58,.48,.51,.28,metal);
    shrine(m,px,z,.64);
    for(let i=0;i<3;i++) m.tier(px,1.6+i*.29,z,.58-i*.11,.57-i*.11,.38-i*.09,.38-i*.09,.3,slate[1]);
  }
  m.tier(x,.025,z,.69,.69,.69,.69,.04,0xffba4f,12,.9);
  m.tier(x,.07,z,.54,.54,.54,.54,.025,0x412832,12);
}
const garments={pocong:0xc1bba6,tuyul:0x879879,jenglot:0x865e4a,genderuwo:0x80504b,penanggalan:0xa33d4b,sintren:0x7d6193,susuk:0xb59663};
function actor(m,a,id,time,hero=false) {
  const x=a.x,z=a.y, s=a.isBoss?1.65:id==='tuyul'?.74:1;
  const floating=id==='penanggalan', stride=a.anim==='walk'?Math.sin(time*13+x):0;
  const lift=floating?.44+.08*Math.sin(time*3):0, down=a.dead?.22:1;
  const part=(dx,h,dz,r,t,len,c,sides=6,glow=0)=>m.tier(x+dx*s,(h+lift)*s*down,z+dz*s,r*s,r*s,t*s,t*s,len*s*down,c,sides,glow);
  const robe=hero?parseInt((CLASSES[id]?.color||'#395779').slice(1),16):(garments[id]||0x746582);
  m.tier(x,.008,z,.46*s,.37*s,.46*s,.37*s,.009,0x26232a,10);
  if(!floating) for(const sign of [-1,1]) part(sign*.135,.03+Math.max(0,sign*stride)*.09,sign*stride*.10,.13,.105,.36,dark);
  part(0,.31,0,.37,.23,.48,robe);
  part(0,.65,0,.26,.32,.31,hero?0xa28658:robe);
  part(0,.95,0,.23,.24,.31,id==='pocong'?0xd1ccbb:0xab876e);
  part(0,1.21,0,.27,.13,.13,hero?metal:dark);
  const fx=a.faceX??0,fz=a.faceY??1;
  for(const side of [-1,1]) part(fx*.19+fz*.073*side,1.11,fz*.19-fx*.073*side,.045,.045,.04,hero?0xffe1a1:0xff713e,4,1);
  if(id==='pocong') {
    part(0,.56,0,.27,.27,.075,0x776d64);
    part(0,1.33,0,.105,.17,.17,0xe7dac8);
  } else if(floating) {
    for(const side of [-1,1]) part(side*.12,-.20,0,.04,.08,.48,0xa44740);
  } else if(a.isBoss || id==='genderuwo') {
    for(const side of [-1,1]) {
      part(side*.31,.81,0,.24,.19,.27,0x865c4a);
      part(side*.22,1.25,0,.11,.015,.31,0xd5bc88);
    }
  } else if(hero) {
    part(0,.38,0,.29,.28,.09,metal);
    part(0,1.28,0,.17,.045,.20,id==='dukun'?0x815a80:metal);
  }
  if(hero || a.isBoss) {
    const swing=a.anim==='attack'?Math.sin((a.animT||0)*.15)*.48:0;
    part(fz*.35+fx*swing,.44,-fx*.35+fz*swing,.07,.07,.34,metal);
    part(fz*.35+fx*swing,.77,-fx*.35+fz*swing,.12,.012,id==='dukun'?.86:.59,0xefe5bb,4,.38);
    part(-fz*.32,.43,fx*.32,.13,.10,.23,0xffad42,6,1.4);
  }
}
function compile(gl,type,source) {
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}
function artImage(file) {
  const image=new Image();
  image.src=new URL('../assets/painted/'+file,import.meta.url).href;
  return image;
}

// Keep the terrain sampler complete during network load and context recovery.
function bindStone(gl,program) {
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([92,92,92,255]));
  gl.uniform1i(gl.getUniformLocation(program,'stone'),1);
  gl.activeTexture(gl.TEXTURE0);
  const stone=artImage('andesite.webp');
  stone.onload=()=>{
    if(gl.isContextLost() || !gl.isTexture(texture))return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,stone);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.activeTexture(gl.TEXTURE0);
  };
  return stone;
}

const BIOME_ATMO = {
  reruntuhan_kuil: [0.095, 0.075, 0.062, 0.24],
  makam_jeruk_purut: [0.072, 0.082, 0.145, 0.34],
  hutan_larangan: [0.062, 0.105, 0.068, 0.32],
  kawah_bara: [0.165, 0.065, 0.038, 0.34],
  pura_senja: [0.145, 0.072, 0.095, 0.3],
  goa_nangka: [0.068, 0.088, 0.056, 0.3],
  sumur_abadi: [0.048, 0.098, 0.105, 0.34],
  akar_prahara: [0.125, 0.052, 0.042, 0.32],
  kadhaton_murni: [0.115, 0.086, 0.046, 0.28],
};

function drawCinematicGrade(ctx, atmo, combatHeat, bossPhase, lowHp, time, reduced) {
  const pulse = reduced ? 0 : Math.sin(time * (lowHp > 0.2 ? 5.2 : 2.1)) * 0.025;
  const strength = Math.min(0.36, 0.13 + combatHeat * 0.08 + (bossPhase >= 2 ? 0.07 : 0) + lowHp * 0.14 + pulse);
  const r = Math.round(Math.min(255, atmo[0] * 140 + lowHp * 110 + (bossPhase >= 2 ? 24 : 0)));
  const g = Math.round(Math.min(255, atmo[1] * 120 * (1 - lowHp * 0.6)));
  const b = Math.round(Math.min(255, atmo[2] * 145 * (1 - lowHp * 0.5)));
  const grad = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.3, W * 0.5, H * 0.5, W * 0.64);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.68, `rgba(${r},${g},${b},${(strength * 0.28).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${strength.toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

class TempleRenderer {
  constructor(canvas,gl) {
    this.canvas=canvas;this.gl=gl;this.sky=artImage('ravine.webp');
    this.candi=artImage('candi.webp');
    this.landscapes=artImage('realms.webp');
    this.relics=artImage('relics.webp');
    this.shadows=[];
    const p=this.program=gl.createProgram();
    gl.attachShader(p,compile(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(p,compile(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    this.uniform={};for(const name of ['camera','shake','lamp','skyBeam','fires','texel','atmo']) this.uniform[name]=gl.getUniformLocation(p,name==='fires'?'fires[0]':name);
    this.attrs=['position','normal','pigment','glow'].map(n=>gl.getAttribLocation(p,n));
    this.uniform.actionPosition=gl.getUniformLocation(p,'actionPosition[0]');
    this.uniform.actionColor=gl.getUniformLocation(p,'actionColor[0]');
    this.courtLight=new CourtLight(gl,p);
    this.marks=new FloorMarks(gl,p);
    const stone=bindStone(gl,p);
    this.ready=Promise.allSettled([stone,this.candi,this.sky,this.landscapes,this.relics].map(image=>image.decode()));
    this.action=new ActionLight();
    this.lights=new Float32Array(32);
    this.nearestFires=[];
    this.fireDistances=new Float32Array(8);
    this.flameFlow={};
    this.mesh=new Mesh();
    this.batches=new Map();
    this.projected=new Map();
    this.hiddenHero=new Map();
    this.outline=[];
    this.translucent=new Map();
    this.actors=[];
    this.plinths=new SurfaceLayer(gl,plinth);
    this.stains=new SurfaceLayer(gl,bloodStain);
    this.storage=new Float32Array(8192);
    this.offsets=new WeakMap();
    this.vao=gl.getExtension('OES_vertex_array_object');
    this.layouts=new WeakMap();
    this.haloVertices=[];
    this.fireVertices=[];
    this.chunks=new Map();this.dynamic=gl.createBuffer();this.atlases=new WeakMap();
  }
  drawBuffer(buffer,count,first=0) {
    if(!count)return;
    const gl=this.gl;
    if(this.bound!==buffer){
      this.bound=buffer;
      let layout=this.layouts.get(buffer);
      if(layout)this.vao.bindVertexArrayOES(layout);
      else {
        if(this.vao){
          layout=this.vao.createVertexArrayOES();
          this.vao.bindVertexArrayOES(layout);
          this.layouts.set(buffer,layout);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        for(let i=0;i<this.attrs.length;i++) {
          const a=this.attrs[i];
          gl.enableVertexAttribArray(a);
          gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12);
        }
      }
    }
    gl.drawArrays(gl.TRIANGLES,first,count);
  }
  // Camera-facing planes use the original foot pivots and the world's depth buffer.
  addCharacter(mesh, batches, a, id, time, hero=false) {
    const state = a.dead ? 'dead' : a.hurtT>0 ? 'hurt' : a.state==='wind' ? 'attack' : a.anim || 'idle';
    const frame = a.state==='wind' ? 0 : a.dead ? Math.min(7,Math.floor((a.deadT||0)/5)) : a.frame || 0;
    const face = {x:a.faceX ?? 1,y:a.faceY ?? 0};
    const giant=id==='kumbookarno';
    const pose = giant ? giantPose(a,time) : paintedFrame(id,state,frame,face.x<0,face,null,a);
    if (!pose) { actor(mesh,a,id,time,hero); return; }
    const altitude=a.leapHeight||0;
    this.contact(a.x,a.y,.035,giant?2.55:a.isBoss?1.32:hero?.93:.72,.78/(1+altitude));
    const collapse=a.dead && !pose.motion ? Math.min(1,(a.deadT||0)/35) : 0;
    const scale = giant ? 1 : a.isBoss ? 1.18 : 1;
    const {sheet,sourceX,sourceY,sw,sh,dw,dh,pivot,pivotX,mirror,bob} = pose;
    let batch=batches.get(sheet);
    if(!batch) { batch=[];batches.set(sheet,batch); }
    // Project the same pose onto the floor. Blend lights continuously across
    // the room so the shadow never flips at the midpoint between two fires.
    let shadow,dx=-.17,dz=-.31;
    if(!this.simple && !a.dead && (hero || a.isBoss || a.type)){
      shadow=this.projected.get(sheet);
      if(!shadow){shadow=[];this.projected.set(sheet,shadow);}
      for(let k=0;k<this.lights.length;k+=4) {
        const x=a.x-this.lights[k],z=a.y-this.lights[k+2];
        const strength=this.lights[k+3]*2.2/(1+x*x+z*z);
        dx+=x*strength;dz+=z*strength;
      }
      const limit=Math.max(1,Math.hypot(dx,dz)/.87);
      dx/=limit;dz/=limit;
    }
    const ash=a.dead && !this.simple && !this.steady && a.deadT>13;
    const edge=ash?2+(a.deadT-13)/22*(giant?1.5:1):this.simple||a.dead?0:hero?-1:a.isBoss?-2:0;
    if(hero && !a.dead)this.hiddenHero.set(sheet,this.outline);
    const tint=a.dead?[.51,.43,.43]:a.hurtT>0 ? [1.32,.82,.80] : giant && a.healsUsed?[1.20+.07*a.healsUsed,.80,.75]:a.enraged?[1.28,.87,.81]:id==='banaspati'?[1.55,1.32,1.08]:[1,1,1];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      let lateral=((u-pivotX)*dw+(pose.lean||0)*(pivot-v))*scale/20*(mirror?-1:1);
      let elevation=((pivot-v)*dh-bob)*scale/13*(1-collapse*.84)+.04-collapse*.39;
      // Rotate about the ball centre in projected space. Keep the contact
      // shadow on the floor and the wall depth test in world coordinates.
      if(pose.spin){
        const x=lateral*20,y=(v-.5)*dh;
        const cs=Math.cos(pose.spin),sn=Math.sin(pose.spin);
        lateral=(x*cs-y*sn)/20;
        elevation=((pivot-.5)*dh-x*sn-y*cs)/13+.04;
      }
      const texX=(sourceX+.5+u*(sw-1))/sheet.width;
      const texY=(sourceY+.5+v*(sh-1))/sheet.height;
      batch.push(a.x+lateral,elevation,a.y-lateral,texX,texY,edge,...tint,-1);
      if(hero && !a.dead)this.outline.push(a.x+lateral,elevation,a.y-lateral,texX,texY,a.game?.giantStage?1:0,1,1,1,-7);
      if(shadow){
        const opacity=(.36+.18*v)/(1+.45*altitude);
        shadow.push(a.x+lateral+dx*elevation,.021,a.y-lateral+dz*elevation,texX,texY,0,opacity,0,0,-5);
      }
    }
  }
  contact(x,z,base,radius,strength) {
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
      this.shadows.push(x+radius*u,base,z+radius*v,u,v,0,strength,0,0,-4);
    }
  }

  drawMonument(a) {
    // Test in projected space. A doorway can hide a monster quite far
    // behind it on the diagonal, even when the player is elsewhere.
    let fade=0;
    for(const actor of this.actors) {
      const dx=a.x-actor.x, dz=a.y-actor.y;
      const front=(dx+dz)*5;
      if(front<-.5 || front>a.size+10)continue;
      const overlap=a.size*.42+(actor.isBoss?16:7)-Math.abs(dx-dz)*10;
      fade=Math.max(fade,Math.min(.86,overlap*.10,(a.size+10-front)*.1));
    }
    const regional=a.slot==null && this.realm>=0 && this.relics.naturalWidth;
    if(a.forest && (!regional || !this.relics.complete))return 0;
    const court=this.courtLight;
    const carved=a.kind===0 && court.contains(a.x,a.y) && court.statues?.naturalWidth;
    const sheet=a.sheet || (carved?court.statues:regional?this.relics:a.slot!=null?propsSheet:this.candi);
    const variant=a.kind===2?0:a.kind===0?1:a.kind===1?2:3;
    const box=a.box || (carved?court.statueBox:regional?frames[12+this.realm][variant]:null);
    if(!sheet?.naturalWidth)return 0;
    const groups=fade>0?this.translucent:this.batches;
    let batch=groups.get(sheet);
    if(!batch){batch=[];groups.set(sheet,batch);}
    const col=a.kind%2, row=Math.floor(a.kind/2);
    if(a.forest && a.kind===0){
      // Trunk behind the wall, canopy shade on the stones in front of it.
      this.contact(a.x+.66,a.y+.66,.818,a.size*.037,.47);
      this.contact(a.x+1.35,a.y+1.35,.025,a.size*.05,.25);
    }else this.contact(a.x,a.y,a.base+.095,a.size*(box?.[2]/box?.[3]||1)*.039,.65);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
      const side=(u-.5)*a.size/20*(box?box[2]/box[3]:1)*(a.width||1);
      const elevation=(.97-v)*a.size/13+a.base;
      const tx=box?(box[0]+.5+(a.mirror?1-u:u)*(box[2]-1))/sheet.width:a.slot!=null?(a.slot+.01+u*.98)/6:(col+.005+u*.99)/2;
      const ty=box?(box[1]+.5+v*(box[3]-1))/sheet.height:a.slot!=null?(.01+v*.98)/4:(row+.005+v*.99)/2;
      const tone=a.tone||1;
      batch.push(a.x+side,elevation,a.y-side,tx,ty,fade,.89*tone,.91*tone,.94*tone,-1);
    }
    return fade;
  }

  // Stage all dynamic ranges together, including separate materials.
  // Overwriting the same GPU buffer between individual atlas draws forces
  // drivers to allocate or wait for every preceding draw to finish.
  uploadFrame() {
    const gl=this.gl;
    let used=0;
    const append=vertices=>{
      if(!vertices.length)return;
      const end=used+vertices.length;
      if(end>this.storage.length){
        const next=new Float32Array(2**Math.ceil(Math.log2(end)));
        next.set(this.storage);
        this.storage=next;
      }
      this.offsets.set(vertices,used/10);
      this.storage.set(vertices,used);
      used=end;
    };
    append(this.mesh.data);
    append(this.shadows);
    for(const pool of [this.projected,this.batches,this.translucent,this.hiddenHero]){
      for(const vertices of pool.values())append(vertices);
    }
    append(this.fireVertices);
    append(this.haloVertices);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.dynamic);
    gl.bufferData(gl.ARRAY_BUFFER,this.storage.subarray(0,used),gl.STREAM_DRAW);
  }
  stream(vertices) {
    if(vertices.length)this.drawBuffer(this.dynamic,vertices.length/10,this.offsets.get(vertices));
  }
  drawCharacters(batches) {
    const gl=this.gl;
    for(const [sheet,vertices] of batches) {
      // Dimensions arrive before the image finishes loading. Never cache an
      // incomplete WebGL texture as the permanent atlas for this sheet.
      if(!vertices.length || sheet.complete===false)continue;
      let texture=this.atlases.get(sheet);
      if(!texture) {
        texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
        this.atlases.set(sheet,texture);
      } else gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.uniform2f(this.uniform.texel,1/sheet.width,1/sheet.height);
      this.stream(vertices);
    }
  }
  render(ctx,f,cam,hero,time,scene={},stations=[]) {
    const gl=this.gl;
    if(gl.isContextLost())return false;
    if(this.floor!==f) {
      for(const c of this.chunks.values()){
        const layout=this.layouts.get(c.buffer);
        if(layout)this.vao.deleteVertexArrayOES(layout);
        gl.deleteBuffer(c.buffer);
      }
      this.courtLight.enter(f,scene);
      this.chunks.clear();this.floor=f;this.realm=realms.indexOf(f.biome?.id);
    }
    const settings=scene.app?.data.settings || {};
    this.simple=settings.lowQuality;
    this.courtLight.bind(cam,time,settings);
    const lightOwner=scene.watching||hero;
    this.action.collect(scene,lightOwner,settings,time);
    gl.uniform4fv(this.uniform.actionPosition,this.action.positions);
    gl.uniform3fv(this.uniform.actionColor,this.action.colors);
    const biomeId=f.biome?.id;
    const baseAtmo=BIOME_ATMO[biomeId]||[0.085,0.072,0.068,0.22];
    const drift=settings.reducedMotion?0:time*.32;
    const beam=settings.lowQuality || !biomeId ? 0 : 1-this.courtLight.weight;
    gl.uniform4f(this.uniform.skyBeam,baseAtmo[0]*2.3*beam,baseAtmo[1]*2.3*beam,
      baseAtmo[2]*2.3*beam,beam>0?1+drift:0);
    const boss=this.courtLight.lord;
    const bossPhase=boss&&!boss.dead?(boss.phase||1):0;
    const cw=this.courtLight.weight||0;
    let ar=baseAtmo[0],ag=baseAtmo[1],ab=baseAtmo[2],ad=baseAtmo[3];
    if(cw>0&&this.courtLight.info){
      const sky=this.courtLight.info.sky;
      const drama=bossPhase>=2?0.22:0.16;
      ar=ar+(sky[0]*drama-ar)*cw;
      ag=ag+(sky[1]*drama-ag)*cw;
      ab=ab+(sky[2]*drama-ab)*cw;
      ad=Math.min(0.45,ad+cw*(bossPhase>=2?0.12:0.06));
    }
    if(settings.lowQuality)ad*=0.5;
    gl.uniform4f(this.uniform.atmo,ar,ag,ab,ad);
    const zoom=cam.zoom||1;
    const resolution=settings.lowQuality ? 1 : (scene.app?.worldScale || 2);
    if(this.canvas.width!==W*resolution) {
      this.canvas.width=W*resolution;
      this.canvas.height=H*resolution;
    }
    gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    this.marks.bind(scene,resolution);
    gl.uniform4f(this.uniform.camera,cam.x,cam.y,zoom,0);
    gl.uniform2f(this.uniform.shake,cam.shakeX||0,cam.shakeY||0);
    const lampPulse=settings.reducedMotion?1:1+Math.sin(time*3.1)*.045;
    gl.uniform4f(this.uniform.lamp,lightOwner.x,1.4,lightOwner.y,(1+(scene.pelita||0)*.12)*lampPulse);
    const flames=f.torches||[];
    // Only eight lamps fit the shader. Ignore zero-gain sources and
    // keep a bounded shortlist instead of sorting the entire floor.
    const closest=this.nearestFires,distances=this.fireDistances;
    closest.length=0;
    for(const torch of flames){
      const d=(torch.x-lightOwner.x)**2+(torch.y-lightOwner.y)**2;
      if(d>=225 || (closest.length===8 && d>=distances[7]))continue;
      let slot=Math.min(7,closest.length);
      while(slot>0 && d<distances[slot-1]){
        distances[slot]=distances[slot-1];
        closest[slot]=closest[slot-1];
        slot--;
      }
      closest[slot]=torch;
      distances[slot]=d;
    }
    const lights=this.lights;lights.fill(0);
    const fireTime=settings.reducedMotion ? 0 : time;
    const flow=this.flameFlow;
    const torchPower=1-.58*this.courtLight.weight;
    for(let i=0;i<closest.length;i++){
      const t=closest[i];
      const gain=torchPower*Math.min(1,(225-distances[i])/100);
      flameResponse(scene,this.courtLight.lord,t.x+.5,t.y+.5,settings.reducedMotion,flow);
      lights[i*4]=t.x+.5+flow.lean*.48;
      lights[i*4+1]=1.75*flow.power;
      lights[i*4+2]=t.y+.5-flow.lean*.48;
      lights[i*4+3]=gain*flow.power*torchPulse(fireTime,t.x*2.371+t.y*5.183);
    }
    gl.uniform4fv(this.uniform.fires,lights);
    this.steady=!!settings.reducedMotion;
    this.hiddenHero.clear();this.outline.length=0;
    const batches=this.batches;
    for(const pool of [batches,this.projected])for(const [sheet,vertices] of pool) {
      if(!vertices.length)pool.delete(sheet);
      else vertices.length=0;
    }
    for(const [sheet,vertices] of this.translucent){
      if(!vertices.length)this.translucent.delete(sheet);
      else vertices.length=0;
    }
    this.actors.length=0;
    this.actors.push(lightOwner);
    this.shadows.length=0;
    const radius=Math.ceil(28/zoom)+5;
    const near=(x,z)=>Math.abs(x-z-cam.x+cam.y)*10*zoom<W/2+65 &&
      Math.abs(x+z-cam.x-cam.y)*5*zoom<H/2+110;
    for(const e of scene.enemies||[])if(!e.dead && near(e.x,e.y))this.actors.push(e);
    if(biomeId==='hutan_larangan'){
      for(const a of scene.allies||[])if(!a.dead && near(a.x,a.y))this.actors.push(a);
    }
    // Undo camera shake and zoom in the same basis as the vertex shader.
    // One logical pixel of padding covers float rounding and antialiasing.
    const cx=(cam.x-cam.y)*10-(cam.shakeX||0)/zoom;
    const cy=(cam.x+cam.y)*5-(cam.shakeY||0)/zoom;
    const dx=(W/2+1)/zoom,dy=(H/2+1)/zoom;
    if(f.biome)batchBiomeDetails(this.projected,f,cam,time,settings,hero);
    for(let z=Math.max(0,Math.floor((cam.y-radius)/8)*8);z<Math.min(f.h,cam.y+radius);z+=8)
      for(let x=Math.max(0,Math.floor((cam.x-radius)/8)*8);x<Math.min(f.w,cam.x+radius);x+=8) {
        if(Math.abs(x-z-cam.x+cam.y)>W/(20*zoom)+9 ||
           Math.abs(x+z+8-cam.x-cam.y)>H/(10*zoom)+17)continue;
        const key=z*f.w+x;
        let chunk=this.chunks.get(key);
        const revision=f.chunkRevisions?.get(key);
        if(chunk && chunk.revision!==revision){
          const layout=this.layouts.get(chunk.buffer);
          if(layout)this.vao.deleteVertexArrayOES(layout);
          gl.deleteBuffer(chunk.buffer);
          chunk=null;
        }
        if(!chunk) {
          const m=new Mesh();
          for(let j=z;j<Math.min(z+8,f.h);j++)for(let i=x;i<Math.min(x+8,f.w);i++) buildTile(m,f,i,j);
          for(const prop of f.props||[]) {
            if(prop.x<x || prop.x>=x+8 || prop.y<z || prop.y>=z+8)continue;
            const cx=prop.x+.5,cz=prop.y+.5;
            if(prop.kind==='bones')continue;
            if(prop.kind==='rubble'){
              m.tier(cx-.1,0,cz+.06,.20,.13,.12,.085,.17,0x665f51,5);
              m.tier(cx+.14,0,cz-.1,.14,.10,.07,.06,.10,0x797164,5);
              continue;
            }
            // On this atlas the standard pillar slot contains the full banyan.
            // A blocking stone post gets the smaller guardian carving instead.
            if(biomeId==='hutan_larangan' && prop.kind==='pillar'){
              m.monuments.push({x:cx,y:cz,kind:1,size:25,base:.04});
              continue;
            }
            const kind=prop.kind==='pillar'?0:prop.kind==='banner'?1:3;
            const slot=prop.kind==='chest'?1:prop.kind==='urn'?2:null;
            const size=kind===0?34:kind===1?23:15;
            m.monuments.push({x:prop.x+.5,y:prop.y+.5,kind,slot,size,base:.04});
          }
          const terrain=new Float32Array(m.data);
          chunk={revision,buffer:gl.createBuffer(),count:terrain.length/10,monuments:m.monuments,
                 bounds:terrainBounds(terrain)};
          gl.bindBuffer(gl.ARRAY_BUFFER,chunk.buffer);gl.bufferData(gl.ARRAY_BUFFER,terrain,gl.STATIC_DRAW);this.chunks.set(key,chunk);
        }
        const b=chunk.bounds;
        let start=0,end=b.length;
        while(start<end && outside(b,start,cx-dx,cy-dy,cx+dx,cy+dy))start+=4;
        while(start<end && outside(b,end-4,cx-dx,cy-dy,cx+dx,cy+dy))end-=4;
        if(start<end){
          const first=start*RUN/4;
          this.drawBuffer(chunk.buffer,Math.min(end*RUN/4,chunk.count)-first,first);
        }
        for(const a of chunk.monuments)if(near(a.x,a.y))this.drawMonument(a);
      }
    const m=this.mesh;m.data.length=0;
    if(f.stairs && near(f.stairs.x,f.stairs.y)) {
      const x=f.stairs.x+.5,y=f.stairs.y+.5;
      if(this.candi.naturalWidth) {
        this.drawMonument({x,y,kind:2,size:51,base:.04});
        m.tier(x,.015,y,.85,.85,.84,.84,.05,0xf1a54d,16,.82);
        m.tier(x,.066,y,.76,.76,.76,.76,.015,0x3c2928,16);
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4+fireTime*.37;
          m.tier(x+.59*Math.cos(a),.09,y+.59*Math.sin(a),.071,.071,.012,.012,.08,0xffcd78,4,1);
        }
      } else gateway(m,x,y);
    }
    const halos=this.haloVertices;halos.length=0;
    if(f.stairs && near(f.stairs.x,f.stairs.y) && !settings.lowQuality) {
      const sp=settings.reducedMotion?.56:.52+.1*Math.sin(time*2.4);
      fireHalo(halos,f.stairs.x+.5,f.stairs.y+.5,sp,.55,[.98,.76,.34]);
    }
    let activeEnemies=0;
    for(const e of scene.enemies||[]) {
      if(e.dead || !near(e.x,e.y))continue;
      activeEnemies++;
      if(settings.lowQuality)continue;
      if(e.type==='banaspati')fireHalo(halos,e.x,e.y,1.2*torchPulse(fireTime,e.x),1.08);
      if(e.type==='hantu_jeruk_purut')fireHalo(halos,e.x,e.y,.52,1.25);
      if(e.isBoss && (e.phase>=2 || e.enraged) && !settings.reducedMotion) {
        const bp=.68+.22*Math.sin(time*(3.2+(e.phase||2)));
        fireHalo(halos,e.x,e.y,bp,1.18,this.courtLight.info?.fire||[1,.48,.22]);
      }
    }
    const beforePlinths=m.data.length/10;
    this.plinths.begin();
    const fire=this.fireVertices;fire.length=0;
    for(const t of flames)if(near(t.x,t.y)) {
      const first=fire.length;
      const x=t.x+.5,z=t.y+.5;
      const court=this.courtLight;
      const sculpted=court.contains(x,z) && court.bowls?.naturalWidth;
      let lip=1.43,fade=0;
      if(sculpted){
        const base=f.tiles[t.y*f.w+t.x]===2?.76:.02;
        const size=26;
        fade=this.drawMonument({x,y:z,base,size,sheet:court.bowls,box:court.bowlBox});
        lip=base+size*.91/13;
      } else {
        this.plinths.add(x,z);
      }
      const {lean:gust,power}=flameResponse(scene,court.lord,x,z,settings.reducedMotion,flow);
      const seed=t.x*2.371+t.y*5.183, pulse=torchPulse(fireTime,seed)*power;

      const heat=1-fade*.92;
      flame(fire,x,z,lip,.73,1.59*pulse,fireTime,seed,heat,gust);
      if(!settings.lowQuality) {
        const lean=gust+.19*Math.sin(fireTime*3.3+seed);
        flame(fire,x+.09,z-.09,lip+.01,.35,1.28*pulse,fireTime*1.21,seed+3,.86*heat,.23+lean);
        flame(fire,x-.12,z+.12,lip+.01,.32,1.09*power*power/pulse,fireTime*.86,seed+6,.79*heat,-.22+lean);
      }
      if(this.courtLight.weight>0)for(let i=first+5;i<fire.length;i+=10)fire[i]=1;
      if(!settings.lowQuality)fireHalo(halos,x+gust*.41,z-gust*.41,pulse*heat,lip+.49*power,this.courtLight.weight>.5?this.courtLight.info.fire:null);
    }
    if(scene.tirta && near(scene.tirta.x,scene.tirta.y)){
      const {x,y}=scene.tirta, image=tirtaArt();
      if(image){
        const width=image.width/2;
        this.drawMonument({x,y,base:.04,kind:0,size:24,sheet:image,
          box:[scene.tirtaSpent?width:0,0,width,image.height]});
      }else shrine(m,x,y,.8);
      if(!scene.tirtaSpent && !settings.reducedMotion)fireHalo(halos,x,y,.45,.65,[.28,.81,.66]);
    }
    for(const e of scene.enemies||[])if(near(e.x,e.y)&&(!e.dead||e.deadT<35))this.addCharacter(m,batches,e,e.type,time);
    for(const group of [scene.allies,scene.decoys,stations]){
      if(!group)continue;
      for(const a of group)if(near(a.x,a.y))this.addCharacter(m,batches,a,a.art||a.kind||a.id,time);
    }
    for(const drop of scene.pickups||[])if(!drop.dead&&near(drop.x,drop.y)) {
      if(batchReward(batches,drop,settings.reducedMotion)){
        const color=parseInt(drop.color.slice(1),16);
        if(drop.kind==='item')itemSeal(m,drop,color,fireTime);
        if(!settings.reducedMotion && drop.kind!=='gold')
          fireHalo(halos,drop.x,drop.y,drop.kind==='item'?.56:.28,.39,rgb(color));
      }else treasure(m,drop,settings.reducedMotion ? 0 : time);
    }

    const beforeStains=m.data.length/10;
    this.stains.begin(settings.lowQuality);
    for(const stain of scene.fx?.decals || []) {
      if(near(stain.x,stain.y))this.stains.add(stain.x,stain.y,stain.r,stain.seed);
    }
    for(const shot of scene.projectiles||[]) {
      if(!shot.dead && near(shot.x,shot.y))missile(m,shot,settings.lowQuality || settings.reducedMotion);
    }
    for(const zone of scene.zones||[])groundSpell(m,zone,settings.reducedMotion?0:time,settings.lowQuality);
    for(const effect of scene.combatVfx?.events || []) {
      if(!near(effect.x,effect.y))continue;
      if(effect.kind==='cone')fireFan(fire,effect,settings.lowQuality||settings.reducedMotion,settings.reducedMotion,halos);
      else if(!settings.reducedMotion)spellVolume(m,effect,settings.lowQuality);
    }
    this.addCharacter(m,batches,hero,scene.char?.cls||'satria',time,true);
    batchSorcery(this.translucent,scene);
    if(!settings.reducedMotion)this.action.halos(halos);
    this.uploadFrame();
    // Keep the opaque depth order, including coincident surfaces.
    this.drawBuffer(this.dynamic,beforePlinths);
    this.plinths.draw(this);
    this.drawBuffer(this.dynamic,beforeStains-beforePlinths,beforePlinths);
    this.stains.draw(this);
    this.drawBuffer(this.dynamic,m.data.length/10-beforeStains,beforeStains);
    if(this.shadows.length || this.projected.size) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.stream(this.shadows);
      this.drawCharacters(this.projected);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    this.drawCharacters(batches);
    if(fire.length || this.translucent.size) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.drawCharacters(this.translucent);
      this.stream(fire);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if(halos.length) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.stream(halos);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if(this.outline.length) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      // Repaint the entire local silhouette when the giant overlaps it.
      // Equal foot depths can otherwise leave a seam through the hero.
      const giant=scene.giantStage?.actor;
      const cover=giant && Math.abs((giant.x-hero.x)-(giant.y-hero.y))<5.1 &&
        giant.x+giant.y>=hero.x+hero.y-3.2;
      gl.depthFunc(cover?gl.ALWAYS:gl.GREATER);
      this.drawCharacters(this.hiddenHero);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if(this.realm>=0 && this.landscapes.naturalWidth) {
      const w=this.landscapes.width/2,h=this.landscapes.height/2;
      ctx.drawImage(this.landscapes,(this.realm%2)*w+2,Math.floor(this.realm/2)*h+2,w-4,h-4,
        -24-Math.sin(cam.x*.04)*20,-24-Math.sin(cam.y*.04)*20,W+48,H+48);
    } else if(this.sky.naturalWidth)ctx.drawImage(this.sky,-24-Math.sin(cam.x*.04)*20,-24-Math.sin(cam.y*.04)*20,W+48,H+48);
    // Cool distant scenery recedes behind the firelit playable plane.
    ctx.fillStyle='rgba(4,10,22,.46)';
    ctx.fillRect(0,0,W,H);
    this.courtLight.backdrop(ctx,cam);
    ctx.drawImage(this.canvas,0,0,W,H);
    brazierAir(ctx,closest,cam,time,settings);
    weather(ctx,this.courtLight.weight>.5?this.courtLight.info.weather:this.realm,cam,time,settings,{
      biomeId,
      bossPhase,
      bossWeight:cw,
    });
    if(!settings.lowQuality) {
      const combatHeat=Math.min(1,activeEnemies*.18+(cw>.3?.4:0));
      const lowHp=lightOwner.maxHp?Math.max(0,Math.min(1,1-(lightOwner.hp||0)/(lightOwner.maxHp*.42))):0;
      drawCinematicGrade(ctx,[ar,ag,ab],combatHeat,bossPhase,lowHp,time,!!settings.reducedMotion);
    }
    return true;
  }
}
let renderer;
export function templeRenderer() {
  if(renderer!==undefined)return renderer;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false});
  if(!gl || typeof gl.getShaderParameter!=='function')return renderer=null;
  renderer=new TempleRenderer(canvas,gl);
  canvas.addEventListener('webglcontextrestored',()=>{renderer=undefined;});
  return renderer;
}
