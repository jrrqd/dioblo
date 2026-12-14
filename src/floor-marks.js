// A dynamic decal, drawn by exactly the same painter as the Canvas renderer.
// Sample it only on walkable masonry, ahead of shadows, actors and particles.
import {visibleVents,extent} from './hazard-art.js';
import { W, H } from './config.js';

export const markShader=`
uniform sampler2D marks;
uniform vec2 screenUV;
vec3 floorMarks(vec3 base) {
  vec2 uv=gl_FragCoord.xy*screenUV;
  vec4 mark=texture2D(marks,vec2(uv.x,1.-uv.y));
  return mix(base,mark.rgb,mark.a);
}`;

// Bound circular melee and targeted warnings only. Unfamiliar shapes,
// lanes and compound boss patterns always use the full painter.
function circleBounds(scene,scale) {
  const cam=scene.cam;
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const h of scene.visibleVents){
    const r=extent*cam.zoom+4,p=h.screen;
    left=Math.min(left,p.x-r);right=Math.max(right,p.x+r);
    top=Math.min(top,p.y-r*.5);bottom=Math.max(bottom,p.y+r*.5);
  }
  for(const e of scene.enemies){
    if(!showMark(e))continue;
    const c=e.cast,atk=e.def?.attack;
    if(c ? !c.online : !atk || atk.type==='ranged')return null;
    const radius=c?c.radius:atk.range+.6;
    // Include the countdown ring, stroke, cap and one texel of filtering.
    const half=Math.max(.72,radius)*Math.SQRT2*10*cam.zoom;
    const p=cam.project(c?.x??e.x,c?.y??e.y);
    left=Math.min(left,p.x-half-8);right=Math.max(right,p.x+half+8);
    top=Math.min(top,p.y-half*.5-8);bottom=Math.max(bottom,p.y+half*.5+8);
  }
  if(!Number.isFinite(left))return null;
  return {left:Math.floor(left*scale),top:Math.floor(top*scale),
    right:Math.ceil(right*scale),bottom:Math.ceil(bottom*scale)};
}

function painter(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}

export class FloorMarks {
  constructor(gl,program){
    this.gl=gl;
    this.screen=gl.getUniformLocation(program,'screenUV');
    gl.activeTexture(gl.TEXTURE3);
    this.texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program,'marks'),3);
    gl.activeTexture(gl.TEXTURE0);
  }
  bind(scene,resolution){
    const gl=this.gl;
    if(!scene.drawTelegraphs || (!visibleVents(scene).length && !scene.enemies.some(showMark))){
      gl.uniform2f(this.screen,0,0);
      return;
    }
    const scale=Math.min(2,resolution);
    const resize=this.scale!==scale;
    if(resize){
      this.scale=scale;
      this.full=painter(W*scale,H*scale);
      this.full.scale(scale,scale);
      this.patches=[6,4,2].map(divisor=>{
        const patch=painter(Math.ceil(W*scale/divisor),Math.ceil(H*scale/divisor));
        patch.globalCompositeOperation='copy';
        return patch;
      });
      this.previous=null;
    }
    // Use the smallest reusable upload that fits. A single vent usually
    // needs only 1/36 of the texture, even during movement. The patch
    // must contain BOTH frames so it also erases any previous position.
    // Pixel-aligned offsets preserve the original projection and UVs.
    const next=circleBounds(scene,scale),old=this.previous;
    let ctx=this.full,x=0,y=0;
    if(old && next){
      const left=Math.min(old.left,next.left),top=Math.min(old.top,next.top);
      const w=Math.max(old.right,next.right)-left,h=Math.max(old.bottom,next.bottom)-top;
      for(const patch of this.patches){
        const {width,height}=patch.canvas;
        if(w>width || h>height)continue;
        ctx=patch;
        x=Math.max(0,Math.min(left,this.full.canvas.width-width));
        y=Math.max(0,Math.min(top,this.full.canvas.height-height));
        break;
      }
    }
    this.previous=next;
    // Preserve even subpixel winding/rotation by keeping the painter at
    // the full canvas origin. Copy integer pixels without resampling.
    this.full.clearRect(0,0,W,H);
    scene.drawTelegraphs(this.full);
    if(ctx!==this.full)ctx.drawImage(this.full.canvas,-x,-y);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    if(resize)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
    else gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,ctx.canvas);
    gl.uniform2f(this.screen,1/gl.drawingBufferWidth,1/gl.drawingBufferHeight);
    gl.activeTexture(gl.TEXTURE0);
  }
}

export function showMark(e){
  if(e.dead)return false;
  if(e.state==='wind')return true;
  if(e.state==='charge')return e.type==='kumbookarno'||!!(e.cast?.boss || (e.cast?.width && !e.cast.hit));
  return !!e.cast?.boss && e.state==='attack' && e.animT<12;
}
