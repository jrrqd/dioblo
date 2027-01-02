import { trialSkillKills, trialSkillStages, trialStage } from './trial-skills.js';
// Uji Pusaka is a short, isolated run. Persist the entrance snapshot, never
// a live hero beside a freshly regenerated floor (which would duplicate loot).
import {makeCharacter, CLASSES} from './classes.js';
import {UPGRADES} from './run-upgrades.js';
import {getLanguage,t} from './i18n.js';
import {SKILLS} from './skills.js';
import {SAVE_KEY} from './config.js';
import {
  isValidBlessing, blessingText, draftBlessings, blessingDamageMult,
  emitGameplayEvent,
} from './blessings-engine.js';
import {rollLegendary} from './legendaries.js';
import {canForge,stageObjectiveFor, grantClassLegendary, claimObjectiveReward} from './trial-encounters.js';

const key=SAVE_KEY+'.trial.1';
const floors=[1,2,4,5];

export function newTrial({cls,name,gender},seed=Math.floor(Math.random()*4294967296),opts={}){
  const hero=makeCharacter(cls,name,gender);
  if(cls==='satria'){
    hero.equipped.weapon=rollLegendary('keris_naga_sasra',5);
    hero.equipped.offhand=rollLegendary('tameng_garuda',5);
  }
  return {
    hero,
    seed:seed>>>0,
    phase:'draft',
    route:null,
    mode:opts.mode==='expedition'?'expedition':'standard',
    claimed:[],
    challengeDmgBonus:0,
  };
}

export function resumeTrial(){
  try {
    const r=JSON.parse(localStorage.getItem(key));
    if(r && r.hero?.skills && Array.isArray(r.hero.inv) && Number.isInteger(r.seed) && Object.hasOwn(CLASSES,r.hero.cls) &&
       floors.includes(r.hero.floor) && Array.isArray(r.hero.runUpgrades) &&
       r.hero.runUpgrades.every(id=>isValidBlessing(r.hero.cls,id) || UPGRADES[r.hero.cls].some(u=>u.id===id)) &&
       ['draft','route','event',null].includes(r.phase)){
      r.claimed=Array.isArray(r.claimed)?r.claimed:[];
      return r;
    }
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
  emitGameplayEvent(g,'trial.ended',{won,cls:g.char.cls,route:r.route,kills:g.char.kills,time:g.char.time});
}

export function giftText(ch,id,en){
  return blessingText(ch.cls,id,en);
}

export function draft(r){
  return draftBlessings(r,3);
}

export function eventFor(r){
  return ['altar','merchant','cache'][r.seed%3];
}

export function currentObjective(r,depth){
  return stageObjectiveFor(r,depth);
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
    g.say(g.chain+'×  ·  '+(en?'Dash ready · Cooldowns -3s':'Elakan siap · Jeda jurus -3 dtk'),'#8affed');
    g.audio.play('perfect');
  }
  const slot=trialSkillKills.indexOf(ch.kills);
  if(ch.kills>0 && slot>=0){
    const id=CLASSES[ch.cls].skills[slot];
    ch.skills[id]=1;
    g.say((en?'Unlocked · ':'Jurus baru · ')+t(SKILLS[id].name),'#ffde86');
    g.combatVfx.emit('rise',p.x,p.y,{radius:2,color:'#ffca59',life:.85});
    g.audio.play('levelup');
  }
}

export function trialDamage(g,e){
  return blessingDamageMult(g,e);
}

export function choose(g,phase,id){
  const r=g.trial,ch=g.char,p=g.player;
  if(!r || phase!==r.phase || p.dead)return false;
  r.claimed ||= [];
  if(phase==='draft'){
    if(!draft(r).includes(id))return false;
    ch.runUpgrades.push(id);
    p.refreshStats?.(false);
    r.phase=null;
    emitGameplayEvent(g,'trial.blessing_picked',{id,cls:ch.cls,count:ch.runUpgrades.length});
  }else if(phase==='route'){
    if(!['safe','wild','gauntlet'].includes(id))return false;
    claimObjectiveReward(g,1);
    r.route=id;
    if(id==='safe'){p.heal(p.stats.maxHp*.5);ch.potions.obat++;}
    else if(id==='gauntlet'){
      grantClassLegendary(g);
      r.challengeDmgBonus=Math.min(.45,(r.challengeDmgBonus||0)+.2);
    }
    advance(g,id==='safe'?2:4);
  }else if(phase==='event'){
    const event=eventFor(r);
    if(id!=='rest' && id!==event && id!=='relic_forge')return false;
    if(id==='relic_forge' && (event!=='merchant' || !canForge(ch) || ch.gold<60 ||
        r.claimed.includes('relic_forge')))return false;
    if(id==='merchant' && ch.gold<40)return false;
    claimObjectiveReward(g,g.depth);
    if(id==='rest')p.heal(p.stats.maxHp*.35);
    else if(id==='relic_forge'){
      ch.gold-=60;
      r.claimed.push('relic_forge');
      grantClassLegendary(g);
    }else if(id!==event)return false;
    else if(id==='altar'){p.hp=Math.max(1,Math.ceil(p.hp*.7));r.pact=true;}
    else if(id==='merchant'){
      ch.gold-=40;ch.potions.obat+=3;
    }else {ch.potions.bai+=2;r.haste=true;grantClassLegendary(g);}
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
  g.char.skills[CLASSES[g.char.cls].skills[trialSkillStages.indexOf(trialStage(depth))]]=1;
  r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
  g.seed=r.seed;
  g.player.mana=g.player.stats.maxMana;
  g.stormUntil=g.chainUntil=g.chain=g.guardUntil=g.hitStop=0;
  g.player.skillCds={};g.player.dashCd=0;
  g.enterFloor();
}
