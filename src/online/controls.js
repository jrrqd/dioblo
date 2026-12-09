import { CLASSES } from '../classes.js';
import { SKILLS } from '../skills.js';
import { setSkillTile } from '../skill-art.js';
import { t } from '../i18n.js';

function element(tag,className,label) {
  const e=document.createElement(tag);e.className=className;
  if(label)e.textContent=label;return e;
}
export class OnlineControls {
  constructor(game) {
    this.game=game;this.en=game.app.data.settings.language==='en';
    const en=this.en;
    this.root=element('section','online-expedition');
    this.root.setAttribute('aria-label',en?'Online expedition':'Ekspedisi daring');
    const style=element('link','');style.rel='stylesheet';style.href=new URL('./controls.css',import.meta.url).href;
    this.root.append(style);
    const head=element('div','online-party-head'), bar=element('div','online-party-vitals');
    this.status=element('span','online-party-status');this.vitals=element('span','');
    this.hp=element('meter','');this.mana=element('meter','mana');this.hp.setAttribute('aria-label',en?'Health':'Darah');
    this.mana.setAttribute('aria-label',en?'Spirit':'Roh');bar.append(this.hp,this.mana,this.vitals);
    const exit=element('button','online-exit',en?'Leave room':'Keluar ruang');exit.onclick=()=>game.leave();
    this.party=element('details','online-party');this.roster=element('div','');this.gear=element('div','online-party-gear');
    this.summary=element('summary','');this.party.append(this.summary,this.roster,this.gear);
    this.map=element('button','online-map',en?'Map':'Peta');this.map.type='button';
    this.map.onclick=()=>game.toggleMap();this.map.setAttribute('aria-pressed','false');
    head.append(this.party,this.status,this.map,exit);this.root.append(head,bar);
    this.actions=element('div','online-actions');this.root.append(this.actions);
    this.skillButtons=[];this.skillTimes=[];
    const button=(label,key,handler,held=false)=>{
      const b=element('button','online-action',label);
      b.type='button';b.setAttribute('aria-label',label+' ('+key+')');b.title=label+' · '+key;
      if(held){
        b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);handler();game.app.input.pressPointer(e.pointerId,'attack');};
        b.onlostpointercapture=e=>game.app.input.releasePointer(e.pointerId);
        b.onclick=e=>{if(!e.detail)handler();};
      }else b.onclick=handler;
      this.actions.append(b);return b;
    };
    for (const [i,id] of CLASSES[game.char.cls].skills.entries()) {
      const b=button(t(SKILLS[id].name),'ZXCVB'[i],()=>game.act({skill:i}));
      b.textContent='';b.classList.add('online-skill');
      const icon=element('span','online-skill-art');setSkillTile(icon,game.char.cls,i);
      const time=element('b','online-skill-time');this.skillTimes.push(time);
      b.append(icon,element('small','', 'ZXCVB'[i]),time);this.skillButtons.push(b);
    }
    button(en?'Attack':'Serang','J',()=>game.act({attack:true}),true);
    button(en?'Dodge':'Elak','Shift',()=>game.act({dash:true}));
    this.heal=button(en?'Heal':'Obat','Q',()=>game.act({potion:'obat'}));
    this.drink=button(en?'Spirit':'Roh','2',()=>game.act({potion:'bai'}));
    this.interact=button(en?'Interact':'Gunakan','F',()=>game.act({interact:true}));
    this.notice=element('div','online-notice');this.notice.setAttribute('role','status');
    this.root.append(this.notice);
    document.body.append(this.root);
  }
  refresh(s,hero) {
    const en=this.en,players=s.players;
    this.summary.textContent=s.room+' · '+players.filter(p=>p.online).length+' '+(en?'online':'daring');
    this.roster.replaceChildren(...players.map(p=>element('div','',p.name+' · '+p.cls+' · Lv '+p.level+(p.dead?' ('+(en?'fallen':'gugur')+')':p.online?'':' ('+(en?'away':'jauh')+')'))));
    const equipment=Object.values(hero.equipped||{}).filter(Boolean).join(' · ');
    this.gear.textContent='XP '+hero.xp+'/'+hero.xpNext+' · '+hero.kills+' '+(en?'kills':'kalah')+(equipment?' · '+equipment:'');
    this.vitals.textContent=(en?'Floor ':'Lantai ')+s.depth+' · Lv '+hero.level+' · XP '+hero.xp+'/'+hero.xpNext+' · '+hero.hp+'/'+hero.maxHp+' HP · '+hero.mana+'/'+hero.maxMana+' '+(en?'spirit':'roh')+' · '+hero.gold+' '+(en?'gold':'koin');
    this.hp.max=hero.maxHp;this.hp.value=hero.hp;this.mana.max=hero.maxMana;this.mana.value=hero.mana;
    for(const [i,b] of this.skillButtons.entries()) {
      const skill=hero.skills?.[i];if(!skill)continue;
      const locked=hero.level<skill.unlockAt,cooldown=Math.max(0,(skill.readyAt-s.tick)/20);
      const label=t(SKILLS[CLASSES[hero.cls].skills[i]].name);
      const badge=locked?'Lv '+skill.unlockAt:cooldown?Math.ceil(cooldown)+'s':'';
      this.skillTimes[i].textContent=badge;
      b.disabled=hero.dead||locked||hero.mana<skill.mana||cooldown>0;
      b.title=label+' · '+(badge||'ZXCVB'[i]);
      b.setAttribute('aria-label',b.title);
    }
    this.heal.disabled=hero.dead || hero.potions?.obat===0;
    this.drink.disabled=hero.dead || hero.potions?.bai===0;
    this.actions.hidden=hero.dead||this.game.showMap;
    let notice='';
    if(hero.dead)notice=en?'Your hero has fallen. Leave the room to choose a new hero.':'Pahlawanmu gugur. Keluar untuk memilih pahlawan baru.';
    else if(hero.warded)notice=en?'The entrance protects you until you move or act.':'Gerbang melindungimu sampai kamu bergerak atau bertindak.';
    if(this.notice.textContent!==notice)this.notice.textContent=notice;
  }
  connection(status){
    this.status.textContent=status==='retry'?(this.en?'Reconnecting…':'Menyambung kembali…'):status==='expired'?(this.en?'Session ended':'Sesi berakhir'):'';
    if(status==='expired')this.actions.hidden=true;
  }
  dispose(){this.root.remove();}
}
