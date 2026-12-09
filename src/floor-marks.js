// A dynamic decal, drawn by exactly the same painter as the Canvas renderer.
// Sample it only on walkable masonry, ahead of shadows, actors and particles.
import { W, H } from './config.js';

export const markShader=`
uniform sampler2D marks;
uniform vec2 screenUV;
vec3 floorMarks(vec3 base) {
  vec2 uv=gl_FragCoord.xy*screenUV;
  vec4 mark=texture2D(marks,vec2(uv.x,1.-uv.y));
  return mix(base,mark.rgb,mark.a);
}`;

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
    if(!scene.drawTelegraphs || !scene.enemies.some(showMark)){
      gl.uniform2f(this.screen,0,0);
      return;
    }
    const scale=Math.min(2,resolution);
    const resize=this.scale!==scale;
    if(resize){
      this.scale=scale;
      const canvas=document.createElement('canvas');
      canvas.width=W*scale;canvas.height=H*scale;
      this.ctx=canvas.getContext('2d');
      this.ctx.scale(scale,scale);
    }
    this.ctx.clearRect(0,0,W,H);
    scene.drawTelegraphs(this.ctx);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,this.texture);
    if(resize)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.ctx.canvas);
    else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,this.ctx.canvas);
    gl.uniform2f(this.screen,1/gl.drawingBufferWidth,1/gl.drawingBufferHeight);
    gl.activeTexture(gl.TEXTURE0);
  }
}

export function showMark(e){
  return !e.dead && (e.state==='wind' || e.cast?.boss &&
    (e.state==='charge' || e.state==='attack' && e.animT<12));
}
