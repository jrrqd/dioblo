// Static metalwork. Bake each assembly once at three times the logical resolution
// so panning the world never redraws the chased lines or grain.
const BRASS=[[0,'#352819'],[.13,'#e4c48c'],[.28,'#936f45'],[.48,'#503d31'],[.64,'#9d8860'],[.82,'#473423'],[1,'#b38c56']];
const STONE=[[0,'#383b38'],[.17,'#20262a'],[.58,'#10151a'],[.9,'#242222'],[1,'#0d1014']];
const cache=new Map();
let relief;
function loadRelief(){
  if(relief || typeof Image==='undefined')return;
  relief=new Image();
  relief.onload=()=>cache.clear();
  relief.src=new URL('../assets/ui/kraton-bronze.webp',import.meta.url).href;
}

function gradient(ctx,x,y,dx,dy,stops) {
  const result=ctx.createLinearGradient(x,y,x+dx,y+dy);
  for(const [at,color] of stops)result.addColorStop(at,color);
  return result;
}
function path(ctx,points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();
}
function etch(ctx,points,color,width=.6) {
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function medallion(ctx,x,y,size) {
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);
  ctx.fillStyle='#211b19';ctx.fillRect(-size,-size,size*2,size*2);
  ctx.strokeStyle='#dfb878';ctx.lineWidth=.6;ctx.strokeRect(-size,-size,size*2,size*2);
  ctx.fillStyle='#91afa3';ctx.fillRect(-size*.44,-size*.44,size*.88,size*.88);
  ctx.fillStyle='rgba(235,255,246,.72)';ctx.fillRect(-size*.32,-size*.32,size*.34,size*.34);
  ctx.restore();
}
function obsidian(ctx,outline,width,height) {
  path(ctx,outline);
  ctx.fillStyle=gradient(ctx,0,0,width*.16,height,STONE);ctx.fill();
  ctx.strokeStyle=gradient(ctx,0,0,width,height,BRASS);ctx.lineWidth=2.1;ctx.stroke();
  ctx.save();ctx.clip();
  // Recessed inner bevel shadow and crisp upper gold specular chamfer
  ctx.strokeStyle='rgba(3,5,7,.58)';ctx.lineWidth=3.2;path(ctx,outline);ctx.stroke();
  ctx.fillStyle='rgba(255,236,192,.14)';ctx.fillRect(0,0,width,2.2);
  if(relief?.naturalWidth){
    ctx.save();ctx.globalAlpha=.29;
    for(let y=0;y<height;y+=54)for(let x=0;x<width;x+=54)ctx.drawImage(relief,x,y,54,54);
    ctx.restore();
  }
  // Painted pores break up the large flat surface. A fixed sequence keeps
  // the texture identical across scenes and does not consume game RNG.
  let seed=3907;
  for(let i=0;i<width*height/15;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const x=seed/4294967296*width;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const y=seed/4294967296*height;
    ctx.fillStyle=i%3?'rgba(211,183,131,.09)':'rgba(0,0,0,.26)';
    ctx.fillRect(x,y,.42+i%3*.29,.44);
  }
  ctx.restore();
}
// Four almond-shaped leaves meet at the centre of a kawung motif.
function kawung(ctx,x,y,r) {
  ctx.strokeStyle='#8c7651';ctx.lineWidth=.6;
  ctx.beginPath();
  for(let i=0;i<4;i++) {
    const a=(i+.5)*Math.PI/2,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+dx*.55-dy*.32,y+dy*.55+dx*.32,x+dx,y+dy);
    ctx.quadraticCurveTo(x+dx*.55+dy*.32,y+dy*.55-dx*.32,x,y);
  }
  ctx.stroke();
  ctx.fillStyle='#b79969';ctx.fillRect(x-.43,y-.43,.86,.86);
}

function mount(ctx) {
  // Curved side plates surround the existing glass, with the uprights outside
  // the visible fill. A small crest and two patina inlays anchor each foot.
  ctx.translate(30,29);
  for(const dir of [-1,1]) {
    ctx.save();ctx.scale(dir,1);
    ctx.beginPath();ctx.moveTo(12,17);ctx.quadraticCurveTo(26,11,24,-8);
    ctx.quadraticCurveTo(30,-1,27,7);ctx.lineTo(29,13);
    ctx.quadraticCurveTo(20,14,20,20);ctx.lineTo(26,24);ctx.lineTo(10,24);
    ctx.lineTo(5,21);ctx.closePath();
    ctx.fillStyle=gradient(ctx,13,-8,15,34,BRASS);ctx.fill();
    ctx.strokeStyle='#221c18';ctx.lineWidth=.9;ctx.stroke();
    etch(ctx,[[24,7],[22,12],[17,16],[16,20],[21,22]],'#f2d29e',.65);
    etch(ctx,[[26,12],[20,15],[19,19]],'#527871',.85);
    medallion(ctx,13,21,1.45);
    ctx.restore();
  }
}

