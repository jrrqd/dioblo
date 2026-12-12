// Kraton scenery is aligned to the same isometric camera as the attendants.
// The visual layer has no input, interaction state or random simulation work.
import { W, H, TILE_W, TILE_H, WALL_H } from './config.js';
import { environment } from './painted.js';
import { drawFloor, drawWall } from './gfx.js';
import { painting } from './scenes/menu-art.js';

const projected={};
let atmosphere;
function bakeAir(){
  // Two vanishing shafts with broken canopy edges, one amber aura and
  // scattered frangipani petals. These are shared by both rendering paths.
  const atlas=document.createElement('canvas');
  atlas.width=384;atlas.height=256;
  const g=atlas.getContext('2d');
  for(let n=0;n<2;n++){
    const color=n?'#ffd39c':'#b8eee8';
    const light=g.createLinearGradient(0,0,0,250);
    light.addColorStop(0,color+'67');light.addColorStop(.52,color+'3a');light.addColorStop(1,color+'00');
    g.fillStyle=light;
    for(let i=0;i<54;i++){
      const x=12+n*144+i;
      g.globalAlpha=Math.sin(i*Math.PI/54)*(.26+.08*Math.cos(i*.93)+.11*Math.sin(i*.35));
      g.beginPath();g.moveTo(x,0);g.lineTo(x+2.3,0);
      g.lineTo(x+32+i*.78+3.7,250);g.lineTo(x+32+i*.78,250);g.fill();
    }
  }
  g.globalAlpha=1;
  const glow=g.createRadialGradient(336,48,0,336,48,48);
  glow.addColorStop(0,'#ffebadbb');glow.addColorStop(.42,'#ffa23a55');glow.addColorStop(1,'#ff994100');
  g.fillStyle=glow;g.fillRect(288,0,96,96);
  for(let i=0;i<4;i++){
    g.fillStyle=i%2?'#ffdcaa':'#f4efc3';
    g.beginPath();g.ellipse(300+i*24,110,9,3.4,i*.7,0,Math.PI*2);g.fill();
  }
  return atlas;
}

function halo(ctx,atlas,x,y,r,alpha){
  ctx.globalAlpha=alpha;
  ctx.drawImage(atlas,288,0,96,96,x-r,y-r*.5,2*r,r);
}

export function kratonAir(ctx,scene,near){
  const {cam,hub}=scene;
  const settings=scene.app.data.settings;
  const steady=settings.reducedMotion;
  const simple=settings.lowQuality || scene.app.worldScale===1;
  const t=steady?0:scene.t;
  const atlas=atmosphere ||= bakeAir();
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.globalCompositeOperation='lighter';
  if(!simple){
    // Bounds stay in world space as the player approaches the northern wall.
    for(let i=0;i<3;i++){
      const x=174*i+50-(cam.x-cam.y)*9+Math.sin(t*.29+i*2)*5;
      if(x< -138 || x>W)continue;
      ctx.globalAlpha=.66+.08*Math.sin(t*.45+i);
      ctx.drawImage(atlas,i%2*144,0,144,250,x,0,138,255);
    }
    // Soft coals at the rim of the courtyard emphasize the cooler sky.
    for(const torch of hub.torches){
      const p=cam.project(torch.x+.5,torch.y+.5,projected);
      if(p.x< -32 || p.x>W+32 || p.y<0 || p.y>H+54)continue;
      halo(ctx,atlas,p.x,p.y-18,26,.21+.04*Math.cos(t*3+torch.x));
    }
  }
  const gate=cam.project(hub.arch.x,hub.arch.y,projected);
  const active=near===hub.arch && !scene.panel;
  halo(ctx,atlas,gate.x,gate.y-5,active?32:26,(active ? .64 : .47)+.095*Math.sin(t*1.9));
  // The active station gets a warm pool under the feet. Labels are painted
  // later, outside this additive pass, and remain the sole text affordance.
  if(near && !active && !scene.panel){
    const p=cam.project(near.x,near.y,projected);
    halo(ctx,atlas,p.x,p.y-1,22,.37+.065*Math.sin(t*2.5));
  }
  if(!simple && !steady){
    const count=scene.app.interface?.touchLayout?12:22;
    for(let i=0;i<count;i++){
      const depth=.55+(i%4)*.125;
      const phase=t*(.57+i%3*.13)+i*7;
      const u=i*197+depth*(t*7-(cam.x-cam.y)*9)+Math.sin(phase)*5;
      const v=i*83+depth*(t*9-(cam.x+cam.y)*5)+Math.cos(phase)*2;
      const x=((u%500)+500)%500-10,y=((v%300)+300)%300-15;
      ctx.globalAlpha=.23+.35*Math.sin(phase)**2;
      ctx.drawImage(atlas,288+Math.floor((phase*1.4)%4)*24,98,24,24,x,y,3.7*depth,3.7*depth);
    }
  }
  ctx.restore();
}

