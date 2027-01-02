import { skillStatus, skillBadge, skillDetail } from './skill-status.js';
import { CONTROL_TILE } from './control-art.js';
import {SPECIALIZATIONS, SKILL_MUTATIONS, chooseSpecialization, chooseMutation} from './progression.js';
import {showTrial,rewardCard} from './trial-view.js';
import {SkillTreeView} from './skill-tree-view.js';
import { showCakra } from './cakra-report.js';
import { rhythmValue, rhythmText } from './pesilat-hud.js';
import { cardIcon } from './reward-art.js';
import { t, getLanguage, setLanguage } from './i18n.js';
import { Bestiary } from './bestiary.js';
import { skillSheet, silatSheet } from './painted.js';
import { portraitSource } from './hero-portraits.js';
import { setSkillTile, skillMedal } from './skill-art.js';
import { SKILLS, MAX_RANK } from './skills.js';
import { SKILL_TEXT } from './data/skills_text.js';
import { MOVE } from './config.js';
import { navigationIcon } from './navigation-icons.js';
import { itemName, charStats, canEquip } from './items.js';
import { legendaryPowerText } from './legendaries.js';
import { equipmentChanges } from './inventory-view.js';
import { CLASSES } from './classes.js';
import { offers, grantUpgrade, upgradePreview } from './run-upgrades.js';
import { warmHeroTravel } from './hero-motion.js';
import { assets, loadAllAssets, drawPainted } from './painted.js';