// Keep the command labels and potion quantities inside the brass lip.
function consolePlate(ctx) {
  obsidian(ctx,[[2,16],[10,13],[16,5],[40,5],[46,2],[78,2],[83,0],[121,0],[126,2],[158,2],[164,5],[188,5],[194,13],[202,16],[202,31],[194,34],[187,41],[17,41],[10,34],[2,31]],204,44);
  for(const dir of [1,-1]){
    ctx.save();if(dir<0){ctx.translate(204,0);ctx.scale(-1,1);}
    etch(ctx,[[5,17],[12,15],[18,7],[40,7],[46,4],[79,4],[84,2],[102,2]],'#d9b783');
    etch(ctx,[[5,29],[12,32],[18,39],[102,39]],'#8f7852');
    kawung(ctx,8,23,3.7);medallion(ctx,42,33,1.2);
    ctx.restore();
  }
  for(const x of [26,58,80,102,124,146,178]){
    path(ctx,[[x-8,30],[x-6,28],[x+6,28],[x+8,30],[x+8,35],[x+6,37],[x-6,37],[x-8,35]]);
    ctx.fillStyle='#100f10';ctx.fill();
    ctx.strokeStyle='#987044';ctx.lineWidth=.55;ctx.stroke();
  }
}

function progressPlate(ctx) {
  obsidian(ctx,[[2,0],[214,0],[208,11],[201,14],[199,25],[191,30],[137,30],[133,31],[83,31],[79,30],[25,30],[17,25],[15,14],[8,11]],216,33);
  for(const dir of [1,-1]){
    ctx.save();if(dir<0){ctx.translate(216,0);ctx.scale(-1,1);}
    etch(ctx,[[6,1],[11,9],[18,12],[20,22]],'#d3ad76',.8);
    etch(ctx,[[13,1],[17,6],[23,10],[26,13]],'#66766a');
    kawung(ctx,25,6,4);medallion(ctx,31,4,1.2);
    ctx.restore();
  }
}

function header(ctx) {
  obsidian(ctx,[[2,0],[214,0],[209,9],[198,13],[194,21],[181,24],[146,24],[141,27],[75,27],[70,24],[35,24],[22,21],[18,13],[7,9]],216,28);
  for(const dir of [1,-1]){
    ctx.save();if(dir<0){ctx.translate(216,0);ctx.scale(-1,1);}
    etch(ctx,[[5,1],[10,7],[21,11],[25,17],[30,19]],'#d3ad76');
    etch(ctx,[[15,1],[20,6],[26,8],[29,12]],'#66766a');
    kawung(ctx,27,5,4);medallion(ctx,34,3,1.1);
    ctx.restore();
  }
}

function instrument(ctx) {
  const metal=gradient(ctx,0,0,56,57,BRASS);
  ctx.translate(29,29);
  ctx.strokeStyle=metal;ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(0,0,26.1,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<32;i++){
    ctx.rotate(Math.PI/16);
    etch(ctx,[[0,-24.5],[0,i%4===0?-28:-25.7]],i%4===0?'#e1c398':'#91764e',i%4===0?.85:.5);
  }
}

const assemblies={
  progress:[216,33,progressPlate],mount:[60,57,mount],skills:[204,44,consolePlate],header:[216,29,header],compass:[58,58,instrument]
};
export function metalwork(ctx,name,x,y) {
  loadRelief();
  let canvas=cache.get(name);
  const [w,h,paint]=assemblies[name];
  if(!canvas){
    canvas=document.createElement('canvas');
    canvas.width=w*3;canvas.height=h*3;
    const plate=canvas.getContext('2d');plate.scale(3,3);
    paint(plate);cache.set(name,canvas);
  }
  ctx.drawImage(canvas,x,y,w,h);
}

// Kraton has a small set of fixed plate sizes, including three name widths.
// Bake the relief separately from changing text, vitals and proximity.
export function hubPlate(ctx,x,y,w,h,style='inset'){
  loadRelief();
  const key='hub-'+style+'-'+w+'-'+h;
  let canvas=cache.get(key);
  if(!canvas){
    canvas=document.createElement('canvas');
    canvas.width=w*3;canvas.height=h*3;
    const p=canvas.getContext('2d');p.scale(3,3);
    const crown=style==='crown',cut=crown?10:Math.min(5,h/4);
    const outline=crown?
      [[2,0],[w-2,0],[w-8,10],[w-16,13],[w-20,h-5],[w/2+13,h-5],[w/2+9,h-2],
       [w/2-9,h-2],[w/2-13,h-5],[20,h-5],[16,13],[8,10]]:
      [[cut+1,1.5],[w-cut-1,1.5],[w-1.5,cut+1],[w-1.5,h-cut-1],[w-cut-1,h-1.5],
       [cut+1,h-1.5],[1.5,h-cut-1],[1.5,cut+1]];
    obsidian(p,outline,w,h);
    for(const dir of [1,-1]){
      p.save();if(dir<0){p.translate(w,0);p.scale(-1,1)}
      if(crown){
        etch(p,[[6,0],[11,8],[19,11],[23,h-8],[35,h-8]],'#ba945f');
        kawung(p,19,6,5);medallion(p,27,5,1.1);
      }else{
        etch(p,[[cut+4,3.5],[w/2,3.5]],'#89693f',.4);
        etch(p,[[cut+4,h-3.5],[w/2,h-3.5]],'#624b32',.5);
        if(style==='inset')medallion(p,6,h/2,1.35);
      }
      p.restore();
    }
    if(style==='station'){
      for(const dx of [0,1]){
        p.save();if(dx){p.translate(w,0);p.scale(-1,1)}
        for(const dy of [0,1]){
          p.save();if(dy){p.translate(0,h);p.scale(1,-1)}
          etch(p,[[4,34],[4,13],[13,4],[36,4]],'#c49a5d',.9);
          kawung(p,11,11,6);medallion(p,6,22,1.35);
          p.restore();
        }
        p.restore();
      }
    }
    if(crown)medallion(p,w/2,h-5,2);
    cache.set(key,canvas);
  }
  ctx.drawImage(canvas,x,y,w,h);
}
