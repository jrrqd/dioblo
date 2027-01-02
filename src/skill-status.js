import { CLASSES } from './classes.js';
import { SKILLS } from './skills.js';
import { trialSkillKills, trialSkillStages } from './trial-skills.js';

// Read the same rank, costs and timers as casting. The reason for a lock
// explains how to unlock the slot, never grants a skill or spends Spirit.
export function skillStatus(g,index,out={}) {
  const {char,player}=g;
  const id=CLASSES[char.cls].skills[index],def=SKILLS[id];
  const rank=char.skills[id]||0,online=g.own?.skills?.[index];
  const cost=online?.mana ?? player.skillCost(def);
  const cd=rank?Math.max(0,player.skillCds[id]||0):0;
  const missing=rank&&!cd?Math.max(0,Math.ceil(cost-player.mana)):0;
  let state='ready',amount=0;
  if(!rank){
    if(online){state='level';amount=online.unlockAt}
    else if(g.trial&&trialSkillKills[index]){state='kills';amount=trialSkillKills[index]}
    else if(g.trial&&trialSkillStages[index]){state='stage';amount=trialSkillStages[index]}
    else if(!g.trial&&char.level<def.unlockAt){state='level';amount=def.unlockAt}
    else state='book';
  }else if(cd){state='cooldown';amount=Math.ceil(cd)}
  else if(missing){state='spirit';amount=missing}
  out.id=id;out.rank=rank;out.cost=cost;out.state=state;out.amount=amount;
  out.remaining=cd?Math.min(1,cd/(player.skillDurations[id]||cd)):0;
  return out;
}

export function skillBadge({state,amount:n},en){
  switch(state){
    case 'level':return 'Lv '+n;
    case 'stage':return (en?'Trial ':'Uji ')+n;
    case 'kills':return n+' KO';
    case 'book':return 'Kitab';
    case 'cooldown':return n+(en?' s':' dtk');
    case 'spirit':return '−'+n+(en?' Spirit':' Roh');
    default:return '';
  }
}
export function skillDetail({state,amount:n},en){
  switch(state){
    case 'level':return (en?'Requires level ':'Perlu level ')+n;
    case 'stage':return (en?'Reach stage ':'Capai tahap ')+n;
    case 'kills':return en?'Defeat '+n+' enemies':'Kalahkan '+n+' musuh';
    case 'book':return en?'Learn at Kitab':'Pelajari di Kitab';
    case 'cooldown':return en?'Cooldown · '+n+' s':'Jeda · '+n+' dtk';
    case 'spirit':return en?'Need '+n+' more Spirit':'Kurang '+n+' Roh';
    default:return en?'Ready':'Siap';
  }
}