// Bake the low courtyard walls into the same layer as the floor. Keep
// the two end diamonds intact, shortening only the vertical span, so all
// seams line up and no attendant needs a hole cut in a wall to be visible.
const RISE=TILE_H;
function bakeYard(canvas,hub,w,h){
  const hw=TILE_W/2,hh=TILE_H/2;
  canvas.width=w*2;canvas.height=(h+WALL_H)*2;
  const g=canvas.getContext('2d');
  g.scale(2,2);
  const block=document.createElement('canvas');
  block.width=2*TILE_W;block.height=2*(TILE_H+WALL_H);
  const b=block.getContext('2d');
  b.scale(2,2);
  const stone='sumur_abadi';
  for(let y=0;y<hub.h;y++)for(let x=0;x<hub.w;x++){
    const u=(hub.h+x-y)*hw,v=(x+y+1)*hh+RISE;
    if(hub.tiles[y*hub.w+x]===1){
      drawFloor(g,'kadhaton_murni',x,y,u,v);
      continue;
    }
    // A deeper plinth at the very outside meets the ravine.
    if(x===hub.w-1 || y===hub.h-1){
      drawWall(g,stone,x,y,u,v+WALL_H-RISE);
      continue;
    }
    b.clearRect(0,0,TILE_W,TILE_H+WALL_H);
    drawWall(b,stone,x,y,hw,hh+WALL_H);
    g.drawImage(block,0,0,block.width,2*TILE_H,u-hw,v-hh-RISE,TILE_W,TILE_H);
    g.drawImage(block,0,2*WALL_H,block.width,2*TILE_H,u-hw,v-hh,TILE_W,TILE_H);
    // Thin brass cornice along exposed inner edges, like the carved
    // coping in the 3D view. Keep the two joined faces on the same line.
    const k=y*hub.w+x;
    g.strokeStyle='#ce9548c4';g.lineWidth=.68;
    g.beginPath();
    if(hub.tiles[k+hub.w]===1){g.moveTo(u-hw,v-RISE+2);g.lineTo(u,v-RISE+hh+2);}
    if(hub.tiles[k+1]===1){g.moveTo(u,v-RISE+hh+2);g.lineTo(u+hw,v-RISE+2);}
    g.stroke();
  }
}

// Canvas fallback: cache the static yard at twice game resolution.
// Refresh exactly once when the environment atlas replaces startup tiles.
export function drawKratonYard(ctx,scene){
  const {cam,hub}=scene;
  const sky=painting('painted/ravine.webp');
  if(sky)ctx.drawImage(sky,-24-Math.sin(cam.x*.04)*20,-24-Math.sin(cam.y*.04)*20,W+48,H+48);
  else{ctx.fillStyle='#102329';ctx.fillRect(0,0,W,H);}
  const hw=TILE_W/2,hh=TILE_H/2,w=(hub.w+hub.h)*hw,h=(hub.w+hub.h)*hh;
  if(!scene.yard || scene.yardSource!==environment){
    const canvas=scene.yard ||= document.createElement('canvas');
    bakeYard(canvas,hub,w,h);
    scene.yardSource=environment;
  }
  const origin=cam.project(0,0,projected);
  ctx.drawImage(scene.yard,origin.x-hub.h*hw,origin.y-RISE,w,h+WALL_H);
}

export function drawKratonGate(ctx,p){
  const art=painting('painted/candi.webp');
  if(art){
    const w=art.width/2,h=art.height/2;
    ctx.drawImage(art,1,h+1,w-2,h-2,p.x-25.5,p.y-49,51,51);
  }else{
    ctx.fillStyle='#211916';ctx.fillRect(p.x-11,p.y-28,22,28);
    ctx.strokeStyle='#946339';ctx.lineWidth=2;ctx.strokeRect(p.x-9,p.y-26,18,25);
    ctx.fillStyle='#c68039';ctx.fillRect(p.x-5,p.y-6,10,4);
  }
}
