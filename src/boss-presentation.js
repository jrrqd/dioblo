import { KUM, KUM_DEF, KUM_HEALS, kumBonus, kumDanger } from './kumbookarno.js';
import { getFontScale } from './ui.js';
import { getLanguage } from './i18n.js';
import { RECOVERY_BONUS } from './boss-moves.js';
import { dangerAt } from './boss-patterns.js';
import { MONSTERS } from './data/monsters.js';

// Epithets belong to the fictional encounters, not the folklore descriptions.
const titles = {
  [KUM]: ['Ruang tersegel · Tumbangkan sang raksasa','Room sealed · Slay the giant','#ffac66'],
  buto_ijo: ['Penagih Janji','Keeper of the Debt','#d5e896'],
  rangda: ['Topeng Senja','Mask of Dusk','#ffb99b'],
  sundel_bolong: ['Ratapan Tanpa Akhir','The Endless Lament','#c7dedf'],
  bujang_ganong: ['Patih Seribu Langkah','Minister of a Thousand Steps','#ffb67e'],
  nyai_roro_kidul: ['Ratu Laut Selatan','Queen of the Southern Sea','#8ce5d2'],
  batara_kala: ['Pemangsa Waktu','Devourer of Time','#e2b7ff'],
};
const numerals = ['', 'I', 'II', 'III'];
const phaseCries = {
  2: ['AMUK BANGKIT', 'WRATH AWAKENS'],
  3: ['MURKA PUNCAK', 'FINAL RECKONING'],
};
const GOLD = '#e5be79';
const ink = '#080a0e';

function text(ctx, value, x, y, width, size, color, serif=false) {
  const scale = Math.min(1.22,getFontScale());
  ctx.font = (serif?'bold ':'600 ')+size*scale+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
  ctx.fillStyle=color;
  ctx.fillText(value,x,y,width);
}

function gem(ctx,x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);
  ctx.closePath();ctx.fill();
}

// The two blades are mirrored around the centre of the composition. Only the
// tips extend during an entrance. No masks, canvas readbacks or particle emitters.
function wings(ctx,y,radius,span,color) {
  ctx.strokeStyle=color;ctx.lineWidth=.65;
  ctx.beginPath();
  for(const side of [-1,1]) {
    const tip=side*radius, start=side*(radius-span);
    ctx.moveTo(start,y);ctx.lineTo(tip-side*6,y);ctx.lineTo(tip,y-3);
    ctx.moveTo(tip-side*16,y+2);ctx.lineTo(tip-side*7,y+2);ctx.lineTo(tip-side*5,y+1);
    ctx.moveTo(tip-side*7,y);ctx.lineTo(tip-side*3,y+4);
  }
  ctx.stroke();
  gem(ctx,0,y,2.4,color);
  gem(ctx,0,y,1,ink);
}

export function bossMessage(g, boss, en=getLanguage()==='en') {
  const cue=g.bossCue;
  const age=cue ? g.floorT-cue.at : Infinity;
  const won=g.practiceResult==='won' && boss?.isBoss;
  if (won || (cue?.kind==='victory' && age>=0 && age<2.6)) {
    const id=won?boss.type:cue.id;
    return {kind:'victory',id,name:(id===KUM?KUM_DEF:MONSTERS[id]).name,age:won?0:age};
  }
  if (!boss?.isBoss || boss.dead || g.practiceResult==='lost') return null;
  const id=boss.type;
  const phase=boss.phase || 1;
  const phases=boss.def.phases || 1;
  const cast=boss.cast;
  const active=cue?.id===id && age>=0 && age<(cue.kind==='phase'?1.65:2.25);
  const base={id,name:boss.def.name,phase,phases,transition:active && cue.kind==='phase',age:active?age:0};
  // A live dodge instruction takes precedence over every title card.
  const charging=boss.state==='charge';
  if ((charging || boss.state==='wind') && cast?.hint && !cast.cancelled) {
    const progress=charging ? cast.at/Math.max(.01,cast.length) :
      1-boss.wind/Math.max(.01,cast.windup ?? boss.def.attack.windup);
    const inPath=id===KUM ? !!g.player && kumDanger(cast,g.player.x,g.player.y) : !!(cast.zones && g.player && !cast.hit && dangerAt(cast,g.player.x,g.player.y));
    return {...base,kind:charging?'charge':'wind',title:en?cast.nameEn:cast.name,
      hint:en?cast.hintEn:cast.hint,progress:Math.max(0,Math.min(1,progress)),
      finisher:!!cast.finisher,
      inPath,status:inPath?(en?'IN PATH':'DALAM SASARAN'):(en?'CLEAR OF PATH':'DI LUAR SASARAN'),color:cast.color};
  }
  if(id===KUM && active && cue.kind==='heal'){
    return {...base,kind:'heal',title:(en?'Healed to 75% · Giant damage +':'Pulih ke 75% · Serangan raksasa +')+kumBonus(boss.healsUsed)+'%'};
  }
  if (boss.state==='attack' && boss.recovery>0) {
    const expires=Math.max(.01,cast?.recovery || boss.recovery);
    return {...base,kind:'recovery',title:(en?'Damage +':'Serangan +')+Math.round(RECOVERY_BONUS*100)+'%',
      progress:Math.min(1,boss.recovery/expires),hint:(en?'Opening  ':'Celah  ')+(Math.ceil(boss.recovery*10)/10).toFixed(1)+' s'};
  }
  const kind=active?cue.kind:'health';
  const cry=kind==='phase'?(phaseCries[phase]?.[en?1:0]||''):'';
  return {...base,kind,title:kind==='phase'?(en?'Phase ':'Fase ')+numerals[phase]+(cry?' · '+cry:''):titles[id]?.[en?1:0]};
}

