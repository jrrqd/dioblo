import { skillStatus, skillBadge, skillDetail } from './skill-status.js';
import { trialStage } from './trial-skills.js';
import { CONTROL_TILE } from './control-art.js';
import { routeFor, routeColor } from './floor-chart.js';
import { drawHeroPortrait } from './hero-portraits.js';
import { metalwork } from './hud-metal.js';
import { drawRhythm } from './pesilat-hud.js';
import { drawBoss } from './boss-presentation.js';
import { W, H, MOVE, clamp } from './config.js';
import { CLASSES } from './classes.js';
import { BLESSINGS } from './data/blessings.js';
import { ZONE_LORE } from './data/lore.js';
import { drawSkillIcon } from './painted.js';
import { xpForLevel } from './items.js';
import { VitalOrbs } from './vital-orbs.js';
import { SKILLS } from './skills.js';
import { getFontScale } from './ui.js';
import { t, getLanguage } from './i18n.js';

const MID = W/2;
const TAU = 2*Math.PI;
const IVORY = '#ffedce';
const GOLD = '#d7b478';
const BRONZE = '#85633e';
const KEYS = ['Z','X','C','V','B'];
const PAD_KEYS = ['LB','RB','LT','RT','Y'];
const MAP_RADIUS = 25;
const MAP_X = W-34;
const MAP_Y = 34;
const MAP_STEP = 2;

function label(ctx, value, x, y, width, color=IVORY, size=8, align='center', serif=false) {
  const scale = Math.min(getFontScale(),1.4);
  ctx.textAlign=align;
  ctx.textBaseline='middle';
  ctx.font=(serif?'bold ':'600 ')+size*scale+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
  ctx.fillStyle='#080908';
  ctx.fillText(value,x+.4,y+.65,width);
  ctx.fillStyle=color;
  ctx.fillText(value,x,y,width);
}

// The maximum is a typographic cap, independent of the user scale.
// Large labels get more room before Canvas needs to condense the digits.
function fitted(ctx,value,x,y,width,color,size,cap,align='center',serif=false){
  label(ctx,value,x,y,width,color,Math.min(size,cap/Math.min(getFontScale(),1.4)),align,serif);
}

function diamond(ctx,x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);
  ctx.closePath();ctx.fill();
}

function circle(ctx,x,y,r) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,TAU);
}

function brass(ctx,x,y,w,h,cut,fill,edge) {
  ctx.beginPath();
  ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);
  ctx.lineTo(x+w,y+h-cut);ctx.lineTo(x+w-cut,y+h);
  ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=edge;ctx.lineWidth=.65;ctx.stroke();
}

// Keep the glass, icon textures and typography at display resolution.
// The broad shaded mattes are baked once, without any per-frame canvas readback.
function backdrop() {
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  const shade=ctx.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'rgba(5,7,9,.88)');
  shade.addColorStop(.21,'rgba(5,7,9,0)');
  shade.addColorStop(.74,'rgba(5,7,9,0)');
  shade.addColorStop(1,'rgba(5,7,9,.94)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,W,H);
  return canvas;
}

function drawBottleFallback(ctx,red) {
  const color=red?'#e86c57':'#62cff2';
  // Mouth, neck, beveled glass and a liquid meniscus.
  ctx.fillStyle='#b48d56';ctx.fillRect(-2,-8,4,3);
  ctx.beginPath();ctx.moveTo(-2,-5);ctx.lineTo(-2,-3);
  ctx.bezierCurveTo(-8,1,-4,6,-2,6);
  ctx.lineTo(2,6);ctx.bezierCurveTo(4,6,8,1,2,-3);ctx.lineTo(2,-5);
  ctx.closePath();ctx.fillStyle=red?'#8f2430':'#184973';ctx.fill();
  ctx.strokeStyle='#d2b681';ctx.lineWidth=.7;ctx.stroke();
  ctx.fillStyle=color;ctx.fillRect(-3,-.5,6,1);
  ctx.fillStyle=IVORY;ctx.fillRect(-2.5,.7,.8,2.2);
}

