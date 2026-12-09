import { getFontScale } from './ui.js';
import { getLanguage } from './i18n.js';
import { RECOVERY_BONUS } from './boss-moves.js';
import { dangerAt } from './boss-patterns.js';
import { MONSTERS } from './data/monsters.js';

// Epithets belong to the fictional encounters, not the folklore descriptions.
const titles = {
  buto_ijo: ['Penagih Janji','Keeper of the Debt','#d5e896'],
  rangda: ['Topeng Senja','Mask of Dusk','#ffb99b'],
  sundel_bolong: ['Ratapan Tanpa Akhir','The Endless Lament','#c7dedf'],
  bujang_ganong: ['Patih Seribu Langkah','Minister of a Thousand Steps','#ffb67e'],
  nyai_roro_kidul: ['Ratu Laut Selatan','Queen of the Southern Sea','#8ce5d2'],
  batara_kala: ['Pemangsa Waktu','Devourer of Time','#e2b7ff'],
};
const numerals = ['', 'I', 'II', 'III'];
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
    return {kind:'victory',id,name:MONSTERS[id].name,age:won?0:age};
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
    const inPath=!!(cast.zones && g.player && !cast.hit && dangerAt(cast,g.player.x,g.player.y));
    return {...base,kind:charging?'charge':'wind',title:en?cast.nameEn:cast.name,
      hint:en?cast.hintEn:cast.hint,progress:Math.max(0,Math.min(1,progress)),
      inPath,status:inPath?(en?'IN PATH':'DALAM SASARAN'):(en?'CLEAR OF PATH':'DI LUAR SASARAN'),color:cast.color};
  }
  if (boss.state==='attack' && boss.recovery>0) {
    const expires=Math.max(.01,cast?.recovery || boss.recovery);
    return {...base,kind:'recovery',title:(en?'Damage +':'Serangan +')+Math.round(RECOVERY_BONUS*100)+'%',
      progress:Math.min(1,boss.recovery/expires),hint:(en?'Opening  ':'Celah  ')+(Math.ceil(boss.recovery*10)/10).toFixed(1)+' s'};
  }
  const kind=active?cue.kind:'health';
  return {...base,kind,title:kind==='phase'?(en?'Phase ':'Fase ')+numerals[phase]:titles[id]?.[en?1:0]};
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
    ctx.fillStyle='rgba(7,11,15,.93)';ctx.fillRect(-101,-19,202,38);
    for(const side of [-1,1]) {
      ctx.save();ctx.scale(1,side);wings(ctx,18,99,90,GOLD);ctx.restore();
    }
    text(ctx,practice?(en?'PRACTICE WON':'LATIHAN BERHASIL'):(en?'VICTORY':'KEMENANGAN'),0,-8,148,7.2,GOLD);
    text(ctx,msg.name,0,5,174,13,'#fff1d5',true);
    ctx.restore();
    return true;
  }
  const warning=msg.kind==='wind'||msg.kind==='charge';
  const panel=warning||msg.kind==='recovery';
  const announce=msg.kind==='intro'||msg.kind==='phase';
  const hp=Math.max(0,Math.min(1,boss.hp/boss.maxHp));
  ctx.fillStyle='rgba(6,9,13,.91)';
  ctx.beginPath();
  ctx.moveTo(-100,0);ctx.lineTo(100,0);ctx.lineTo(92,24);ctx.lineTo(81,28);
  ctx.lineTo(-81,28);ctx.lineTo(-92,24);ctx.closePath();ctx.fill();
  text(ctx,msg.name,0,10,109,10.8,'#fff0cf',true);
  const phaseLabel=msg.transition ? (en?'PHASE ':'FASE ')+numerals[msg.phase] : numerals[msg.phase]+' / '+numerals[msg.phases];
  text(ctx,phaseLabel,-72,10,33,7.5,tone);
  text(ctx,Math.ceil(hp*100)+'%',72,10,30,7.5,'#ffe8c1');
  ctx.fillStyle='#856346';ctx.fillRect(-86,17,172,7);
  ctx.fillStyle='#261718';ctx.fillRect(-85.5,17.5,171,6);
  ctx.fillStyle='#ffd291';ctx.fillRect(-85,18,170*Math.max(hp,Math.min(1,trail||0)),5);
  ctx.fillStyle='#a22827';ctx.fillRect(-85,18,170*hp,5);
  ctx.fillStyle='#e14f39';ctx.fillRect(-85,18,170*hp,2.2);
  ctx.fillStyle='#ffab72';ctx.fillRect(-85,18,170*hp,.6);
  for(const side of [-1,1]) {
    gem(ctx,side*87,20.5,4,GOLD);gem(ctx,side*87,20.5,2,ink);gem(ctx,side*87,20.5,1,tone);
  }
  for(let i=1;i<msg.phases;i++){
    const x=85-170*i/msg.phases;
    ctx.fillStyle=ink;ctx.fillRect(x-.7,17,1.4,7);
    gem(ctx,x,17.5,2.2,i<msg.phase?'#956855':tone);
  }
  if (msg.transition || msg.kind==='intro') {
    // Short phase flourish runs above the warning, even during a live cast.
    for (const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);
      ctx.strokeStyle=tone;ctx.lineWidth=.58;
      ctx.beginPath();
      ctx.moveTo(91,20.5);ctx.lineTo(95,20.5);ctx.lineTo(105+8*enter,10);
      ctx.lineTo(102+8*enter,10);ctx.lineTo(98,14);ctx.stroke();
      gem(ctx,96+5*enter,23,1.1,tone);
      ctx.restore();
    }
  }
  if (panel || announce) {
    const width=panel?98:86;
    ctx.fillStyle='rgba(7,11,16,.92)';ctx.fillRect(-width,27,width*2,warning?23:panel?17:16);
    if (panel) {
      const color=warning?msg.color||'#ffba82':'#95e6cf';
      text(ctx,msg.title,-50,34,87,7.8,color,true);
      text(ctx,msg.hint,47,34,95,7.4,'#fff2dc');
      gem(ctx,-3,34,1.5,GOLD);
      if (warning) {
        const signal=msg.inPath?'#ffd196':'#a6dfc3';
        text(ctx,msg.status,0,44,98,6.6,signal);
        // Arrowheads point inward only when this cast covers the player.
        // A gap is local to this pattern; other creatures can still attack.
        for(const side of [-1,1]) {
          const start=side*(msg.inPath?42:39),tip=side*(msg.inPath?39:42);
          ctx.beginPath();ctx.moveTo(start,41.8);ctx.lineTo(tip,44);ctx.lineTo(start,46.2);
          ctx.strokeStyle=signal;ctx.lineWidth=.95;ctx.stroke();
        }
      }
      const y=warning?49:42;
      ctx.fillStyle='#4c4239';ctx.fillRect(-width,y,width*2,1.3);
      ctx.fillStyle=color;ctx.fillRect(-width,y,width*2*msg.progress,1.3);
    } else {
      text(ctx,msg.title,0,34,159,8.8,tone,true);
      wings(ctx,43,71+enter*17,62+enter*17,GOLD);
    }
  }
  ctx.restore();
  return true;
}