const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text !== undefined) { el.textContent = t(text); el.dataset.i18n = text; }
  if (cls) el.className = cls;
  return el;
};
const button = (label, fn) => {
  const el = node('button', label); el.type = 'button';
  el.addEventListener('click', fn); return el;
};
export class Interface {
  constructor(app) {
    this.app = app;
    this.available = typeof document.querySelector === 'function';
    if (!this.available) return;
    this.coarse = window.matchMedia('(pointer: coarse)');
    this.root = node('div', undefined, 'game-interface'); document.body.appendChild(this.root);
    const useNativeKey=e=>{
      if((e.key==='Enter' || e.key===' ') && e.target.closest('.game-tools,.tree-trigger,.touch-controls,.exit-practice,.recover-loot,.duel-descend'))e.stopPropagation();
    };
    this.root.addEventListener('keydown',useNativeKey);
    this.root.addEventListener('keyup',useNativeKey);
    this.tools = node('nav', undefined, 'game-tools'); this.tools.setAttribute('aria-label', 'Navigasi permainan'); this.root.appendChild(this.tools);
    for (const [label, action] of [['Tas', 'inventory'], ['Peta', 'map'], ['Kraton', 'menu']]) {
      this.tools.appendChild(this.navigationButton(label, action, () => app.input.justPressed.add(action), {inventory:'I',map:'M',menu:'Esc'}[action]));
    }
    this.recoverButton = button('Ambil barang (F)', () => app.input.justPressed.add('interact'));
    this.tools.appendChild(this.navigationButton('Pengaturan', 'settings', () => { if(app.sceneName==='online')app.scene.onVisibility(); this.settingsOpen = !this.settingsOpen; this.signature = ''; app.input.reset(); }));
    delete this.recoverButton.dataset.i18n;
    this.recoverButton.className='recover-loot';
    this.root.appendChild(this.recoverButton);
    this.descendButton=button('',()=>app.input.justPressed.add('interact'));
    delete this.descendButton.dataset.i18n;
    this.descendButton.className='duel-descend';
    this.descendButton.hidden=true;
    this.root.appendChild(this.descendButton);
    this.exitPractice = button('Keluar latihan',()=>app.input.justPressed.add('menu'));
    this.exitPractice.className='exit-practice';
    this.exitPractice.hidden=true;
    this.root.appendChild(this.exitPractice);
    this.panel = node('section', undefined, 'game-panel'); this.panel.hidden=true; this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-modal', 'true'); this.root.appendChild(this.panel);
    this.tree=new SkillTreeView(this);
    this.panel.tabIndex = -1;
    this.panel.addEventListener('keydown',e=>this.dialogKey(e));
    this.panel.addEventListener('keyup',e=>e.stopPropagation());
    this.root.addEventListener('pointerdown',e=>{
      if(!this.panel.hidden && e.target===this.root)e.preventDefault();
    });
    this.bossAlert=node('div',undefined,'boss-alert');
    this.bossAlert.setAttribute('role','status');
    this.bossAlert.setAttribute('aria-atomic','true');
    this.root.appendChild(this.bossAlert);
    this.rhythmMeter=node('div',undefined,'boss-alert');
    this.rhythmMeter.setAttribute('role','meter');
    this.rhythmMeter.setAttribute('aria-valuemin','0');
    this.rhythmMeter.setAttribute('aria-valuemax','4');
    this.rhythmMeter.hidden=true;
    this.root.appendChild(this.rhythmMeter);
    this.controls = node('div', undefined, 'touch-controls');
    this.controls.setAttribute('role','group');
    this.root.appendChild(this.controls);
    for (const [label, action] of [['Serang', 'attack'], ['Dash', 'dash'], ['Obat', 'potion'], ['Roh', 'belt2'], ['I', 'skill1'], ['II', 'skill2'], ['III', 'skill3'], ['IV', 'skill4'], ['V', 'skill5']]) {
      const el = node('button'); el.type = 'button'; el.dataset.action = action; el.style.gridArea = action;
      el.setAttribute('aria-label',t(label));
      const tile=CONTROL_TILE[action];
      if(tile!==undefined){
        el.appendChild(this.emblem(tile));
        el.dataset.label=label;
      }
      el.caption=node('span',label,'control-caption');
      el.appendChild(el.caption);
      el.addEventListener('click',e=>{
        // Keyboard and assistive switches send a click without a pointer.
        if(e.detail===0 && !el.disabled)app.input.justPressed.add(action);
      });
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* Pointer was cancelled. */ } app.input.pressPointer(e.pointerId, action); });
      for (const event of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(event, e => app.input.releasePointer(e.pointerId));
      this.controls.appendChild(el);
    }
    this.hint = node('div', undefined, 'tutorial-hint'); this.root.appendChild(this.hint);
    this.rotate = node('dialog', undefined, 'rotate-hint');
    this.rotate.setAttribute('aria-labelledby','rotate-title');
    this.rotate.addEventListener('cancel',e=>e.preventDefault());
    const heading=node('strong','Putar perangkat ke posisi mendatar');
    heading.id='rotate-title';
    this.rotate.append(node('span','DIOBLO'),heading,node('p','Permainan dijeda hingga layar kembali mendatar.'));
    document.body.appendChild(this.rotate);
    this.assetNotice = node('div', undefined, 'asset-notice'); this.root.appendChild(this.assetNotice);
  }
  prepareEmblems() {
    if(this.emblemImage)return;
    const image=this.emblemImage=new Image();
    image.decoding='async';
    image.onload=()=>this.root.classList.add('control-art-ready');
    image.src=new URL('../assets/ui/kraton-controls.webp',import.meta.url).href;
  }
  emblem(index) {
    const el=node('span',undefined,'control-emblem');
    el.setAttribute('aria-hidden','true');
    el.style.setProperty('--emblem-x',(index%4)*100/3+'%');
    el.style.setProperty('--emblem-y',(index<4?0:100)+'%');
    return el;
  }
  navigationButton(label, key, action, shortcut) {
    const el = button('', action); delete el.dataset.i18n; el.className = 'nav-medallion';
    el.dataset.label = label; el.dataset.shortcut = shortcut || ''; el.setAttribute('aria-label', t(label)); el.title = t(label) + (shortcut ? ' (' + shortcut + ')' : '');
    const icon = node('img'); icon.src = navigationIcon(key); icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
    icon.width = 32; icon.height = 32; icon.draggable = false;
    el.append(icon, this.emblem(['inventory','map','menu','settings'].indexOf(key)), node('span', label === 'Pengaturan' ? 'Setelan' : label, 'nav-label'));
    return el;
  }
  dialogKey(e) {
    const mode=this.panel.dataset.mode;
    if (!mode) return;
    // The grimoire owns its keyboard index, study controls and Escape route.
    if (mode==='bestiary') return;
    e.stopPropagation();
    if(mode==='trial' && e.key==='Escape'){
      e.preventDefault();
      const g=this.app.scene;
      if(!e.repeat && g.trial?.phase==='pause'){
        g.trial.phase=null;
        this.app.input.reset();
      }
      return;
    }
    if(mode==='tree' && (e.key==='Escape' || e.code==='KeyT') && !e.repeat){
      this.tree.close();e.preventDefault();return;
    }
    if(mode==='tree' && e.key.startsWith('Arrow')){
      e.preventDefault();
      this.tree.move(e.key.slice(5).toLowerCase());
      return;
    }
    if(mode==='tree' && e.key==='Enter' && e.target.classList.contains('tree-node')){
      e.preventDefault();
      if(!e.repeat){
        const id=Number(e.target.dataset.focusKey.slice(5));
        if(this.tree.selected===id)this.tree.confirm();
        else this.tree.selected=id;
      }
      return;
    }
    if ((e.key==='Escape' || (mode==='inventory' && ['KeyI','KeyM'].includes(e.code))) && !e.repeat) {
      if (mode==='settings') this.closeSettings();
      if (mode==='death' && this.app.sceneName==='online') this.app.scene.leave();
      if (mode==='inventory') this.closeInventory(this.app.scene);
      e.preventDefault();
      return;
    }
    if (e.key!=='Tab') return;
    const fields=[...this.panel.querySelectorAll('button:enabled,select:enabled,input:enabled')];
    const first=fields[0], last=fields.at(-1);
    if (first && e.shiftKey && (e.target===first || e.target===this.panel)) {
      e.preventDefault(); last.focus();
    } else if (first && !e.shiftKey && e.target===last) {
      e.preventDefault(); first.focus();
    }
  }
  closeInventory(g) {
    g.showInv=false;
    this.app.input.reset();
  }
  get touchLayout() { return this.app.input.isTouch || !!this.coarse?.matches; }
  get treeOpen(){return !!this.tree?.scene;}
  get blocking() { return !!this.settingsOpen || (this.treeOpen && this.app.sceneName!=='online'); }
  update() {
    if (!this.available) return;
    const a = this.app, g = a.scene, game = a.sceneName === 'game';
    const touch = this.touchLayout;
    const onlineTouch = a.sceneName==='online' && touch;
    const combat = game || onlineTouch;
    if (a.sceneName==='online') g.controls.root.classList.toggle('shared-touch-hud',touch);
    const practice=game && !!g.practice;
    const dead = (game && !practice || a.sceneName==='online') && !!g.deathSummary;
    const bestiary = (a.sceneName === 'hub' || a.sceneName === 'title') && g.panel === 'gema';
    const blocked = this.settingsOpen ? 'settings' : bestiary ? 'bestiary' : game && g.trial?.phase ? 'trial' : dead ? 'death' : game && g.char.pendingUpgrade ? 'upgrade' : game && g.showInv ? 'inventory' : '';
    this.tree.update(g,blocked);
    const mode=this.treeOpen?'tree':blocked;
    if(combat)this.prepareEmblems();
    const previousMode=this.panel.dataset.mode;
    if (mode && !previousMode) this.dialogOpener=document.activeElement;
    if (mode==='inventory' && previousMode!==mode) {this.gearView='bag';this.gearSlot=null;this.heroFacing=0;this.packOffsets={};}
    this.tools.hidden = !combat || !!mode || practice || !!g.watching;
    const mapOpen=!!(combat && g.showMap);
    if(this.mapOpen!==mapOpen || (mapOpen && (this.language!==getLanguage() || this.mapStop!==g.routeStop))){
      this.mapStop=g.routeStop;
      this.mapOpen=mapOpen;
      this.tools.classList.toggle('map-open',mapOpen);
      const mapButton=this.tools.querySelector('[data-label="Peta"]');
      mapButton.setAttribute('aria-pressed',String(mapOpen));
      const directions=mapOpen && g.mapDirections?.();
      if(directions)mapButton.setAttribute('aria-description',directions);
      else mapButton.removeAttribute('aria-description');
    }
    this.exitPractice.hidden=!practice || !!mode;
    this.controls.hidden = !combat || !!mode || g.showMap || !touch || (onlineTouch && (g.player.dead || g.controls.expired));
    const descend=combat && !mode && !practice && !g.showMap && g.canDescend?.();
    this.descendButton.hidden=!descend;
    if(descend) {
      const key=a.input.gamepadActive?'X':touch?'':'F';
      const label=t('Turun tangga')+(key?'  ('+key+')':'');
      if(this.descendButton.textContent!==label)this.descendButton.textContent=label;
    }
    const canInteract=combat && !mode && !practice && !mapOpen && !descend;
    const nearbyDrop=game && canInteract && g.nearbyDroppedItem();
    const station=touch && !a.input.gamepadActive && a.sceneName==='hub' && !g.panel && !mode && g.nearestStation();
    this.recoverButton.classList.toggle('hub-action',!!station);
    this.recoverButton.hidden=!(station || nearbyDrop || (canInteract && g.canDrinkTirta?.()));
    if(!this.recoverButton.hidden){
      const en=getLanguage()==='en';
      const key=a.input.gamepadActive?'X':touch?'':'F';
      const action=station ? t(station.label) : nearbyDrop ? (en?'Pick up item':'Ambil barang') : (en?'Drink from spring':'Teguk tirta');
      const label=action+(key?'  ('+key+')':'');
      if(this.recoverButton.textContent!==label)this.recoverButton.textContent=label;
    }
    if(a.sceneName==='online'){
      const controls=g.controls;
      if(mode && controls.party.open)controls.party.open=false;
      controls.root.classList.toggle('dialog-open',!!mode);
      if(onlineTouch){
        const group=this.tools.firstElementChild,expanded=String(controls.party.open);
        if(group.getAttribute('aria-expanded')!==expanded)group.setAttribute('aria-expanded',expanded);
        if(group.dataset.count!==String(controls.onlineCount))group.dataset.count=controls.onlineCount;
      }
    }
    this.panel.hidden = !mode;
    if(previousMode!==mode)this.root.classList.toggle('has-dialog',!!mode);
    const boss=game && g.hud?.activeElite;
    const cue=game && g.bossCue;
    const cast=boss?.isBoss && boss.state==='wind' && boss.cast;
    const signal=cast || (cue && g.floorT-cue.at<1.5 ? cue : null);
    if(this.lastSignal!==signal) {
      this.lastSignal=signal;
      const en=getLanguage()==='en';
      this.bossAlert.textContent=!signal?'':cast ? (en?cast.hintEn:cast.hint) :
        cue?.kind==='victory' ? (en?'Victory':'Kemenangan') :
        cue && boss?.isBoss ? boss.def.name+' · '+t('Fase')+' '+cue.phase : '';
    }
    const rhythmActive=game && g.player.isPesilat && !mode && !g.showMap && !g.player.dead;
    const rhythm=rhythmActive?rhythmValue(g.player):-1,language=getLanguage();
    if(this.rhythm!==rhythm || this.rhythmLang!==language) {
      this.rhythm=rhythm;this.rhythmLang=language;
      this.rhythmMeter.hidden=!rhythmActive;
      if(rhythmActive) {
        this.rhythmMeter.setAttribute('aria-label',language==='en'?'Four Beats':'Rentak Empat');
        this.rhythmMeter.setAttribute('aria-valuenow',String(rhythm));
        this.rhythmMeter.setAttribute('aria-valuetext',rhythmText(rhythm,language==='en'));
      }
    }
    const focused=!!(boss?.isBoss || game && g.relicNotice);
    if(this.inDuel!==focused){
      this.inDuel=focused;this.tools.classList.toggle('duel-tools',focused);
    }
    this.panel.classList.toggle('primbon', mode === 'bestiary');
    a.input.gameplay = !mode && (game && !g.showMap && !g.player.dead || a.sceneName==='online' && !g.showMap && !g.player?.dead);
    if(this.language !== getLanguage()) {
      this.language = getLanguage();this.signature='';this.tutorialIndex=-1;this.assetState='';
      for(const el of [...this.root.querySelectorAll('[data-i18n]'),...this.rotate.querySelectorAll('[data-i18n]')])el.textContent=t(el.dataset.i18n);
      for(const el of this.tools.querySelectorAll('[data-label]')) {el.setAttribute('aria-label',t(el.dataset.label));el.title=t(el.dataset.label)+(el.dataset.shortcut?' ('+el.dataset.shortcut+')':'');}
      this.tools.setAttribute('aria-label',t('Navigasi permainan'));
      this.controls.setAttribute('aria-label',this.language==='en'?'Combat actions':'Aksi pertempuran');
      for(const el of this.controls.querySelectorAll('[data-label]'))el.setAttribute('aria-label',t(el.dataset.label));
    }
    const trialTools=game && !!g.trial;
    if(this.onlineTools!==onlineTouch || this.toolsLang!==this.language || this.trialTools!==trialTools){
      this.trialTools=trialTools;
      this.onlineTools=onlineTouch;this.toolsLang=this.language;
      this.tools.classList.toggle('online-tools',onlineTouch);
      if(!onlineTouch){
        this.tools.firstElementChild.removeAttribute('aria-expanded');
        delete this.tools.firstElementChild.dataset.count;
      }
      const en=this.language==='en';
      for(const [base,label] of [['Tas',en?'Party':'Grup'],['Kraton',en?'Leave':'Keluar']]){
        const el=this.tools.querySelector('[data-label="'+base+'"]');
        const caption=onlineTouch?label:trialTools && base==='Kraton'?(en?'Pause':'Jeda'):t(base);
        el.querySelector('.nav-label').textContent=caption;el.title=caption;el.setAttribute('aria-label',caption);
      }
    }
    const sig = mode==='tree'?this.tree.signature():mode ? [mode,this.language,
      ...(g.char?.inv || []).map(x=>x.uid),g.char?.pendingUpgrade,g.trial?.phase].join(':') : 'play';
    if (sig !== this.signature) {
      const currentFocus=document.activeElement;
      const focusKey=mode===previousMode && currentFocus?.dataset.focusKey;
      const scrollSelector=mode==='settings'?'.settings-body':'.inventory-list';
      let scroll=mode===previousMode ? this.panel.querySelector(scrollSelector)?.scrollTop : 0;
      this.panelScroll?.();
      this.panelScroll=null;
      this.archive?.disconnectScroll();
      if(previousMode==='inventory'){
        if(mode==='inventory'){
          this.packOffsets[this.panel.dataset.view]=scroll||0;
          scroll=this.packOffsets[this.gearView]||0;
        }
      }
      this.panel.dataset.mode=mode;
      this.archive = null; this.panel.removeAttribute('aria-label');
      this.signature = sig; if(mode) a.input.reset(); this.panel.replaceChildren();
      if (mode === 'tree') this.tree.draw(this.panel);
      if (mode === 'inventory') this.inventory(g);
      if (mode === 'trial') showTrial(this,g);
      if (mode === 'death') showCakra(this,g.deathSummary);
      if (mode === 'upgrade') this.upgrade(g);
      if (mode === 'settings') this.settings();
      if (mode === 'bestiary') this.archive = new Bestiary(this, g);
      if (mode && mode!=='bestiary') {
        const fields=[...this.panel.querySelectorAll('button:enabled,select:enabled,input:enabled')];
        const focus=focusKey && fields.find(el=>el.dataset.focusKey===focusKey);
        const initial=mode==='tree'?'tree-'+this.tree.selected:mode==='settings'?'language':this.gearView;
        const next=focus || fields.find(el=>el.dataset.focusKey===initial) || fields[0];
        const list=this.panel.querySelector(scrollSelector);
        if(list && (mode==='inventory'||mode==='settings'))this.panelScroll=this.trackScroll(list);
        if(list && scroll)list.scrollTop=scroll;
        (next || this.panel).focus({preventScroll:true});
      } else if (!mode && previousMode) {
        const opener=this.dialogOpener;
        if (opener?.isConnected && opener.getClientRects().length && opener!==document.body) {
          opener.focus({preventScroll:true});
        }
        this.dialogOpener=null;
      }
    }
    this.archive?.draw(g.t);
    this.assetNotice.hidden = assets.status==='idle' || (!assets.error && (assets.ready || !!mode || game));
    if (!this.assetNotice.hidden && this.assetState !== assets.status) {
      this.assetState = assets.status; this.assetNotice.replaceChildren(node('span', assets.error ? (getLanguage()==='en'?'Some artwork is unavailable. Classic art enabled. ':'Sebagian gambar gagal dimuat. Mode klasik aktif. ') : (getLanguage()==='en'?'Loading artwork ':'Memuat gambar ')+assets.completed+'/'+assets.total));
      if (assets.error) this.assetNotice.appendChild(button('Coba lagi', () => loadAllAssets()));
    }
    const tutorial = game && !practice && !g.showMap && g.depth === 1 && !a.data.settings.tutorialDone && !focused && !mode;
    this.hint.hidden = !tutorial;
    if (tutorial) {
      const ch = g.char; ch.tutorial ||= {};
      const t = ch.tutorial;
      const steps = [t.move, t.attack, t.dash, t.skill, t.equip];
      const i = steps.findIndex(x => !x);
      if (i === -1) { a.data.settings.tutorialDone = true; a.persist(); return; }
      const pad=a.input.gamepadActive;
      const controls=getLanguage()==='en'
        ? ['Move with the left stick.','Aim with the right stick. Hold A to attack.','Press B to dash.','Cast with LB, RB, LT, RT or Y.','D-pad left opens your bag. Equip a drop.']
        : ['Gerakkan stik kiri.','Bidik dengan stik kanan. Tahan A untuk menyerang.','Tekan B untuk dash.','Jurus memakai LB, RB, LT, RT atau Y.','D-pad kiri membuka Tas. Pasang barang.'];
      const lines = pad ? controls : touch ? ['Geser sisi kiri untuk bergerak.', 'Tahan Serang atau geser sisi kanan untuk membidik.', 'Ketuk Dash untuk menghindar.', 'Pelajari jurus di Kitab, lalu ketuk I-V.', 'Ambil loot, buka Tas, lalu Pasang.'] : ['WASD untuk bergerak.', 'Tahan J / Spasi / mouse untuk menyerang.', 'Shift untuk dash.', 'Pelajari jurus di Kitab, lalu tekan Z-X-C-V-B.', 'Ambil loot, tekan I, lalu Pasang.'];
      if (this.tutorialIndex !== i || this.tutorialTouch !== touch || this.tutorialPad !== pad) {
        this.tutorialPad=pad;
        this.tutorialIndex = i; this.tutorialTouch = touch;
        this.hint.replaceChildren(node('span', `${i + 1}/5 - ${lines[i]}`), button('Lewati', () => { a.data.settings.tutorialDone = true; a.persist(); }));
      }
    }
    if (!this.controls.hidden) for (const el of this.controls.children) {
      const action=el.dataset.action;
      if(action==='potion' || action==='belt2') {
        const count=g.char.potions[action==='potion'?'obat':'bai'] || 0;
        if(el.disabled!==Boolean(onlineTouch && !count))el.disabled=Boolean(onlineTouch && !count);
        const label=t(action==='potion'?'Obat':'Roh')+' '+count;
        if(el.count!==count || el.countLang!==this.language){
          el.count=count;el.countLang=this.language;
          el.caption.dataset.fallback=t(el.dataset.label);
          el.caption.textContent=String(count);
          el.setAttribute('aria-label',label);el.title=label;
          el.classList.toggle('empty',count===0);
        }
      }
      if(action==='dash'){
        const seconds=Math.ceil(g.player.dashCd/(onlineTouch?1:60));
        if(el.dashSeconds!==seconds || el.dashLang!==this.language){
          el.dashSeconds=seconds;el.dashLang=this.language;
          const label=t('Dash')+(seconds>0?' · '+seconds+' s':'');
          el.setAttribute('aria-label',label);el.title=label;
        }
        const remaining=Math.ceil(g.player.dashCd/(onlineTouch?1:MOVE.dashCooldown)*36);
        if(el.dashStep!==remaining){
          el.dashStep=remaining;
          el.style.setProperty('--ready',(36-remaining)*10+'deg');
          el.classList.toggle('recovering',remaining>0);
        }
      }
      if(action.startsWith('skill')) {
        const idx=Number(action.slice(5))-1;
        const status=skillStatus(g,idx,el.status ||= {});
        const {id,state,amount,rank,remaining}=status;
        const step=Math.round(36*(1-remaining));
        const ready=!!(g.char.cls==='pesilat'?silatSheet:skillSheet);
        if(el.skillId!==id || el.language!==this.language || el.art!==ready || el.dataset.state!==state || el.amount!==amount){
          el.skillId=id;el.language=this.language;el.art=ready;el.amount=amount;
          el.dataset.state=state;
          const en=this.language==='en';
          const label='Slot '+(idx+1)+' · '+t(SKILLS[id].name)+' · '+
            (!rank?(en?'Locked · ':'Terkunci · '):'')+skillDetail(status,en);
          el.classList.toggle('low-spirit',state==='spirit');
          el.setAttribute('aria-label',label);el.title=label;
          el.classList.toggle('painted-skill',ready);
          el.classList.toggle('locked',!rank);
          el.classList.toggle('recovering',state==='cooldown');
          setSkillTile(el,g.char.cls,idx);
          el.caption.classList.toggle('compact',en && state==='spirit');
          el.caption.textContent=skillBadge(status,en)||String(idx+1);
        }
        const disabled=state!=='ready';
        if(el.disabled!==disabled)el.disabled=disabled;
        if(el.skillStep!==step){
          el.skillStep=step;
          el.style.setProperty('--ready',step*10+'deg');
        }
      }
    }
  }
  heading(title, detail) {
    this.panel.ariaLabel=t(title);
    this.panel.appendChild(node('h2',title));
    if(detail)this.panel.appendChild(node('p',detail,'muted'));
  }
  trackScroll(list) {
    // Native scrollbars can disappear on phones. Keep a non-interactive
    // position marker beside the list, outside the touch targets.
    const frame=node('div',undefined,'pack-scroll');
    const track=node('div',undefined,'pack-track');
    track.ariaHidden='true';
    const thumb=node('i');
    track.append(thumb);
    list.replaceWith(frame);frame.append(list,track);
    const sync=()=>{
      const height=list.clientHeight,range=list.scrollHeight-height;
      frame.classList.toggle('has-gutter',list.offsetWidth>list.clientWidth);
      track.hidden=range<=1;
      if(range<=1)return;
      const size=Math.min(height,Math.max(18,height*height/list.scrollHeight));
      const offset=Math.min(1,Math.max(0,list.scrollTop/range));
      thumb.style.height=size+'px';
      thumb.style.transform='translateY('+offset*(height-size)+'px)';
      track.classList.toggle('more',offset<.995);
      track.classList.toggle('above',offset>.005);
    };
    list.addEventListener('scroll',sync,{passive:true});
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(sync);
    observer?.observe(list);
    // Filtering can replace the entire index without changing its box.
    const changes=list.matches('.bestiary-list') && typeof MutationObserver!=='undefined'
      ?new MutationObserver(sync):null;
    changes?.observe(list,{childList:true});
    // An open Cakra ledger changes the content height without resizing the viewport.
    list.addEventListener('toggle',sync,true);
    sync();
    return ()=>{
      observer?.disconnect();
      changes?.disconnect();
      list.removeEventListener('scroll',sync);
      list.removeEventListener('toggle',sync,true);
    };
  }
  characterSheet(ch,stats,slots,list,en) {
    const split=node('div',undefined,'armory');
    list.replaceWith(split);
    const left=node('section',undefined,'hero-mirror');
    split.append(left,list);
    const title=node('strong');
    title.textContent=ch.name+' · '+CLASSES[ch.cls].name+' · Lv '+ch.level;
    const stage=node('div',undefined,'hero-stage');
    const portrait=node('canvas');
    portrait.width=248;portrait.height=312;
    portrait.ariaLabel=title.textContent;
    const turn=button('',()=>{
      this.heroFacing=((this.heroFacing||0)+1)%8;
      paint();
    });
    turn.className='hero-turn';
    turn.dataset.focusKey='turn';
    turn.ariaLabel=en?'Rotate character':'Putar karakter';
    turn.title=turn.ariaLabel;
    turn.append(portrait,node('span','→'));
    const paint=()=>{
      const ctx=portrait.getContext('2d');
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,248,312);
      const octant=this.heroFacing||0;
      const scale=ch.equipped.weapon?6.65:7.5;
      ctx.setTransform(scale,0,0,scale,124,276);
      drawPainted(ctx,ch.cls,'idle',0,0,0,false,{x:1,y:1},null,{char:ch,poseSteady:true,poseOctant:octant});
    };
    paint();
    warmHeroTravel(ch.cls,ch.gender).then(()=>{if(portrait.isConnected)paint();});
    for(const group of [['helm','chest','legs','amulet'],['weapon','offhand','ring']]){
      const column=node('div',undefined,'gear-rail');
      for(const key of group){
        const item=ch.equipped[key];
        const slot=button('',()=>{
          this.gearSlot=this.gearSlot===key?null:key;
          list.scrollTop=0;
          this.signature='';
        });
        slot.dataset.focusKey='slot-'+key;
        slot.ariaPressed=String(this.gearSlot===key);
        slot.disabled=ch.cls==='pesilat' && (key==='weapon'||key==='offhand');
        const label=t(slots[key]);
        slot.title=label+' · '+(slot.disabled?(en?'Unarmed':'Tangan kosong'):item?itemName(item):t('Kosong'));
        slot.ariaLabel=slot.title;
        slot.dataset.rarity=item?.rarity||'';
        const icon=item && cardIcon(item);
        slot.append(icon||node('span',slot.disabled?'—':'+'),node('small',label));
        column.appendChild(slot);
      }
      stage.appendChild(column);
    }
    stage.insertBefore(turn,stage.lastChild);
    const values=node('div',undefined,'worn-stats');
    for(const [key,value] of [['Darah',stats.maxHp],['Roh',stats.maxMana],['Zirah',stats.armor],['Serangan',stats.dmgMin+'–'+stats.dmgMax]]){
      const stat=node('div');stat.append(node('span',en?({Darah:'Health',Roh:'Spirit',Zirah:'Armor',Serangan:'Damage'})[key]:key),node('b',String(value)));values.append(stat);
    }
    left.append(title,stage,values);
  }
  inventory(g) {
    const ch=g.char, en=getLanguage()==='en';
    const equippedView=this.gearView==='equipped';
    const capacity=20;
    const slots={weapon:'Senjata',offhand:'Tangan kiri',chest:'Baju',legs:'Celana',helm:'Kepala',amulet:'Kalung',ring:'Cincin'};
    const rarity=en?{putih:'Common',biru:'Magic',kuning:'Rare',merah:'Legendary'}:
      {putih:'Umum',biru:'Magis',kuning:'Langka',merah:'Legendaris'};
    this.panel.dataset.view=this.gearView;
    this.panel.ariaLabel=t('Lumbung Bawaan');
    const header=node('header',undefined,'pack-header');
    header.appendChild(node('h2','Lumbung Bawaan'));
    header.appendChild(node('span',ch.gold+' '+t('koin'),'pack-gold'));
    const close=button('Tutup',()=>this.closeInventory(g));
    close.dataset.focusKey='close';
    header.appendChild(close);
    this.panel.appendChild(header);
    const views=node('div',undefined,'pack-views');
    views.role='group';views.ariaLabel=en?'Equipment view':'Tampilan perlengkapan';
    const gear=Object.values(ch.equipped).filter(Boolean);
    const choices=[['bag',(en?'Bag':'Tas')+'  '+ch.inv.length+'/'+capacity],['equipped',en?'Character':'Karakter'],['skills',en?'Skills':'Jurus']];
    for(const [key,label] of choices) {
      const tab=button(label,()=>{if((this.gearView||'bag')!==key){this.gearView=key;this.gearSlot=null;this.signature='';}});
      tab.ariaPressed=String((this.gearView||'bag')===key);tab.dataset.focusKey=key;
      views.appendChild(tab);
    }
    header.appendChild(views);
    const list=node('div',undefined,'inventory-list');
    this.panel.appendChild(list);
    if(this.gearView==='skills') {
      this.skillbook(g,list);
      return;
    }
    const before=charStats(ch);
    const selected=equippedView && this.gearSlot;
    if(equippedView){
      this.characterSheet(ch,before,slots,list,en);
      list.appendChild(node('strong',selected?t(slots[selected]):(en?'Select a slot to change gear':'Pilih slot untuk mengganti perlengkapan'),'slot-heading'));
    }
    if(equippedView && !selected && before.setBonuses.length) {
      const sets=node('section',undefined,'pack-sets');
      sets.appendChild(node('h3',en?'Active set bonuses':'Bonus set aktif'));
      for(const set of before.setBonuses) {
        const entry=node('p');
        entry.appendChild(node('strong',set.name+' · '+set.count+'/3'));
        entry.appendChild(node('span',(en && set.bonusEn) || set.bonus));
        sets.appendChild(entry);
      }
      list.appendChild(sets);
    }
    const refresh=()=>{
      g.player.refreshStats();
      this.app.audio.play('equip');
      this.app.persist();
      this.signature='';
    };
    const items=selected?[...gear,...ch.inv].filter(item=>item.slot===selected):equippedView?gear:ch.inv;
    for (const item of items) {
      const worn=equippedView && ch.equipped[item.slot]===item;
      const row=node('article',undefined,'item-row');
      row.dataset.rarity=item.rarity;
      const art=cardIcon(item);
      if(art)row.appendChild(art);
      row.appendChild(node('p',[rarity[item.rarity]||item.rarity,t(slots[item.slot]||item.slot),'Lv. '+item.ilvl].join(' · '),'gear-meta'));
      const name=itemName(item);
      row.appendChild(node('h3',name));
      const power=legendaryPowerText(item,en);
      if(power)row.appendChild(node('p',power));
      const actions=node('div',undefined,'item-actions');
      const action=(label,fn,key)=>{
        const el=button(label,fn);
        el.dataset.focusKey=key+'-'+item.uid;
        el.ariaLabel=t(label)+' · '+t(name);
        actions.appendChild(el);
        return el;
      };
      const wearable=Object.hasOwn(ch.equipped,item.slot) && canEquip(ch,item);
      const handsBusy=!worn && ((item.legendary==='tombak_guntur' && ch.equipped.offhand) ||
        (item.slot==='offhand' && ch.equipped.weapon?.legendary==='tombak_guntur'));
      if(handsBusy)row.appendChild(node('p',en?'Thunderclap Spear needs both hands. Stow the other item first.':'Tombak Guntur perlu dua tangan. Simpan perlengkapan lain dahulu.','gear-restriction'));
      else if (wearable || worn) {
        const current=ch.equipped[item.slot];
        row.appendChild(node('p',worn?(en?'If removed':'Jika dilepas'):
          t('Terpasang')+' · '+(current?itemName(current):t('Kosong')),'gear-compare'));
        const changes=equipmentChanges(ch,item.slot,worn?null:item,before,en);
        const stats=node('div',undefined,'gear-stats');
        for(const change of changes) {
          const stat=node('span');
          stat.appendChild(node('span',change.label));
          stat.appendChild(node('b',change.display,change.value>0?'positive':'negative'));
          stats.appendChild(stat);
        }
        if(!changes.length)stats.appendChild(node('span',en?'No stat change':'Stat tetap','gear-neutral'));
        row.appendChild(stats);
        if(worn) {
          const full=ch.inv.length>=capacity;
          const store=action(full?(en?'Bag full':'Tas penuh'):(en?'Move to bag':'Simpan ke tas'),()=>{
            if(ch.equipped[item.slot]!==item || ch.inv.length>=capacity)return;
            ch.equipped[item.slot]=null;ch.inv.push(item);refresh();
          },'stow');
          store.disabled=full;
        } else {
          action('Pasang',()=>{
            const i=ch.inv.indexOf(item);
            if(i<0 || !canEquip(ch,item))return;
            const previous=ch.equipped[item.slot];
            ch.inv.splice(i,1);
            if(previous)ch.inv.push(previous);
            ch.equipped[item.slot]=item;
            (ch.tutorial ||= {}).equip=true;
            refresh();
          },'equip');
        }
      } else row.appendChild(node('p',(en?'Unavailable to ':'Tidak dapat dipakai ')+CLASSES[ch.cls].name,'gear-restriction'));
      if(!equippedView)action('Buang ke lantai',()=>{g.dropInventory(item);this.signature='';},'drop');
      if(actions.childElementCount)row.appendChild(actions);
      list.appendChild(row);
    }
    if(!items.length)list.appendChild(node('p',selected?(en?'No items for this slot.':'Tidak ada barang untuk slot ini.'):equippedView?
      (en?'No equipment worn.':'Belum ada perlengkapan terpasang.'):'Tas kosong. Cari pusaka di dungeon.','pack-empty'));
  }
  skillbook(g,list) {
    const ch=g.char,en=getLanguage()==='en';
    const format=new Intl.NumberFormat(en?'en':'id',{maximumFractionDigits:2});
    const scheme=this.app.input.gamepadActive?'pad':this.touchLayout?'touch':'keys';
    const labels={pad:['LB','RB','LT','RT','Y'],keys:['Z','X','C','V','B'],touch:['I','II','III','IV','V']};
    const ids=CLASSES[ch.cls].skills;
    list.classList.add('has-spells');
    const hero=node('header',undefined,'spell-hero');
    const portrait=portraitSource(ch.cls,ch.gender);
    const art=node('span',undefined,'spell-portrait');
    art.ariaHidden='true';
    art.style.backgroundImage='url("'+new URL('../assets/painted/'+portrait.file+'.webp',import.meta.url).href+'")';
    art.style.backgroundPosition=portrait.col*100+'% 20%';
    const name=node('strong');
    name.textContent=ch.name+' · '+CLASSES[ch.cls].name+' · Lv '+ch.level;
    const learned=ids.filter(id=>ch.skills[id]>0).length;
    hero.append(art,name,node('span',(en?'Learned ':'Dikuasai ')+learned+'/'+ids.length));
    list.append(hero);
    const slots=node('div',undefined,'spell-slots');
    slots.role='group';slots.ariaLabel=en?'Inspect a skill':'Periksa jurus';
    const detail=node('article',undefined,'pack-spell');
    detail.ariaLive='polite';detail.ariaAtomic='true';
    const inspect=index=>{
      const id=ids[index],def=SKILLS[id],lore=SKILL_TEXT[id],rank=ch.skills[id]||0;
      const status=rank ? (en?'Rank ':'Tingkat ')+rank+'/'+MAX_RANK : skillDetail(skillStatus(g,index),en);
      const {cost,cd}=g.player.skillTerms(def,rank||1);
      const icon=skillMedal('pack-spell-icon',rank?'known':'locked');
      setSkillTile(icon,ch.cls,index);
      const values=node('p',undefined,'spell-terms');
      values.append(node('span',format.format(cost)+' '+t('Roh')),
        node('span',(en?'Cooldown ':'Jeda ')+format.format(cd)+(en?' s':' dtk')));
      const rankLine=node('div',undefined,'spell-rank');
      rankLine.append(node('span',status));
      if(rank){
        const pips=node('span',undefined,'spell-pips');
        pips.ariaHidden='true';
        for(let i=0;i<MAX_RANK;i++)pips.append(node('i',undefined,i<rank?'filled':''));
        rankLine.append(pips);
      }
      detail.replaceChildren(icon,rankLine,node('h3',lore.name),node('p',lore.desc,'spell-desc'),values);
      for(const [i,slot] of [...slots.children].entries())slot.ariaPressed=String(i===index);
      this.inspectedSkill=id;
    };
    for(const [i,id] of ids.entries()) {
      const slot=button('',()=>inspect(i));
      delete slot.dataset.i18n;
      const name=t(SKILL_TEXT[id].name);
      const rank=ch.skills[id]||0;
      const state=rank?'known':'locked';
      const status=rank?(en?'Rank ':'Tingkat ')+rank+'/'+MAX_RANK:skillDetail(skillStatus(g,i),en);
      slot.ariaLabel=name;slot.title=name+' · '+status;slot.dataset.focusKey=id;
      slot.dataset.state=state;
      slot.setAttribute('aria-description',status);
      const icon=skillMedal('pack-spell-icon',state);
      setSkillTile(icon,ch.cls,i);
      slot.append(icon,node('span',labels[scheme][i],'spell-binding'),node('span',name,'spell-slot-name'));
      slots.appendChild(slot);
    }
    list.append(slots,detail);
    inspect(Math.max(0,ids.indexOf(this.inspectedSkill)));
    if(g.trial || g.practice || this.app.sceneName!=='game' || ch!==this.app.character)return;
    for(const [level,key,title,options,choose] of [
      [15,'specialization',en?'Specialization':'Spesialisasi',SPECIALIZATIONS,chooseSpecialization],
      [25,'mutation',en?'Mutation':'Mutasi',SKILL_MUTATIONS,chooseMutation]
    ]){
      if(ch.level<level)continue;
      const chosen=ch.progression?.[key];
      const section=node('section',undefined,'pack-sets');
      section.append(node('h3','Lv '+level+' · '+title));
      if(!chosen)section.append(node('p',en?'Permanent for this hero. Select once to preview, again to confirm.':'Permanen untuk hero ini. Pilih dua kali untuk mengunci.'));
      const labels={burnFlat:['Api','Fire'],shockFlat:['Petir','Shock'],poisonFlat:['Racun','Poison'],
        cdr:['Pengurangan jeda','Cooldown reduction'],critChance:['Kritik','Critical chance'],
        dmgPct:['Kerusakan','Damage'],aoePct:['Jangkauan','Reach']};
      let pending;
      for(const option of options[ch.cls]){
        if(chosen && chosen!==option.id)continue;
        const name=option.name[+en];
        const desc=option.desc?.[+en] || Object.entries(option.mods).map(([stat,value])=>
          labels[stat][+en]+' +'+value+(stat.endsWith('Flat')?'':'%')).join(' · ');
        const row=node('p');
        if(chosen)row.append(node('strong',name));
        else {
          const pick=button(name,()=>{
            if(pending!==pick){
              if(pending)pending.textContent=pending.dataset.name;
              pending=pick;
              pick.textContent=(en?'Confirm ':'Kunci ')+name;
              return;
            }
            if(this.app.scene!==g || !g.showInv || !choose(ch,option.id))return;
            g.player.refreshStats(false);
            this.app.audio.play('levelup');
            this.app.persist();
            this.signature='';
          });
          delete pick.dataset.i18n;
          pick.dataset.name=name;
          pick.dataset.focusKey=option.id;
          row.append(pick);
        }
        row.append(node('span',desc));
        section.append(row);
      }
      list.append(section);
    }

  }
  upgrade(g) {
    const en=getLanguage()==='en';
    const count=((g.char.runUpgrades||[]).length+1)+' / 3';
    this.panel.append(node('div',(en?'Run Legacy':'Warisan')+' · '+count,'trial-kicker'));
    this.heading(en?'Choose a legacy':'Pilih satu warisan',
      en?'Lasts until death. Repeated upgrades stack.':'Berlaku sampai gugur. Warisan yang sama dapat ditumpuk.');
    const choices=node('div',undefined,'inheritance');
    offers(g.char).forEach(offer=>{
      const preview=upgradePreview(g.char,offer,en);
      const values=node('div',undefined,'legacy-change');
      values.append(node('small',preview.label),node('span',preview.before+' → '),node('b',preview.after));
      const option=rewardCard(g.char.cls,offer.id,t(offer.name),t(offer.desc),values);
      option.onclick=()=>{
        if(grantUpgrade(g,offer.id))this.app.audio.play('treasure');
        this.signature='';
        this.app.input.reset();
      };
      option.dataset.legacy=offer.id;
      choices.appendChild(option);
    });
    this.panel.appendChild(choices);
  }
  closeSettings() {
    this.settingsOpen=false;
    this.signature='';
    this.app.input.reset();
  }
  settings() {
    this.panel.ariaLabel=t('Pengaturan');
    const en=getLanguage()==='en',s=this.app.data.settings;
    const header=node('header',undefined,'pack-header');
    header.append(node('h2','Pengaturan'),button('Tutup',()=>this.closeSettings()));
    this.panel.appendChild(header);
    const body=node('div',undefined,'settings-body');
    this.panel.appendChild(body);
    const group=label=>{
      const section=node('fieldset');
      section.appendChild(node('legend',label));body.appendChild(section);
      return section;
    };
    const sound=group(en?'Sound':'Suara');
    const display=group(en?'Display and language':'Tampilan dan bahasa');
    for (const [channel,caption] of [['music','Volume musik'],['effects','Volume efek']]) {
      const label=node('label',undefined,'sound-mix');
      const slider=node('input'),value=node('output');
      slider.type='range';slider.min='0';slider.max='100';slider.step='1';
      slider.dataset.focusKey=channel;
      slider.value=String(Math.round((this.app.audio.mix?.[channel] ?? 1)*100));
      slider.ariaLabel=t(caption);
      const show=()=>{
        value.textContent=slider.value+'%';
        slider.ariaValueText=value.textContent;
        slider.style.setProperty('--volume',value.textContent);
      };
      slider.addEventListener('input',()=>{show();this.app.audio.setMix(channel,Number(slider.value)/100);});
      show();label.append(node('span',caption),slider,value);sound.appendChild(label);
    }
    const languageLabel=node('label',undefined,'language-select');
    const select=node('select');select.ariaLabel='Bahasa / Language';select.dataset.focusKey='language';
    for(const [value,label] of [['id','Bahasa Indonesia'],['en','English']]) {
      const option=node('option');option.textContent=label;option.value=value;select.appendChild(option);
    }
    select.value=getLanguage();
    select.addEventListener('change',()=>{
      s.language=select.value;setLanguage(select.value);this.app.persist();this.signature='';
    });
    languageLabel.append(node('span','Bahasa'),select);display.appendChild(languageLabel);
    for (const [key,caption] of [['muted','Matikan suara'],['reducedMotion','Kurangi guncangan dan kilatan'],['lowQuality','Kualitas ringan']]) {
      const toggle=button('',()=>{
        s[key]=!s[key];
        if(key==='muted')this.app.audio.setMuted(!!s.muted);
        this.app.persist();this.app.resize();this.signature='';
      });
      delete toggle.dataset.i18n;
      toggle.dataset.focusKey=key;toggle.className='settings-toggle';
      toggle.ariaPressed=String(!!s[key]);toggle.ariaLabel=t(caption);
      toggle.append(node('span',caption),node('b',s[key]?'Aktif':'Nonaktif'));
      (key==='muted'?sound:display).appendChild(toggle);
    }
    if(this.app.analytics){
      const privacy=button(en?'Privacy · Analytics':'Privasi · Analitik',()=>this.app.analytics.openSettings(getLanguage()));
      privacy.dataset.focusKey='privacy';privacy.className='settings-toggle';
      sound.appendChild(privacy);
    }
  }
}