function drawBottle(ctx,image,tile,x,key,count) {
  const red=tile===CONTROL_TILE.potion;
  ctx.save();
  ctx.translate(x,237);
  ctx.globalAlpha=count?1:.45;
  if(image?.complete && image.naturalWidth && image.naturalHeight) {
    const w=image.naturalWidth/4,h=image.naturalHeight/2;
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(tile%4)*w,Math.floor(tile/4)*h,w,h,-10,-10,20,20);
  } else {
    drawBottleFallback(ctx,red);
  }
  ctx.globalAlpha=1;
  fitted(ctx,count,red?18:-18,0,13,IVORY,7.5,8);
  fitted(ctx,key,red?5:-5,14.5,13,GOLD,6.6,7);
  ctx.restore();
}

// Caption sits on the lower half of a dimmed medallion, separate from
// the physical key. The same text appears on touch controls.
function drawStatus(ctx,status,cx,cy,en){
  const {state,remaining,rank}=status;
  const tone=!rank?'#edc787':state==='spirit'?'#99deff':'#ffedce';
  if(!rank){
    ctx.strokeStyle=tone;ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(cx,cy-3.8,2,Math.PI,TAU);ctx.stroke();
    brass(ctx,cx-3.1,cy-4,6.2,4.2,.7,'#cfa76a',tone);
    diamond(ctx,cx,cy-2,1.15,'#2b1910');
  }else if(state==='cooldown'){
    ctx.beginPath();ctx.arc(cx,cy,8.9,-Math.PI/2,TAU*(1-remaining)-Math.PI/2);
    ctx.strokeStyle='#ffda88';ctx.lineWidth=1;ctx.stroke();
  }
  brass(ctx,cx-10,cy+1,20,7.5,1.5,state==='spirit'?'#091c2b':'#110f10',
    state==='spirit'?'#528ab1':'#987044');
  fitted(ctx,skillBadge(status,en),cx,cy+4.8,18.2,tone,5.5,5.9);
}

function drawSkills(ctx,g,readyGleam,scratch) {
  const {char}=g;
  const en=getLanguage()==='en';
  const reduced=g.app.data.settings.reducedMotion;
  metalwork(ctx,'skills',138,219);
  const pad=g.app.input.gamepadActive;
  const image=g.app.interface?.emblemImage;
  drawBottle(ctx,image,CONTROL_TILE.potion,159,pad?'↑':'Q',char.potions.obat||0);
  drawBottle(ctx,image,CONTROL_TILE.belt2,321,pad?'↓':'2',char.potions.bai||0);
  const ids=CLASSES[char.cls].skills;
  for(let i=0;i<ids.length;i++) {
    const status=skillStatus(g,i,scratch);
    const {id,rank,cost,state,remaining}=status;
    const {x,y,w,h}=g.skillSlotRect(i,g._slotRect);
    const hot=g.hoverSlot===i;
    const cx=x+w/2,cy=y+h/2;
    const gleam=state==='ready'?readyGleam[id]||0:0;
    const border=gleam>0&&!reduced?'#fff3be':hot?'#ffe8a1':!rank?'#987044':state==='spirit'?'#619fc2':GOLD;
    circle(ctx,cx,cy,w/2);
    ctx.fillStyle='#121619';ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=.75;ctx.stroke();
    ctx.save();circle(ctx,cx,cy,w/2-.6);ctx.clip();
    ctx.globalAlpha=!rank ? .26 : state==='spirit' ? .54 : 1;
    drawSkillIcon(ctx,char.cls,i,x+1,y+1,w-2);
    ctx.globalAlpha=1;
    if(state==='cooldown'){
      const angle=-Math.PI/2+TAU*(1-remaining);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,w,angle,1.5*Math.PI);
      ctx.closePath();ctx.fillStyle='rgba(4,8,13,.72)';ctx.fill();
    }else if(state==='ready'){
      // Diagonal specular gleam sweeps across the slot when a skill finishes cooling down
      if(gleam>0 && !reduced) {
        const prog=1-gleam/.45;
        const sx=x-w+prog*(w*2.6);
        ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,w-2,h-2);ctx.clip();
        ctx.beginPath();
        ctx.moveTo(sx,y+h);ctx.lineTo(sx+5,y+h);ctx.lineTo(sx+11,y);ctx.lineTo(sx+6,y);
        ctx.closePath();
        ctx.fillStyle='rgba(255,248,205,'+(gleam/.45*.68)+')';
        ctx.fill();
        ctx.restore();
        circle(ctx,cx,cy,w/2-1);
        ctx.fillStyle='rgba(255,242,190,'+(gleam/.45*.14)+')';ctx.fill();
        ctx.strokeStyle='rgba(255,245,198,'+(gleam/.45*.85)+')';ctx.lineWidth=.65;ctx.stroke();
      } else if(hot) {
        ctx.strokeStyle='rgba(255,238,175,.55)';ctx.lineWidth=.8;
        circle(ctx,cx,cy,w/2-1.5);ctx.stroke();
      }
    }
    ctx.restore();
    if(state==='ready'){
      for(let pip=0;pip<rank;pip++)diamond(ctx,cx+3*(pip-(rank-1)/2),y+h-1,1.25,'#8bddb6');
    }else drawStatus(ctx,status,cx,cy,en);
    fitted(ctx,pad?PAD_KEYS[i]:KEYS[i],cx,y+h+5.5,13,hot||gleam>0?IVORY:rank?GOLD:'#a79780',6.6,7);
    if(hot) {
      const detail=skillDetail(status,en);
      const info=t(SKILLS[id].name)+'  ·  '+detail+(rank?'  ·  '+(en?'Rank ':'Tingkat ')+rank+
        '  ·  '+Math.ceil(cost)+(en?' Spirit':' Roh'):'');
      brass(ctx,MID-94,204,188,15,3,'#0d1014',BRONZE);
      fitted(ctx,info,MID,211.5,180,IVORY,7.6,8.5);
    }
  }
}

