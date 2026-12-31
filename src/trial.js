// Uji Pusaka is a short, isolated run. Persist the entrance snapshot, never
// a live hero beside a freshly regenerated floor (which would duplicate loot).
import {makeCharacter, CLASSES} from './classes.js';
import {mulberry32} from './dungeon.js';
import {UPGRADES} from './run-upgrades.js';
import {getLanguage,t} from './i18n.js';
import {SKILLS} from './skills.js';
import {plainItem} from './plain-item.js';
import {SAVE_KEY} from './config.js';

const key=SAVE_KEY+'.trial.1';
const floors=[1,2,4,5];
export function newTrial({cls,name,gender},seed=Math.floor(Math.random()*4294967296)){
  const hero=makeCharacter(cls,name,gender);
  if(cls==='satria'){
    hero.equipped.weapon={...plainItem('keris'),trialRelic:'naga',rarity:'merah',
      pamor:{name:'Naga Sasra',stat:'dmgFlat',value:4}};
    hero.equipped.offhand={...plainItem('tameng'),trialRelic:'garuda',rarity:'merah',
      pamor:{name:'Garuda',stat:'critChance',value:6}};
  }
  return {hero,seed,phase:'draft',route:null};
}
export function resumeTrial(){
  try {
    const r=JSON.parse(localStorage.getItem(key));
    if(r && r.hero?.skills && Array.isArray(r.hero.inv) && Number.isInteger(r.seed) && Object.hasOwn(CLASSES,r.hero.cls) &&
       floors.includes(r.hero.floor) && Array.isArray(r.hero.runUpgrades) &&
       r.hero.runUpgrades.every(id=>Object.hasOwn(gifts,id) || UPGRADES[r.hero.cls].some(u=>u.id===id)) &&
       ['draft','route','event',null].includes(r.phase))return r;
  } catch {}
  return null;
}
export function checkpoint(g){
  const r=g.trial;
  Object.assign(r.hero,{hp:g.player.hp,mana:g.player.mana,hasSavedVitals:true});
  try {
    localStorage.setItem(key,JSON.stringify(r));
    g.unsaved=false;
  } catch {g.unsaved=true;}
}
export function endTrial(g,won){
  const r=g.trial;
  if(r.phase==='result')return;
  g.trial.phase='result';
  g.trial.won=won;
  g.showInv=g.showMap=false;
  try {localStorage.removeItem(key);} catch {}
  if(won){
    try {
      const recordKey=key+'.best.'+g.char.cls+'.'+r.route+'.'+g.app.data.settings.difficulty;
      const best=Number(localStorage.getItem(recordKey));
      const time=Math.ceil(g.char.time);
      r.record=time>0 && (!best || time<best);
      if(r.record)localStorage.setItem(recordKey,String(time));
      r.bestTime=r.record?time:best;
    } catch { r.record=false; }
    g.audio.play('levelup');
  }
}
const gifts={
  blood:['Taring Kala','Kala’s Fang','Tiap musuh tumbang memulihkan 4% Darah.','Restore 4% health per kill.'],
  hunt:['Mata Garuda','Garuda’s Eye','Serangan +50% saat Darah di atas 70%.','Deal 50% more damage above 70% health.'],
  storm:['Kilat Balik','Storm Step','Selama 2 detik setelah elakan, serangan +65%.','Deal 65% more damage for 2s after a dash.'],
  ember:['Bara Akhir','Last Ember','Serangan +80% ke musuh di bawah 35% Darah.','Deal 80% more damage to foes below 35% health.'],
  spring:['Mata Air','Wellspring','Tiap serangan memulihkan 2 Roh.','Restore 2 spirit per hit.'],
  ward:['Kulit Batu','Stone Skin','Terima 20% lebih sedikit kerusakan.','Take 20% less damage.'],
};
const english={
  wide:['Steel Arc','Increase slash reach by 25%.'],finisher:['Sever','Third hit deals 60% more damage.'],
  pierce:['Throughshot','Arrows pierce one more enemy.'],venom:['Lingering Venom','Poison lasts 2s longer.'],
  bounce:['Soul Echo','Main shots bounce to another foe.'],thrift:['Ritual Breath','Skills cost 20% less spirit.']
};
export function giftText(ch,id,en){
  if(gifts[id])return [gifts[id][+en],gifts[id][2+Number(en)]];
  const def=UPGRADES[ch.cls].find(x=>x.id===id);
  if(!en)return [def.name,def.desc];
  if(ch.cls==='pesilat')return id==='wide'?['Mist Ring','Increase reach by 18%.']:['Fourth Bell','Fourth hit deals 45% more damage.'];
  return english[id];
}
export function draft(r){
  const ch=r.hero,picked=ch.runUpgrades;
  const rng=mulberry32(r.seed^0x2154);
  const pool=Object.keys(gifts).filter(id=>!picked.includes(id));
  const ids=UPGRADES[ch.cls].map(x=>x.id).filter(id=>!picked.includes(id));
  while(ids.length<3)ids.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
  return ids;
}
export function eventFor(r){
  return ['altar','merchant','cache'][r.seed%3];
}
// The first two lanterns earn the class's last two techniques. Fast kills
// still pay off after both unlocks, including when the guardian has adds.
export function trialKill(g){
  const ch=g.char,p=g.player,en=getLanguage()==='en';
  if(p.dead)return;
  if(ch.runUpgrades.includes('blood'))p.heal(p.stats.maxHp*.04);
  g.chain=g.floorT<g.chainUntil?g.chain+1:1;
  g.chainUntil=g.floorT+6;
  g.trial.bestChain=Math.max(g.trial.bestChain||0,g.chain);
  if(g.chain%3===0){
    p.dashCd=0;
    for(const id in p.skillCds)p.skillCds[id]=Math.max(0,p.skillCds[id]-3);
    g.combatVfx.emit('ring',p.x,p.y,{radius:1.8,color:'#8affed',life:.4});
    g.say(g.chain+'×  ·  '+(en?'Dash ready · Cooldowns −3s':'Elakan siap · Jeda jurus −3 dtk'),'#8affed');
    g.audio.play('perfect');
  }
  if(ch.kills===5 || ch.kills===10){
    const id=CLASSES[ch.cls].skills[ch.kills===5?3:4];
    ch.skills[id]=1;
    g.say((en?'Unlocked · ':'Jurus baru · ')+t(SKILLS[id].name),'#ffde86');
    g.combatVfx.emit('rise',p.x,p.y,{radius:2,color:'#ffca59',life:.85});
    g.audio.play('levelup');
  }
}
export function trialDamage(g,e){
  const a=g.char.runUpgrades,p=g.player;
  let bonus=g.trial.route==='wild' ? .35 : 0;
  if(a.includes('hunt') && p.hp>p.stats.maxHp*.7)bonus+=.5;
  if(a.includes('storm') && g.stormUntil>g.floorT)bonus+=.65;
  if(a.includes('ember') && e.hp<e.maxHp*.35)bonus+=.8;
  if(g.trial.pact)bonus+=.3;
  return 1+bonus;
}
export function choose(g,phase,id){
  const r=g.trial,ch=g.char,p=g.player;
  if(!r || phase!==r.phase || p.dead)return false;
  if(phase==='draft'){
    if(!draft(r).includes(id))return false;
    ch.runUpgrades.push(id);
    r.phase=null;
    g.combatVfx.emit('rise',p.x,p.y,{radius:1.6,color:'#ffdb81',life:.7});
  }else if(phase==='route'){
    if(!['safe','wild'].includes(id))return false;
    r.route=id;
    if(id==='safe'){p.heal(p.stats.maxHp*.5);ch.potions.obat++;}
    advance(g,id==='safe'?2:4);
  }else if(phase==='event'){
    const event=eventFor(r);
    if(id==='rest')p.heal(p.stats.maxHp*.35);
    else if(id!==event)return false;
    else if(id==='altar'){p.hp=Math.max(1,Math.ceil(p.hp*.7));r.pact=true;}
    else if(id==='merchant'){
      if(ch.gold<40)return false;
      ch.gold-=40;ch.potions.obat+=3;
    }else {ch.potions.bai+=2;r.haste=true;}
    advance(g,5);
  }else return false;
  checkpoint(g);
  g.audio.play('treasure');
  return true;
}
function advance(g,depth){
  const r=g.trial;
  r.phase='draft';
  g.char.floor=g.char.deepest=g.depth=depth;
  g.char.skills[CLASSES[g.char.cls].skills[depth===5?2:1]]=1;
  r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
  g.seed=r.seed;
  g.player.mana=g.player.stats.maxMana;
  g.stormUntil=g.chainUntil=g.chain=g.guardUntil=g.hitStop=0;
  g.player.skillCds={};g.player.dashCd=0;
  g.enterFloor();
}
