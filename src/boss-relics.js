import { paintRelic } from './reward-art.js';
// Boss trophies use existing, unrestricted equipment slots. The suffix names
// the defeated lord so every itemName() surface and old saves agree.
import { baseById, itemName, nextUid } from './items.js';
import { getLanguage } from './i18n.js';
import { getFontScale } from './ui.js';
import { W } from './config.js';

const relics = {
  kumbookarno:     ['jimat',  {hpFlat:24,dmgPct:12,armor:10}],
  buto_ijo:        ['jimat',  {hpFlat:24, armor:12, lifeOnKill:3}],
  sundel_bolong:   ['cincin', {hpFlat:18, critChance:7, lifeOnHit:2}],
  rangda:          ['cincin', {manaFlat:24, dmgPct:14, cdr:12}],
  bujang_ganong:   ['kalung', {dmgPct:18, critChance:9, moveSpeed:10}],
  nyai_roro_kidul: ['jimat',  {manaFlat:36, hpFlat:42, manaCost:16}],
  batara_kala:     ['cincin', {hpFlat:54, dmgPct:24, resAll:12}],
};

export function awardRelic(game,enemy) {
  if(enemy.relicAwarded)return;
  const [base,stats]=relics[enemy.type] || ['jimat',{hpFlat:24,dmgPct:12,armor:10}];
  const template=baseById(base);
  const affixes=Object.entries(stats).map(([stat,value],index)=>({
    id:enemy.type+'_'+stat,stat,value,kind:index===0?'suffix':'relic',name:enemy.def.name,
  }));
  const item={
    uid:nextUid(),base,slot:template.slot,name:template.name+' '+enemy.def.name,
    rarity:'merah',ilvl:game.depth,affixes,pamor:null,setId:null,relicOf:enemy.type,
  };
  // The ordinary loot remains on the floor. A trophy is secured immediately,
  // even when the last bag slot fills on the same tick as the kill.
  const stashed=game.char.inv.length>=20;
  const destination=stashed ? (game.trial ? (game.trial.stash ||= []) : game.app.data.stash) : game.char.inv;
  destination.unshift(item);
  enemy.relicAwarded=true;
  game.app.persist();
  game.relicNotice={id:enemy.type,name:itemName(item),stashed,time:4.5};
  game.audio.play('treasure');
  game.combatVfx.emit('rise',enemy.x,enemy.y,{color:'#ffd580',radius:1.8,life:.96});
  game.combatVfx.emit('gather',game.player.x,game.player.y,{color:'#ffe0a0',radius:1,life:.62});
}

export function drawRelicNotice(ctx,notice) {
  const english=getLanguage()==='en';
  const line=notice.stashed
    ? (english?'BAG FULL  ·  RELIC SENT TO STASH':'TAS PENUH  ·  PUSAKA MASUK LUMBUNG')
    : (english?'RELIC IN BAG':'PUSAKA DI TAS');
  const scale=Math.min(1.3,getFontScale());
  ctx.save();
  ctx.globalAlpha=Math.min(1,notice.time*3);
  ctx.translate(W/2,63);
  ctx.beginPath();
  ctx.moveTo(-108,0);ctx.lineTo(-97,-15);ctx.lineTo(97,-15);
  ctx.lineTo(108,0);ctx.lineTo(97,15);ctx.lineTo(-97,15);ctx.closePath();
  ctx.fillStyle='rgba(17,11,12,.94)';ctx.fill();
  ctx.lineWidth=.7;ctx.strokeStyle='#b98f52';ctx.stroke();
  // The same seal marks victories in the Primbon index.
  for (const side of [-1,1]) {
    ctx.save();ctx.scale(side,1);
    ctx.strokeStyle='#a17a43';ctx.lineWidth=.65;
    ctx.beginPath();ctx.moveTo(73,-12);ctx.lineTo(95,-12);ctx.lineTo(103,0);ctx.lineTo(95,12);ctx.lineTo(73,12);ctx.stroke();
    ctx.translate(94,0);ctx.rotate(Math.PI/4);ctx.fillStyle='#edc47c';ctx.fillRect(-3,-3,6,6);
    ctx.fillStyle='#321817';ctx.fillRect(-1.6,-1.6,3.2,3.2);ctx.restore();
  }
  paintRelic(ctx,notice.id,-91,0,18);
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillStyle='#dbb980';ctx.font='600 '+6.7*scale+'px system-ui,sans-serif';
  ctx.fillText(line,0,-6,170);
  ctx.fillStyle='#ffebbf';ctx.font='bold '+10*scale+'px Georgia,serif';
  ctx.fillText(notice.name,0,5,172);
  ctx.restore();
}