function currency(ctx,g,x,y) {
  const english=getLanguage()==='en';
  if(g.session){
    label(ctx,(english?'Slain  ':'Musuh  ')+(g.own?.kills||0),x,y,60,GOLD,7,'left');
  }else{
    label(ctx,english?'Lantern':'Pelita',x,y,34,GOLD,7,'left');
  }
  for(let i=0;!g.session && i<5;i++) {
    const point=x+36+i*6;
    diamond(ctx,point,y,2.65,i<g.pelita?'#ffc065':'#8a6d47');
    diamond(ctx,point,y,1.72,i<g.pelita?'#fff8bd':'#13161a');
  }
  const age=g.goldGain?g.floorT-g.goldGain.at:Infinity;
  const gaining=age>=0 && age<1.15;
  const delta=gaining?'  +'+g.goldGain.value:'';
  label(ctx,(g.char.gold||0)+' '+(english?'Gold':'Koin')+delta,x,y+12,66,gaining?'#ffda75':IVORY,8,'left');
}

function dashGauge(ctx,g,x,y,w) {
  // Realm snapshot cooldowns are in seconds. Campaign movement uses frames.
  const ready=clamp(1-g.player.dashCd/(g.session?1:MOVE.dashCooldown),0,1);
  const full=ready>=.999;
  const pulse=full && !g.app.data.settings.reducedMotion ? .5+.5*Math.sin(g.floorT*5.5) : 0;
  ctx.fillStyle='#3f4646';ctx.fillRect(x,y,w,2);
  ctx.fillStyle=full?'#c4fff4':'#69abae';ctx.fillRect(x,y,w*ready,2);
  if(full) {
    ctx.fillStyle='rgba(255,252,226,'+(.35+pulse*.35)+')';
    ctx.fillRect(x,y,w,.7);
  }
  diamond(ctx,x+w*ready,y+1,2.1+pulse*.35,full?'#fffbe0':'#fcf3c9');
  label(ctx,g.app.input.gamepadActive?'B   ·   DASH':'SHIFT   ·   DASH',x+w,y-8,w,full?IVORY:'#a4bac1',7,'right');
}

export class CombatHud {
  constructor() {
    this.shade=backdrop();
    this.orbs=new VitalOrbs();
    this.activeElite=null;
    this.prevSkillCds={};
    this.skillGleam={};
  }

