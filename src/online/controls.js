import { selectRoute } from '../floor-chart.js';
import { CLASSES } from '../classes.js';
import { SKILLS } from '../skills.js';
import { t } from '../i18n.js';

function element(tag,className,label) {
  const e=document.createElement(tag);e.className=className;
  if(label)e.textContent=label;return e;
}
function textIfChanged(node,value) {
  if(node.textContent!==value)node.textContent=value;
}
function disabledIfChanged(node,value) {
  if(node.disabled!==value)node.disabled=value;
}
export class OnlineControls {
  constructor(game) {
    this.game=game;this.en=game.app.data.settings.language==='en';
    const en=this.en;
    this.root=element('section','online-expedition');
    this.root.addEventListener('keydown',event=>{
      if(!this.party.open || !event.target.closest('.online-party'))return;
      if(event.key==='Enter' || event.key===' '){
        event.stopPropagation();
        return;
      }
      if(!['ArrowDown','ArrowUp'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();
      const members=[...this.roster.querySelectorAll('button:enabled')];
      const i=members.indexOf(event.target),n=members.length;
      if(n)members[(i<0?0:(i+n+(event.key==='ArrowDown'?1:-1))%n)].focus();
    });
    this.root.setAttribute('aria-label',en?'Online expedition':'Ekspedisi daring');
    const style=element('link','');style.rel='stylesheet';style.href=new URL('./controls.css?v=party13',import.meta.url).href;
    this.root.append(style);
    const head=element('div','online-party-head'), bar=element('div','online-party-vitals');
    this.status=element('span','online-party-status');this.vitals=element('span','');
    // Canvas draws the only visible vitals. Keep a text equivalent for assistive technology.
    bar.append(this.vitals);
    this.status.setAttribute('role','status');
    const rule=element('span','online-rule',en?'Permadeath':'Mati permanen');
    const state=element('div','online-state');
    state.append(this.status,rule);
    const exit=element('button','online-exit',en?'Leave room':'Keluar ruang');exit.onclick=()=>game.leave();
    this.party=element('details','online-party');this.roster=element('div','online-roster');this.gear=element('div','online-party-gear');
    this.summary=element('summary','');this.room=element('div','online-room');
    const sheet=element('div','party-sheet');
    const body=element('div','party-body');
    body.append(this.room,this.roster,this.gear);
    sheet.append(body);
    this.party.append(this.summary,sheet);
    this.party.addEventListener('toggle',()=>{
      if(!this.party.open)return;
      // Short screens scroll the whole sheet, taller ones only the roster.
      body.scrollTop=0;
      this.roster.scrollTop=0;
      const focus=document.activeElement;
      if(this.roster.contains(focus))focus.scrollIntoView({block:'nearest'});
    });
    this.summary.title=en?'Party (I)':'Grup (I)';

    this.map=element('button','online-map',en?'Map':'Peta');this.map.type='button';
    this.map.onclick=()=>game.toggleMap();this.map.setAttribute('aria-pressed','false');
    head.append(this.party,this.map,exit,state);this.root.append(head,bar);
    this.connection('connected');
    // The same HUD paints the controls in both modes. Keep native buttons
    // on top of the painted slots for activation, keyboard access and focus.
    this.actions=element('div','online-actions');this.root.append(this.actions);
    const align=(b,x,y,w,h)=>{
      b.classList.add('hud-target');
      Object.assign(b.style,{left:x/480*100+'%',top:y/270*100+'%',width:w/480*100+'%',height:h/270*100+'%'});
    };
    this.skillButtons=[];this.skillTimes=[];this.skillLabels=[];this.rosterRows=[];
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
      const label=t(SKILLS[id].name);this.skillLabels.push(label);
      const b=button(label,'ZXCVB'[i],()=>game.act({skill:i}));
      b.textContent='';b.classList.add('online-skill');
      const {x,y,w,h}=game.skillSlotRect(i,{});
      align(b,x,y,w,h+8);
      const show=()=>game.hoverSlot=i;
      const hide=()=>{if(game.hoverSlot===i)game.hoverSlot=-1;};
      b.onpointerenter=b.onfocus=show;b.onpointerleave=b.onblur=hide;
      const time=element('span','online-skill-time');this.skillTimes.push(time);
      b.append(time);this.skillButtons.push(b);
    }
    const attack=button(en?'Attack':'Serang','J',()=>game.act({attack:true}),true);
    attack.classList.add('online-strike');
    const dash=button(en?'Dodge':'Elak','Shift',()=>game.act({dash:true}));
    align(dash,355,235,62,20);
    this.heal=button(en?'Heal':'Obat','Q',()=>game.act({potion:'obat'}));
    this.drink=button(en?'Spirit':'Roh','2',()=>game.act({potion:'bai'}));
    align(this.heal,149,226,29,29);
    align(this.drink,301,226,29,29);
    this.interact=button(en?'Interact':'Gunakan','F',()=>game.act({interact:true}));
    this.interact.classList.add('online-interact');
    this.notice=element('div','online-notice');this.notice.setAttribute('role','status');
    this.root.append(this.notice);
    this.spectator=element('div','online-spectator');
    this.watched=element('span','');
    const prev=element('button','','←'),next=element('button','','→');
    prev.ariaLabel=en?'Previous hero':'Pahlawan sebelumnya';
    next.ariaLabel=en?'Next hero':'Pahlawan berikutnya';
    prev.onclick=()=>game.watch(-1);next.onclick=()=>game.watch(1);
    const result=element('button','',en?'Results':'Hasil');
    result.onclick=()=>game.results();
    this.spectator.append(prev,this.watched,next,result);
    this.root.append(this.spectator);
    document.body.append(this.root);
  }
  showSpectator(peer){
    this.root.classList.add('spectating');
    textIfChanged(this.watched,peer.name+' · '+peer.hp+' / '+peer.maxHp+' HP');
    const solo=!this.game.allies.some(a=>a!==peer && a.snapshotRow?.online && !a.dead);
    disabledIfChanged(this.spectator.children[0],solo);
    disabledIfChanged(this.spectator.children[2],solo);
  }
  makeRow(){
    const row=element('button','online-member');
    row.type='button';
    row.heroName=element('strong','');
    row.identity=element('small','');
    row.action=element('span','');
    row.append(row.heroName,row.identity,row.action);
    row.onclick=()=>{
      const game=this.game,peer=game.peers.get(row.peerId);
      if(!peer || peer.dead)return;
      const clear=game.routeStop?.target===peer;
      if(selectRoute(game,clear?'stairs':'party',peer)){
        this.party.open=false;
        game.audio.play('hover');
      }else game.audio.play('error');
    };
    this.rosterRows.push(row);this.roster.appendChild(row);
    return row;
  }
  refresh(s,hero) {
    const en=this.game.app.data.settings.language==='en',players=s.players;
    if(this.en!==en){
      this.en=en;
      this.root.setAttribute('aria-label',en?'Online expedition':'Ekspedisi daring');
      this.summary.title=en?'Party (I)':'Grup (I)';
      this.map.textContent=en?'Map':'Peta';
      this.root.querySelector('.online-exit').textContent=en?'Leave room':'Keluar ruang';
      this.root.querySelector('.online-rule').textContent=en?'Permadeath':'Mati permanen';
      this.connection(this.root.dataset.connection,true);
      this.skillLabels=CLASSES[this.game.char.cls].skills.map(id=>t(SKILLS[id].name));
    }
    let online=0;
    for(let i=0;i<players.length;i++){
      const p=players[i];
      if(p.online)online++;
      const row=this.rosterRows[i]||this.makeRow();
      if(row.peerId!==p.id){
        row.peerId=p.id;
        row.classList.toggle('own-member',p.id===hero.id);
      }
      const peer=this.game.peers.get(p.id),tracked=!!peer && this.game.routeStop?.target===peer;
      const available=!!peer && p.online && !p.away && !p.dead;
      disabledIfChanged(row,!available);
      if(row.ariaPressed!==String(tracked))row.ariaPressed=String(tracked);
      const status=p.dead?(en?'fallen':'gugur'):p.away||!p.online?(en?'away':'jauh'):
        tracked?(en?'Clear route':'Hapus rute'):available?(en?'Track':'Lacak'):(en?'You':'Kamu');
      textIfChanged(row.heroName,p.name);
      textIfChanged(row.identity,(CLASSES[p.cls]?.name||p.cls)+' · Lv '+p.level);
      textIfChanged(row.action,status);
      if(row.title!==p.name)row.title=p.name;
      const health=p.dead?0:Math.round(p.hp*100/(p.maxHp||1));
      if(row.health!==health){row.health=health;row.style.setProperty('--health',health+'%');}
    }
    while(this.rosterRows.length>players.length)this.rosterRows.pop().remove();
    this.onlineCount=online;
    textIfChanged(this.summary,(en?'Party':'Grup')+' · '+online);
    textIfChanged(this.room,s.room+' · '+online+' '+(en?'online':'daring'));
    const equipment=Object.values(hero.equipped||{}).filter(Boolean).join(' · ');
    textIfChanged(this.gear,equipment);
    textIfChanged(this.vitals,'XP '+hero.xp+'/'+hero.xpNext+'  ·  '+hero.hp+'/'+hero.maxHp+' HP  ·  '+hero.mana+'/'+hero.maxMana+(en?' Spirit':' Roh'));
    for(const [i,b] of this.skillButtons.entries()) {
      const skill=hero.skills?.[i];if(!skill)continue;
      const locked=hero.level<skill.unlockAt,cooldown=Math.max(0,(skill.readyAt-s.tick)/20);
      const label=this.skillLabels[i];
      const shortage=Math.ceil(skill.mana-hero.mana);
      const badge=locked?'Lv '+skill.unlockAt:cooldown?Math.ceil(cooldown)+'s':
        shortage>0?(en?'Need '+shortage+' more Spirit':'Kurang '+shortage+' Roh'):'';
      textIfChanged(this.skillTimes[i],badge);
      disabledIfChanged(b,Boolean(hero.dead||locked||hero.mana<skill.mana||cooldown>0));
      const title=label+' · '+(badge||'ZXCVB'[i]);
      if(b.title!==title){b.title=title;b.setAttribute('aria-label',title);}
    }
    disabledIfChanged(this.heal,Boolean(hero.dead || hero.potions?.obat===0));
    disabledIfChanged(this.drink,Boolean(hero.dead || hero.potions?.bai===0));
    const hide=Boolean(hero.dead||this.game.showMap||this.expired);
    if(this.actions.hidden!==hide)this.actions.hidden=hide;
    let notice='';
    if(hero.warded && !hero.dead && !this.game.hud?.activeElite?.isBoss)notice=en?'The entrance protects you until you move or act.':'Gerbang melindungimu sampai kamu bergerak atau bertindak.';
    if(this.notice.textContent!==notice)this.notice.textContent=notice;
  }
  connection(status,force=false){
    if(!force && this.root.dataset.connection===status)return;
    this.root.dataset.connection=status;
    textIfChanged(this.status,status==='retry'?(this.en?'Reconnecting…':'Menyambung kembali…'):status==='expired'?(this.en?'Session ended':'Sesi berakhir'):(this.en?'Online':'Daring'));
    this.expired=status==='expired';
    if(this.expired)this.actions.hidden=true;
  }
  dispose(){this.root.remove();}
}