export function drawBoss(ctx,g,boss,trail) {
  const en=getLanguage()==='en';
  const msg=bossMessage(g,boss,en);
  if (!msg) return false;
  const tone=titles[msg.id]?.[2] || GOLD;
  const reduced=g.app.data.settings.reducedMotion;
  const enter=reduced?1:1-Math.pow(Math.max(0,1-msg.age*3.6),3);
  ctx.save();
  ctx.translate(240,0);
  ctx.textAlign='center';ctx.textBaseline='middle';
  if (msg.kind==='victory') {
    const practice=g.practiceResult==='won';
    if (!practice)ctx.globalAlpha=Math.min(1,(2.6-msg.age)*3);
    ctx.translate(0,practice?66:21);
    ctx.fillStyle='rgba(7,11,15,.94)';ctx.fillRect(-108,-20,216,40);
    ctx.strokeStyle='rgba(229,190,121,.35)';ctx.lineWidth=.8;ctx.strokeRect(-106,-18,212,36);
    for(const side of [-1,1]) {
      ctx.save();ctx.scale(1,side);wings(ctx,19,105,96,GOLD);ctx.restore();
    }
    text(ctx,msg.id===KUM?(en?'SEAL BROKEN':'SEGEL TERBUKA'):practice?(en?'PRACTICE WON':'LATIHAN BERHASIL'):(en?'VICTORY':'KEMENANGAN'),0,-8.5,152,7.2,GOLD);
    text(ctx,msg.name,0,5.5,180,13.4,'#fff1d5',true);
    ctx.restore();
    return true;
  }
  const warning=msg.kind==='wind'||msg.kind==='charge';
  const panel=warning||msg.kind==='recovery';
  const announce=msg.kind==='intro'||msg.kind==='phase'||msg.kind==='heal';
  const hp=Math.max(0,Math.min(1,boss.hp/boss.maxHp));
  const enraged=msg.phase>=2;
  // Brief atmospheric flash along the upper edge on a phase shift.
  if (msg.transition && !reduced && msg.age<.65) {
    const flash=(1-msg.age/.65)*.22;
    ctx.save();
    ctx.globalAlpha=flash;
    ctx.fillStyle=tone;
    ctx.fillRect(-240,0,480,34);
    ctx.restore();
  }
  ctx.fillStyle='rgba(6,9,13,.93)';
  ctx.beginPath();
  ctx.moveTo(-108,0);ctx.lineTo(108,0);ctx.lineTo(99,24);ctx.lineTo(88,28);
  ctx.lineTo(-88,28);ctx.lineTo(-99,24);ctx.closePath();ctx.fill();
  ctx.strokeStyle=enraged?tone:'rgba(229,190,121,.34)';
  ctx.lineWidth=enraged?.95:.65;
  ctx.stroke();
  const boosted=msg.id===KUM && boss.healsUsed>0;
  text(ctx,msg.name,0,9.5,116,11.2,boosted?'#ffae83':'#fff0cf',true);
  const phaseLabel=msg.transition ? (en?'PHASE ':'FASE ')+numerals[msg.phase] : numerals[msg.phase]+' / '+numerals[msg.phases];
  if(boosted)text(ctx,(en?'DMG +':'ATK +')+kumBonus(boss.healsUsed)+'%',-78,9.5,42,7.5,'#ff9475');
  else text(ctx,phaseLabel,-78,9.5,36,7.5,tone);
  const percent=msg.id===KUM && boss.healsUsed && boss.hp===Math.round(boss.maxHp*.75)?75:Math.ceil(hp*100);
  text(ctx,percent+'%',78,9.5,32,7.5,'#ffe8c1');
  ctx.fillStyle=enraged?tone:'#856346';ctx.fillRect(-92,16.5,184,7.5);
  ctx.fillStyle='#241416';ctx.fillRect(-91.2,17.2,182.4,6.1);
  ctx.fillStyle='#ffd291';ctx.fillRect(-90.5,17.8,181*Math.max(hp,Math.min(1,trail||0)),5);
  ctx.fillStyle=msg.phase>=3?'#941e42':'#a22827';ctx.fillRect(-90.5,17.8,181*hp,5);
  ctx.fillStyle=msg.phase>=3?'#db3c62':'#e14f39';ctx.fillRect(-90.5,17.8,181*hp,2.2);
  ctx.fillStyle='#ffbf82';ctx.fillRect(-90.5,17.8,181*hp,.7);
  if(msg.id===KUM){
    for(let i=0;i<KUM_HEALS;i++){
      const ready=i<KUM_HEALS-(boss.healsUsed||0),x=-44+i*8;
      gem(ctx,x,20.3,3.7,ink);
      gem(ctx,x,20.3,2.9,ready?'#ffcb86':'#654639');
      gem(ctx,x,20.3,1.9,ready?'#ff2018':'#281816');
    }
  }
  for(const side of [-1,1]) {
    gem(ctx,side*93,20.3,4.2,GOLD);gem(ctx,side*93,20.3,2.1,ink);gem(ctx,side*93,20.3,1.1,tone);
  }
  for(let i=1;i<msg.phases;i++){
    const x=90.5-181*i/msg.phases;
    ctx.fillStyle=ink;ctx.fillRect(x-.85,16.5,1.7,7.5);
    const broken=i<msg.phase;
    gem(ctx,x,17,2.4,broken?'#5a3d36':GOLD);
    gem(ctx,x,17,1.2,broken?'#2c1b18':tone);
  }
  if (msg.transition || msg.kind==='intro') {
    // Short phase flourish runs above the warning, even during a live cast.
    for (const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);
      ctx.strokeStyle=tone;ctx.lineWidth=.72;
      ctx.beginPath();
      ctx.moveTo(97,20.3);ctx.lineTo(102,20.3);ctx.lineTo(112+10*enter,9.5);
      ctx.lineTo(108+10*enter,9.5);ctx.lineTo(104,13.5);ctx.stroke();
      gem(ctx,103+6*enter,23,1.3,tone);
      ctx.restore();
    }
  }
  if (panel || announce) {
    const width=panel?104:94;
    ctx.fillStyle='rgba(7,11,16,.93)';ctx.fillRect(-width,27,width*2,warning?23:panel?17:17);
    if (warning && msg.finisher) {
      ctx.strokeStyle=msg.color||GOLD;ctx.lineWidth=.75;
      ctx.strokeRect(-width+.5,27.5,width*2-1,22);
    }
    if (panel) {
      const color=warning?msg.color||'#ffba82':'#95e6cf';
      text(ctx,msg.title,-53,34,92,7.9,color,true);
      text(ctx,msg.hint,50,34,98,7.4,'#fff2dc');
      gem(ctx,-3,34,1.6,GOLD);
      if (warning) {
        const signal=msg.inPath?'#ffd196':'#a6dfc3';
        text(ctx,msg.status,0,44,102,6.6,signal);
        // Arrowheads point inward only when this cast covers the player.
        // A gap is local to this pattern; other creatures can still attack.
        for(const side of [-1,1]) {
          const start=side*(msg.inPath?44:40),tip=side*(msg.inPath?40:44);
          ctx.beginPath();ctx.moveTo(start,41.8);ctx.lineTo(tip,44);ctx.lineTo(start,46.2);
          ctx.strokeStyle=signal;ctx.lineWidth=.95;ctx.stroke();
        }
      }
      const y=warning?49:42;
      ctx.fillStyle='#4c4239';ctx.fillRect(-width,y,width*2,1.5);
      ctx.fillStyle=color;ctx.fillRect(-width,y,width*2*msg.progress,1.5);
    } else {
      text(ctx,msg.title,0,34.5,176,8.8,tone,true);
      wings(ctx,44,78+enter*18,68+enter*18,GOLD);
    }
  }
  ctx.restore();
  return true;
}