  // The boss keeps the plaque until the encounter ends. A recently damaged
  // champion is shown when no boss is in range.
  update(g,dt) {
    let best=null, bestScore=-Infinity;
    for(const enemy of g.enemies) {
      if(enemy.dead || !(enemy.isChampion || enemy.isBoss))continue;
      const distance=(enemy.x-g.player.x)**2+(enemy.y-g.player.y)**2;
      if(enemy.type==='kumbookarno'){
        const r=g.kumRoom,p=g.watching||g.player;
        if(r && p.x>=r.x && p.y>=r.y && p.x<r.x+r.w && p.y<r.y+r.h){best=enemy;break;}
        continue;
      }
      if(distance>120 || (enemy.state==='idle' && enemy.hp===enemy.maxHp))continue;
      const score=(enemy.isBoss?200:0)+(this.activeElite===enemy?16:0)-distance;
      if(score>bestScore){best=enemy;bestScore=score;}
    }
    const ratio=best?best.hp/best.maxHp:0;
    if(best!==this.activeElite) {
      this.activeElite=best;
      this.trail=ratio;
    } else this.trail=Math.max(ratio,this.trail-dt*.45);
    // Track skill cooldown completions to trigger a crisp ready-gleam sweep
    const cds=g.player?.skillCds;
    if(cds) {
      for(const id of Object.keys(this.skillGleam)) {
        this.skillGleam[id]=Math.max(0,this.skillGleam[id]-dt);
      }
      for(const id of CLASSES[g.char.cls].skills) {
        const cur=cds[id]||0, prev=this.prevSkillCds[id]||0;
        if(prev>0 && cur<=0) this.skillGleam[id]=.45;
        this.prevSkillCds[id]=cur;
      }
    }
  }

  header(ctx,g) {
    const ch=g.char, f=g.floor, boss=this.activeElite;
    if(!g.practiceResult && !(g.bossCue?.kind==='victory' && g.floorT-g.bossCue.at<2.6))metalwork(ctx,boss?'header':'progress',MID-108,0);
    if(drawBoss(ctx,g,boss,this.trail)) {
      if(g.messageT>0 && !g.practiceResult && !g.relicNotice) {
        ctx.save();
        ctx.globalAlpha=Math.min(1,g.messageT/24);
        brass(ctx,MID-75,186,150,14,3,'rgba(7,10,12,.86)',BRONZE);
        label(ctx,t(g.message),MID,193,138,g.messageColor||IVORY,7.5);
        ctx.restore();
      }
      return;
    }
    // Cache just the lettering and XP strip. The bronze artwork can
    // finish loading independently, and boss bars and alerts stay live.
    if(!boss && g.app.pacing && ctx.canvas?.width) {
      const scale=ctx.canvas.width/W, lang=getLanguage(), font=getFontScale();
      const plate=this.floorLabel ||= document.createElement('canvas');
      if(plate.floor!==f || plate.lang!==lang || plate.fontScale!==font ||
         plate.scaleKey!==scale || plate.level!==ch.level || plate.xp!==ch.xp || plate.need!==g.own?.xpNext ||
         plate.depth!==g.depth || plate.trial!==!!g.trial || plate.biome!==f.biome.id) {
        plate.width=240*scale; plate.height=32*scale;
        const pen=plate.getContext('2d');
        pen.setTransform(scale,0,0,scale,-120*scale,0);
        this.drawProgress(pen,g,null);
        Object.assign(plate,{floor:f,lang,fontScale:font,scaleKey:scale,level:ch.level,xp:ch.xp,
          need:g.own?.xpNext,depth:g.depth,trial:!!g.trial,biome:f.biome.id});
      }
      ctx.drawImage(plate,120,0,240,32);
    } else this.drawProgress(ctx,g,boss);
    if(g.messageT>0) {
      ctx.globalAlpha=Math.min(1,g.messageT/30);
      label(ctx,t(g.message),MID,40,172,g.messageColor||IVORY,8);
      ctx.globalAlpha=1;
    } else if(g.trial && g.chainUntil>g.floorT && g.chain>0) {
      const time=(g.chainUntil-g.floorT)/6;
      label(ctx,g.chain+'×  ·  '+(getLanguage()==='en'?'Chain':'Beruntun'),MID,40,108,'#ffdb8f',8);
      ctx.fillStyle='#38261d';ctx.fillRect(MID-24,47,48,1);
      ctx.fillStyle='#ffca65';ctx.fillRect(MID-24,47,48*time,1);
    } else if(g.trial && g.depth!==5) {
      const en=getLanguage()==='en';
      const locked=g.hunt && !g.hunt.target.dead && g.sealKills<10;
      label(ctx,locked?(en?'Hunt ':'Buru ')+t(g.hunt.target.def.name)+(en?' or ':' atau ')+g.sealKills+'/10':
        (en?'Seal broken · Find the stairs':'Segel pecah · Cari tangga'),MID,40,162,locked?'#ffcc88':'#9df8ce',8);
    } else if(g.discovery?.until>g.floorT) {
      ctx.globalAlpha=Math.min(1,(g.discovery.until-g.floorT)*2.5);
      label(ctx,t('Catatan baru')+'  ·  '+g.discovery.name,MID,40,164,'#ffda96',8);
      ctx.globalAlpha=1;
    }
  }

