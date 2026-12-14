import { W,H } from './config.js';
import { getLanguage,t } from './i18n.js';
// Ground drops, trophy announcements and equipment cards share one icon
// lookup. Old saves only need their original base and optional relicOf.
const gear=['keris','tombak','cakra','sumpit','panah','gada','belati','tongkat','tameng','jimat',
  'cincin','kalung','baju','celana','topi','sandal','keris_gelap','baju_gelap','kalung_gelap','panah_rimba',
  'baju_rimba','sandal_rimba','tongkat_ro','jimat_ro','kalung_ro'];
const patrons=['buto_ijo','sundel_bolong','rangda','bujang_ganong','nyai_roro_kidul','batara_kala'];
const images={};
const quadUV=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
function icon(file,index,n){
  const col=index%n,row=Math.floor(index/n);
  return {file,index,n,col,row,url:new URL('../assets/painted/rewards/'+file+'.webp',import.meta.url).href};
}
const giantTrophy=icon('kumbookarno',0,1);
const tokens=Array.from({length:16},(_,i)=>icon('relics',i,4));
const equipment=new Map(gear.map((base,i)=>[base,icon('gear',i,5)]));
equipment.set('cincin_ro',icon('cincin-ro',0,1));
export function rewardIcon(item){
  if(item?.relicOf==='kumbookarno')return giantTrophy;
  const patron=patrons.indexOf(item?.relicOf);
  if(patron>=0)return tokens[patron];
  return equipment.get(item?.base) || (item?.base==='obat'?tokens[6]:item?.base==='bai'?tokens[7]:null);
}
export function cardIcon(item) {
  const a=rewardIcon(item);
  if(!a)return null;
  const el=document.createElement('span');
  el.className='reward-icon';
  el.ariaHidden='true';
  el.style.backgroundImage='url("'+a.url+'")';
  el.style.backgroundSize=a.n*100+'% '+a.n*100+'%';
  el.style.backgroundPosition=a.n===1?'center':a.col*100/(a.n-1)+'% '+a.row*100/(a.n-1)+'%';
  return el;
}
function sheet(a){
  if(typeof Image==='undefined'||!a)return null;
  if(!images[a.file]){
    const im=new Image();
    im.decoding='async';im.src=a.url;
    images[a.file]=im;
  }
  const im=images[a.file];
  return im.naturalWidth?im:null;
}
export function warmRewards(){
  if(typeof Image==='undefined')return;
  sheet(tokens[0]);sheet(equipment.get('keris'));
  return Promise.allSettled(Object.values(images).map(im=>im.decode?.()));
}
function box(im,a){
  // Images and grid sizes are constant for the page lifetime. All ground
  // instances of an item share its source rectangle.
  if(!a.box){
    const width=im.width/a.n,height=im.height/a.n;
    a.box=[a.col*width+1,a.row*height+1,width-2,height-2];
  }
  return a.box;
}
export function paintRelic(ctx,id,x,y,size){
  const a=rewardIcon({relicOf:id}),im=sheet(a);
  if(!im)return false;
  ctx.drawImage(im,...box(im,a),x-size*.5,y-size*.5,size,size);
  return true;
}
export function dropPose(drop,steady=false){
  const gold=drop.kind==='gold',xp=drop.kind==='xp';
  const a=gold?tokens[drop.value>=35?10:drop.value>=8?9:8]:xp?tokens[12]:
    drop.kind==='potion'?tokens[6]:rewardIcon(drop.item);
  const im=sheet(a);
  if(!im)return null;
  const size=gold?7.2+a.index-8:xp?7:drop.item?.relicOf?17:14;
  const t=steady?0:drop.t;
  const u=Math.min(1,t/.33);
  const toss=drop.fresh?4*u*(1-u)*9:0;
  const bob=gold?0:1.2+.85*Math.sin(t*3.5+drop.x);
  const lift=.5+bob+toss+(drop.magnet?1.9:0);
  return {im,box:box(im,a),size,lift};
}
export function drawReward(ctx,drop,p,steady){
  const pose=dropPose(drop,steady);
  if(!pose)return false;
  const {im,box,size,lift}=pose;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.fillStyle=drop.color;ctx.globalAlpha=.48;
  ctx.beginPath();ctx.ellipse(0,0,size*.52,size*.23,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
  ctx.drawImage(im,...box,-size*.5,-lift-size,size,size);
  ctx.restore();
  return true;
}
export function batchReward(groups,drop,steady){
  const pose=dropPose(drop,steady);
  if(!pose)return false;
  const {im,box:[x,y,w,h],size,lift}=pose;
  let batch=groups.get(im);
  if(!batch){batch=[];groups.set(im,batch);}
  const sheen=steady?0:Math.max(0,Math.sin(drop.t*3.8+drop.x*2+drop.y))**12;
  for(const [u,v] of quadUV){
    const side=(u-.5)*size/20;
    const gloss=.99+sheen*(v?.09:.41);
    batch.push(drop.x+side,((1-v)*size+lift)/13,drop.y-side,
      (x+u*w)/im.width,(y+v*h)/im.height,0,gloss,gloss,gloss,-1);
  }
  return true;
}

// One nearby piece gets a nameplate. The sightline stays clear while a
// guardian winds up, and a pile of drops cannot cover the combat floor.
const rarityMarks={putih:1,biru:2,kuning:3,merah:4};
function drawLootInscription(ctx,g,drop,hero) {
  const scale=g.cam.canvasScale || 1;
  const point=g.cam.project(drop.x,drop.y);
  const blocked=drop.blockedBagSize!=null;
  const lang=getLanguage();
  if(drop.inscriptionLang!==lang){
    drop.inscriptionLang=lang;
    drop.inscriptionName=t(drop.label);
    drop.inscriptionBase=t(drop.item.name);
  }
  const fontSize=8.5*Math.min(1.4,g.app.data.settings.textScale || 1);
  // Cancel the extra software-camera scale, preserving legibility across renderers.
  ctx.save();ctx.translate(point.x,point.y);ctx.scale(1/scale,1/scale);
  ctx.font='600 '+fontSize+'px Georgia, serif';
  const maxWidth=138;
  let title=drop.inscriptionName;
  if(ctx.measureText(title).width>maxWidth && drop.inscriptionBase)title=drop.inscriptionBase;
  const hint=blocked ? (lang==='en'?'Bag full':'Tas penuh') : '';
  const width=Math.min(maxWidth,Math.max(ctx.measureText(title).width,ctx.measureText(hint).width))+17;
  const height=fontSize+7+(hint?fontSize+1:0);
  const side=point.x>=hero.x?1:-1;
  const sx=W/2+(point.x-W/2)*scale;
  const sy=H/2+(point.y-H/2)*scale;
  const x=Math.max(5-sx,Math.min(W-5-sx-width,side>0?11:-11-width));
  const y=Math.max(27-sy,Math.min(H-48-sy-height,3));
  const anchorX=side>0?x:x+width;
  ctx.strokeStyle='#b49b76';ctx.lineWidth=.7;ctx.beginPath();
  ctx.moveTo(side*2,-3);ctx.lineTo(anchorX,y+height*.5);ctx.stroke();
  ctx.fillStyle='#16110df0';ctx.fillRect(x,y,width,height);
  ctx.strokeStyle='#766044';ctx.strokeRect(x+.4,y+.4,width-.8,height-.8);
  // Notches show the tier even to a player who cannot distinguish the tint.
  ctx.fillStyle=drop.color;
  const marks=rarityMarks[drop.item.rarity] || 1;
  for(let i=0;i<marks;i++)ctx.fillRect(x+3,y+height*.5-(marks*2-1)*.5+i*2,3,1);
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#f5e1bf';
  ctx.fillText(title,x+10,y+(fontSize+7)*.5,width-14);
  if(hint){
    ctx.font=fontSize+'px Georgia, serif';ctx.fillStyle='#e8ba85';
    ctx.fillText(hint,x+10,y+height-fontSize*.5-2);
  }
  ctx.restore();
}

// Fade the light shafts near the hero. These very thin additive
// accents are projected in the same coordinates in Canvas and WebGL.
export function drawDropLight(ctx,g) {
  if(!g.pickups.length)return;
  const {lowQuality,reducedMotion}=g.app.data.settings;
  const cam=g.cam,z=cam.zoom,point={},hero=cam.project(g.player.x,g.player.y);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  let nearest=null,nearestDistance=3.6**2;
  for(const d of g.pickups){
    if(d.dead)continue;
    cam.project(d.x,d.y,point);
    if(point.x<-12||point.x>W+12||point.y<-8||point.y>H+60)continue;
    if(d.kind==='item' && d.item && !d.magnet) {
      const distance=(d.x-g.player.x)**2+(d.y-g.player.y)**2;
      if(distance<nearestDistance){nearest=d;nearestDistance=distance;}
    }
    if(d.magnet && !reducedMotion && !lowQuality && d.blockedBagSize==null){
      const dx=point.x-hero.x,dy=point.y-hero.y,r=Math.hypot(dx,dy);
      if(r<2)continue;
      const k=Math.min(.62,9*z/r);
      ctx.strokeStyle=d.color;ctx.lineCap='round';
      const y=point.y-(d.kind==='gold'?5:8)*z;
      ctx.beginPath();ctx.moveTo(point.x,y);ctx.lineTo(point.x+dx*k,y+dy*k);
      ctx.globalAlpha=.2;ctx.lineWidth=2*z;ctx.stroke();
      ctx.globalAlpha=.55;ctx.lineWidth=.48*z;ctx.stroke();
      continue;
    }
    if(d.kind!=='item'||d.item?.rarity==='putih')continue;
    const rank=d.item?.rarity==='biru'?1:d.item?.rarity==='kuning'?2:3;
    const h=16+rank*7;
    const seed=d.x*.9+d.y*1.4;
    const time=reducedMotion?0:d.t;
    const near=Math.abs(point.x-hero.x)<10*z && Math.abs(point.y-hero.y)<35*z;
    const f=near?.18:reducedMotion?.61:.87+.13*Math.sin(time*3+seed);
    ctx.save();ctx.translate(point.x,point.y);ctx.scale(z,z);
    const beam=ctx.createLinearGradient(0,-h,0,-5);
    beam.addColorStop(0,d.color+'00');beam.addColorStop(1,d.color);
    ctx.fillStyle=beam;
    ctx.globalAlpha=.18*f;ctx.fillRect(-2.1,-h,4.2,h-5);
    ctx.globalAlpha=.59*f;ctx.fillRect(-.38,-h,.76,h-5);
    if(!lowQuality&&!reducedMotion){
      ctx.fillStyle=d.color;
      for(let i=0;i<rank+1;i++){
        const t=(time*.54+i*.381+seed)%1;
        ctx.globalAlpha=Math.sin(t*Math.PI)*f*.9;
        const x=Math.sin(t*4+i*2.6+seed)*(2+i);
        ctx.fillRect(x,-7-t*(h-7),.72,1.34);
      }
    }
    ctx.restore();
  }
  ctx.restore();
  if(nearest && !g.enemies?.some(e=>!e.dead && e.state==='wind' &&
      (e.x-g.player.x)**2+(e.y-g.player.y)**2<7**2)){
    drawLootInscription(ctx,g,nearest,hero);
  }
}