  drawProgress(ctx,g,boss) {
    const ch=g.char, f=g.floor;
    const need=g.own?.xpNext || xpForLevel(ch.level);
    const place=g.trial?(getLanguage()==='en'?'Trial ':'Ujian ')+trialStage(g.depth)+'/3  ·  '+
      (g.depth===5?'Buto Ijo':t(ZONE_LORE[f.biome.id]?.name || f.biome.name)):t('Lantai')+' '+g.depth+'  ·  '+t(ZONE_LORE[f.biome.id]?.name || f.biome.name);
    const heading=boss?(boss.title?boss.title+' · ':'')+boss.def.name:place;
    fitted(ctx,heading,MID,boss?10:8.5,146,boss?'#ffe2b1':IVORY,9.5,10.5,'center',true);
    const width=boss?96:156,x=MID-width/2,y=boss?18:25;
    const ratio=clamp(boss?boss.hp/boss.maxHp:ch.xp/need,0,1);
    const h=boss?4:2;
    ctx.fillStyle='#13151d';ctx.fillRect(x-1,y-1,width+2,h+2);
    ctx.fillStyle='#463934';ctx.fillRect(x,y,width,h);
    if(boss) {
      ctx.fillStyle='#efb76b';ctx.fillRect(x,y,width*this.trail,h);
    }
    ctx.fillStyle=boss?'#c43d35':'#89d8d4';ctx.fillRect(x,y,width*ratio,h);
    ctx.fillStyle=boss?'#fa8a5f':'#d7fff8';ctx.fillRect(x,y,width*ratio,.6);
    for(let i=1;i<4;i++){
      ctx.fillStyle='#251c1b';ctx.fillRect(x+i*width/4,y,.7,h);
    }
    diamond(ctx,x-3,y+h/2,2.2,GOLD);diamond(ctx,x+width+3,y+h/2,2.2,GOLD);
    if(boss)fitted(ctx,Math.ceil(ratio*100)+'%',x+width+8,y+2,21,IVORY,7,7.5,'left');
    else {
      fitted(ctx,'Lv '+ch.level,MID-83,19,29,GOLD,8,9,'left');
      const xp=Math.floor(ch.xp)+' / '+need;
      fitted(ctx,xp,MID+83,19,109,IVORY,7.8,8.5,'right');
      const span=Math.min(109,ctx.measureText(xp).width);
      const mark=MID+83-span-9;
      fitted(ctx,'XP',mark,19,12,GOLD,7,7.8);
      ctx.fillStyle=BRONZE;ctx.fillRect(MID-51,18.7,mark-10-(MID-51),.55);
      diamond(ctx,MID-51,19,1.4,GOLD);
    }
  }

  minimap(ctx,g) {
    const f=g.floor,p=g.player;
    if(this.floor!==f) {
      this.floor=f;
      this.chart=g.buildMapCanvas(f,f.w*MAP_STEP,f.h*MAP_STEP,'#6c6150','#24262b',MAP_STEP,0,0);
    }
    ctx.save();
    ctx.translate(MAP_X,MAP_Y);
    circle(ctx,0,0,MAP_RADIUS+2);
    ctx.fillStyle='rgba(10,12,16,.87)';ctx.fill();
    ctx.strokeStyle=BRONZE;ctx.lineWidth=.8;ctx.stroke();
    circle(ctx,0,0,MAP_RADIUS);
    ctx.save();ctx.clip();
    // Rotation aligns up on the compass with up on the movement stick.
    ctx.rotate(Math.PI/4);
    ctx.globalAlpha=.85;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.chart,-p.x*MAP_STEP,-p.y*MAP_STEP);
    ctx.globalAlpha=1;
    for(const e of g.enemies) {
      if(e.dead || e.state==='idle')continue;
      const dx=(e.x-p.x)*MAP_STEP,dy=(e.y-p.y)*MAP_STEP;
      if(dx*dx+dy*dy>MAP_RADIUS*MAP_RADIUS)continue;
      diamond(ctx,dx,dy,e.isBoss?2.6:1.3,e.isBoss?'#ffb974':'#ff8367');
    }
    if(g.session)for(const ally of g.allies){
      if(ally.dead || ally.snapshotRow?.online===false)continue;
      const x=(ally.x-p.x)*MAP_STEP,y=(ally.y-p.y)*MAP_STEP;
      diamond(ctx,x,y,g.routeStop?.target===ally?2.4:1.6,ally.hp*4<=ally.maxHp?'#ff8678':'#8beed5');
    }
    // The direction of the next corridor remains useful even when the exit
    // itself lies on the other side of a wall.
    const route=routeFor(g);
    ctx.beginPath();ctx.moveTo(0,0);
    let lastX=0,lastY=0;
    for(const tile of route){
      const x=(tile%f.w+.5-p.x)*MAP_STEP;
      const y=(Math.floor(tile/f.w)+.5-p.y)*MAP_STEP;
      if(x*x+y*y>(MAP_RADIUS-3)**2)break;
      ctx.lineTo(x,y);lastX=x;lastY=y;
    }
    ctx.strokeStyle=routeColor(g);ctx.globalAlpha=.83;ctx.lineWidth=.7;ctx.stroke();ctx.globalAlpha=1;
    if(route.length){
      diamond(ctx,lastX,lastY,2.4,routeColor(g));
      diamond(ctx,lastX,lastY,1.1,'#3a2115');
    }
    ctx.restore();
    ctx.rotate(Math.atan2(p.faceX+p.faceY,p.faceX-p.faceY));
    ctx.beginPath();ctx.moveTo(3.6,0);ctx.lineTo(-2,2.4);ctx.lineTo(-1,0);ctx.lineTo(-2,-2.4);
    ctx.closePath();ctx.fillStyle='#bafffd';ctx.fill();
    ctx.strokeStyle='#19333c';ctx.lineWidth=.5;ctx.stroke();
    ctx.restore();
    metalwork(ctx,'compass',MAP_X-29,MAP_Y-29);
    for(let i=0;i<4;i++)diamond(ctx,MAP_X+Math.sin(i*Math.PI/2)*27,MAP_Y+Math.cos(i*Math.PI/2)*27,1.7,GOLD);
  }

  draw(ctx,g) {
    ctx.save();
    const p=g.player;
    const controls=g.app.interface?.controls;
    const touch=controls?!controls.hidden:g.app.input.isTouch;
    ctx.drawImage(this.shade,0,0);
    this.header(ctx,g);
    this.minimap(ctx,g);
    metalwork(ctx,'mount',1,H-58);
    metalwork(ctx,'mount',(touch?89:W-31)-30,H-58);
    const vessel={time:g.floorT,px:p.x,py:p.y,reducedMotion:g.app.data.settings.reducedMotion};
    this.orbs.draw(ctx,{...vessel,key:'hp',x:31,y:H-29,value:Math.max(0,p.hp),max:p.stats.maxHp});
    this.orbs.draw(ctx,{...vessel,key:'mp',x:touch?89:W-31,y:H-29,value:p.mana,max:p.stats.maxMana});
    const rhythm=p.isPesilat && !g.session;
    if(rhythm)drawRhythm(ctx,p,touch,getLanguage()==='en');
    currency(ctx,g,touch?10:62,touch?(rhythm?159:183):238);
    if(!touch) {
      ctx.save();
      circle(ctx,393,220,10);
      ctx.clip();
      const painted=drawHeroPortrait(ctx,g.char.cls,g.char.gender,378,208,30,26);
      ctx.restore();
      if(painted){
        circle(ctx,393,220,10);
        ctx.strokeStyle='#c6a16f';ctx.lineWidth=1.2;ctx.stroke();
      }
      drawSkills(ctx,g,this.skillGleam,this.slotStatus ||= {});
      dashGauge(ctx,g,W-124,H-24,58);
    }
    if(g.perfectDodgeT>0) {
      const pos=g.cam.project(p.x,p.y);
      ctx.globalAlpha=Math.min(1,g.perfectDodgeT*4);
      label(ctx,getLanguage()==='en'?'Perfect dodge':'Hindaran sempurna',pos.x,pos.y+15,105,'#abf7f2',9,'center',true);
      ctx.globalAlpha=1;
    }
    let y=touch?(p.isPesilat?139:163):202;
    for(const id of g.char.blessings||[]) {
      if(BLESSINGS[id]) {
        label(ctx,t(BLESSINGS[id].name),10,y,110,GOLD,8,'left');
        y-=11;
      }
    }
    ctx.restore();
  }
}
