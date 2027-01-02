import { openRunView } from './guardian-run-view.js';
import { motionReady, loadMotion, loadRitual, ritualReady, ritualIndex } from './monster-motion.js';
import { BOSS_MOVES, RECOVERY_BONUS } from './boss-moves.js';
import { addGuide } from './attack-guide.js';
import { KUM } from './kumbookarno.js';
import { giantPose,paintGiant } from './kum-art.js';
import { fieldSite,archiveRoster as MONSTERS } from './field-guide.js';
import { t, getLanguage } from './i18n.js';
import { CODEX } from './data/lore.js';
import { fillPracticeHeroes,practiceHero } from './practice-heroes.js';
import { CLASSES } from './classes.js';
import { drawCell } from './art.js';
import { assets, drawPainted } from './painted.js';

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(label, act, cls) {
  const b = el('button', t(label), cls);
  b.type = 'button';
  b.addEventListener('click', act);
  return b;
}
function picker(label) {
  const select=el('select');
  select.setAttribute('aria-label',t(label));
  return select;
}
function option(value,label) {
  const opt=el('option',label);
  opt.value=value;
  return opt;
}
const number = n => String(n).padStart(2, '0');
const ids = Object.keys(MONSTERS).sort((a,b) => MONSTERS[a].tier - MONSTERS[b].tier);
const moveName = move => getLanguage()==='en' ? move.nameEn : move.name;

// The index, page controls and practice dock stay mounted across page turns.
// Storage belongs to the running interface only. Drills never change a save.
export class Bestiary {
  constructor(ui, hub) {
    this.ui = ui;
    this.seen = new Set(ui.app.data.encounters);
    this.defeated = new Set(ui.app.data.defeated);
    this.id = ui.bestiaryId;
    const header = el('header', undefined, 'primbon-masthead');
    const count = ids.filter(id => this.seen.has(id)).length;
    const close = button('Tutup', () => { hub.closePanel(); ui.app.input.reset(); },'primbon-close');
    close.dataset.i18n='Tutup';
    const pages = el('div', undefined, 'primbon-pages');
    const turn = (dir,icon,label) => {
      const b=button(icon,()=>this.turn(dir));
      b.title=t(label);
      b.setAttribute('aria-label',b.title);
      return b;
    };
    this.folio = el('span');
    pages.append(turn(-1,'←','Sebelumnya'), this.folio, turn(1,'→','Berikutnya'));
    this.runButton=button(getLanguage()==='en'?'Boss Rush':'6 Penjaga',()=>openRunView(this),'run-entry');
    header.append(el('h2',t('Gema — Primbon Roh')),el('span',count+' / '+ids.length+' '+t('dijumpai'),'primbon-count'),this.runButton,pages,close);

    const layout = el('div', undefined, 'bestiary-layout');
    const index = el('aside');
    this.filter = picker('Saring catatan');
    for (const [key,label] of [['all','Semua makhluk'],['boss','Semua bos'],['seen','Pernah dijumpai'],['new','Belum dijumpai'],['defeated','Dikalahkan']]) {
      const opt=option(key,t(label));
      opt.disabled = (key==='defeated' && !ids.some(id=>this.defeated.has(id))) ||
        (key==='seen' && !count) || (key==='new' && count===ids.length);
      if(!opt.disabled && ui.archiveFilter===key)opt.selected=true;
      this.filter.append(opt);
    }
    this.filter.addEventListener('change',()=>this.refilter());
    this.list=el('nav',undefined,'bestiary-list');
    this.list.setAttribute('aria-label',t('Daftar Roh'));
    this.quick=picker('Daftar Roh');
    this.quick.className='primbon-quick';
    this.quick.addEventListener('change',()=>this.select(this.quick.value));
    index.append(this.filter,this.list,this.quick);

    this.detail=el('article',undefined,'bestiary-detail');
    const page=el('section',undefined,'primbon-page');
    this.trial=el('footer',undefined,'primbon-trial');
    this.status=el('div',undefined,'trial-status');
    this.status.setAttribute('role','status');
    this.classes=picker('Kelas latihan');
    fillPracticeHeroes(this.classes,ui);
    this.classes.addEventListener('change',()=>{ui.practiceClass=this.classes.value;});
    this.train=button('Latih tanding',()=>this.launch(),'full-practice');
    this.study=button('Latih jurus ini',()=>{
      if(this.showMoves)this.launch(this.move.kind);
      else this.openGuide(true);
    },'study-drill');
    this.trial.append(this.status,this.classes,this.train,this.study);
    page.append(this.detail,this.trial);
    layout.append(index,page);
    this.root=el('div',undefined,'primbon-book');
    this.root.append(header,layout);
    ui.panel.append(this.root);
    ui.panel.setAttribute('aria-label',t('Gema — Primbon Roh'));
    this.root.addEventListener('keydown',e=>this.keydown(e));
    this.refilter();
    const resume=ui.practiceFocus;
    ui.practiceFocus=null;
    // Keep repeat attempts one press away. A fresh visit starts in the index.
    const initial=resume==='drill' && this.move ? this.study : resume ? this.train :
      this.list.getClientRects().length ? this.rows.get(this.id) : this.quick;
    initial.focus({preventScroll:true});
    if(ui.openRun){ui.openRun=false;openRunView(this);}
  }
  disconnectScroll() {
    this.stopIndex?.();
    this.stopStory?.();
    this.stopMoves?.();
  }
  keydown(e) {
    if(e.key==='Escape')return;
    if(e.key==='Tab') {
      e.stopPropagation();
      const stops=Array.from(this.root.querySelectorAll('button,select,summary,[tabindex="0"]'))
        .filter(b=>!b.disabled && b.tabIndex>=0 && b.getClientRects().length);
      if(e.shiftKey && e.target===stops[0]){e.preventDefault();stops.at(-1)?.focus();}
      else if(!e.shiftKey && e.target===stops.at(-1)){e.preventDefault();stops[0]?.focus();}
      return;
    }
    if(e.target.tagName==='SELECT' || e.key==='Enter' || e.key===' ') {
      e.stopPropagation();
      return;
    }
    const item=e.target.closest('.move-row');
    const tab=e.target.closest('.guide-switch button');
    const horizontal=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    const vertical=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;
    if(item && (horizontal || vertical)) {
      const rows=[...this.moveButtons.values()];
      const next=rows[(rows.indexOf(item)+(vertical||horizontal)+rows.length)%rows.length];
      next.focus(); next.click();
    } else if(tab && horizontal) {
      const next=tab.nextElementSibling || tab.previousElementSibling;
      next.focus();next.click();
    } else if(this.list.contains(e.target) && ['Home','End'].includes(e.key)) {
      this.select(e.key==='Home'?this.ids[0]:this.ids.at(-1));
    } else if(['PageUp','PageDown'].includes(e.key)) {
      this.turn(e.key==='PageUp'?-1:1);
    } else if(horizontal || vertical) {
      if(e.target.classList.contains('primbon-story') && vertical) {
        e.target.scrollBy(0,vertical*40);
      } else this.turn(horizontal||vertical);
    } else return;
    e.preventDefault();e.stopPropagation();
  }
  launch(drill) {
    const ui=this.ui,app=ui.app;
    if(this.id===KUM || app.pending || !this.root.isConnected)return;
    ui.practiceClass=this.classes.value;
    ui.practiceFocus=drill?'drill':'duel';
    ui.archiveTab=this.showMoves?'patterns':'story';
    ui.lastMove=this.move?.kind;
    app.input.reset();
    app.go('game',{practice:true,id:this.id,...practiceHero(this.classes.value),returnTo:app.sceneName,drill});
  }
  refilter() {
    const kind=this.ui.archiveFilter=this.filter.value;
    this.ids=ids.filter(id=>kind==='all' || (kind==='boss'?MONSTERS[id].boss:
      kind==='defeated'?this.defeated.has(id):this.seen.has(id)===(kind==='seen')));
    this.list.replaceChildren();
    this.quick.replaceChildren();
    this.rows=new Map();
    for(const id of this.ids) {
      const b=button('',e=>{
        if(id===this.id && !e.detail) {
          // Activating the current row jumps past the pose controls.
          const pick=this.showMoves?this.moveButtons.get(this.move.kind):this.train;
          (pick.hidden?this.detail.querySelector('.primbon-story'):pick).focus();
          return;
        }
        this.select(id);
      });
      b.append(el('span',number(ids.indexOf(id)+1)),el('span',MONSTERS[id].name));
      const won=this.defeated.has(id);
      const label=won?'Dikalahkan':this.seen.has(id)?'Pernah dijumpai':'Belum dijumpai';
      b.setAttribute('aria-label',MONSTERS[id].name+' · '+t(label));
      if(this.seen.has(id)) {
        const seal=el('span',won?'\u2726':'\u25c6',won?'victory-seal':'');
        seal.setAttribute('aria-hidden','true');
        b.append(seal);
      }
      this.rows.set(id,b);
      this.list.append(b);
      this.quick.append(option(id,MONSTERS[id].name));
    }
    if(!this.stopIndex)this.stopIndex=this.ui.trackScroll(this.list);
    this.select(this.rows.has(this.id)?this.id:this.ids[0]);
  }
  turn(step) {
    this.select(this.ids[(this.ids.indexOf(this.id)+step+this.ids.length)%this.ids.length]);
  }
  select(id) {
    if(!this.rows.has(id))return;
    const focusRow=this.list.contains(document.activeElement);
    const focusDetail=this.detail.contains(document.activeElement);
    this.id=this.ui.bestiaryId=this.quick.value=id;
    if(id!==KUM)loadMotion(id);
    this.move=BOSS_MOVES[id]?.find(m=>m.kind===this.ui.lastMove) || BOSS_MOVES[id]?.[0];
    this.showMoves=!!this.move && this.ui.archiveTab!=='story';
    this.back=false;
    this.moveButtons=new Map();
    for(const [key,b] of this.rows) {
      b.setAttribute('aria-pressed',String(key===id));
      b.tabIndex=key===id?0:-1;
    }
    const active=this.rows.get(id);
    if(focusRow)active.focus({preventScroll:true});
    active.scrollIntoView({block:'nearest',inline:'nearest'});
    this.folio.textContent=number(this.ids.indexOf(id)+1)+' / '+number(this.ids.length);
    this.folio.setAttribute('aria-label',MONSTERS[id].name+' · '+this.folio.textContent);
    const entry=CODEX[id],monster=MONSTERS[id];
    const portrait=this.portrait(monster);
    const copy=el('div',undefined,'primbon-copy');
    const type=id===KUM?t('Bos penyergap'):monster.boss?t('Penjaga lantai'):t('Tingkat')+' '+monster.tier;
    const state=t(this.defeated.has(id)?'Dikalahkan':this.seen.has(id)?'Pernah dijumpai':'Belum dijumpai');
    const identity=el('header',undefined,'spirit-heading');
    identity.append(el('small',type+'   ·   '+state),el('h3',monster.name));
    copy.append(identity);
    this.detail.setAttribute('aria-label',monster.name+' · '+state);
    const lore=el('div',undefined,'primbon-story');
    lore.tabIndex=0;
    lore.setAttribute('role','region');
    lore.setAttribute('aria-label',monster.name+' · '+t('Cerita'));
    lore.append(el('div',t(entry.region),'primbon-region'),el('p',t(entry.lore),'primbon-lore'),
      el('small',t('Pertarungan di Dioblo')),el('p',t(entry.game)));
    const records=this.ui.app.data.cakra?.slice(0,6);
    if(records?.length) {
      const ledger=el('details');
      ledger.append(el('summary','Cakra'));
      for(const r of records)ledger.append(el('div',r.name+' · '+CLASSES[r.cls]?.name+' · L'+r.deepest));
      lore.append(ledger);
    }
    addGuide(copy,lore,id,this);
    this.stopStory?.();
    this.stopMoves?.();
    this.detail.replaceChildren(portrait,copy);
    this.stopStory=this.ui.trackScroll(lore);
    const moves=copy.querySelector('.boss-moves');
    this.stopMoves=moves && this.ui.trackScroll(moves);
    this.updateTrial();
    if(this.showMoves)this.moveButtons.get(this.move.kind).scrollIntoView({block:'nearest',inline:'nearest'});
    this.draw(0);
    this.start=null;
    if(focusDetail)(this.list.getClientRects().length?active:this.quick).focus({preventScroll:true});
  }
  portrait(monster) {
    const id=monster.id;
    this.canvas=el('canvas',undefined,'bestiary-preview');
    this.canvas.width=600;this.canvas.height=500;
    this.canvas.setAttribute('role','img');
    this.canvas.setAttribute('aria-label',t('Animasi')+' · '+monster.name);
    const portrait=el('div',undefined,'primbon-stage');
    const site=fieldSite(id);
    if(monster.boss && id!==KUM) {
      portrait.classList.add('guardian-study');
      portrait.style.backgroundImage='url("'+new URL('../assets/painted/courts/'+id+'.webp',import.meta.url).href+'")';
    } else if(site?.illustration>=0) {
      portrait.classList.add('regional-study');
      portrait.style.backgroundPosition=(site.illustration%2)*100+'% '+Math.floor(site.illustration/2)*100+'%';
    }
    const place=site?.ambush?t('Lantai biasa mulai lantai 3'):site?.fixed?t('Lantai')+' '+site.floor+' · '+t(site.biome.name):t(site?.biome.name || monster.source);
    this.controls=el('div',undefined,'bestiary-animation');
    for(const [state,label] of [['idle','Diam'],['walk','Berjalan'],['attack','Menyerang']]) {
      const b=button(label,()=>{
        if(state==='attack' && this.move && !this.showMoves)this.openGuide(true);
        this.play(state,state!=='attack' && this.back);
      });
      b.dataset.pose=state;this.controls.append(b);
    }
    this.turnButton=button('\u21bb',()=>this.play(this.state==='attack'?'walk':this.state,!this.back),'turn-study');
    this.turnButton.title=t('Putar makhluk');
    this.turnButton.setAttribute('aria-label',this.turnButton.title);
    this.controls.append(this.turnButton);
    this.caption=el('div',undefined,'study-caption');
    this.moveLabel=el('strong');
    this.moveLabel.setAttribute('aria-live','polite');
    this.beat=el('span');
    this.beat.setAttribute('aria-hidden','true');
    this.meter=el('i');
    this.caption.append(this.moveLabel,this.beat,this.meter);
    portrait.append(el('span',place,'primbon-habitat'),this.canvas,this.caption,this.controls);
    this.play(this.showMoves?'attack':this.ui.previewState || 'walk',false,false);
    return portrait;
  }
  updateTrial() {
    this.classes.hidden=this.train.hidden=this.id===KUM;
    const result=this.ui.practiceResult;
    this.study.hidden=this.study.disabled=!this.move;
    this.study.textContent=t(this.showMoves?'Latih jurus ini':'Pilih jurus');
    this.study.setAttribute('aria-label',this.showMoves?t('Latih jurus ini')+' · '+moveName(this.move):t('Pilih jurus'));
    this.train.textContent=t(this.move?'Duel lengkap':'Latih tanding');
    const outcome=result?.id===this.id && {won:'Latihan berhasil',lost:'Latihan berakhir'}[result.result];
    let message=t(outcome || 'Latihan tidak mengubah progres.');
    if(result?.id===this.id && result.drill) {
      const {attempts,hits}=result.drill;
      const move=BOSS_MOVES[this.id]?.find(m=>m.kind===result.drill.kind);
      if(move)message=moveName(move)+' · '+t('Jurus dilepas')+' '+attempts+' · '+t('Terkena')+' '+hits;
    }
    if(this.id===KUM)message=t('Peluang penyergapan 25% di lantai yang memenuhi syarat.');
    if(this.status.textContent!==message)this.status.textContent=message;
  }
  play(state,back=false,sound=true) {
    this.state=state;
    if(sound)this.ui.previewState=state;
    this.start=null;
    this.stage=null;
    this.back=back;
    this.turnButton.setAttribute('aria-pressed',String(back));
    for(const b of this.controls.querySelectorAll('[data-pose]'))b.setAttribute('aria-pressed',String(b.dataset.pose===state));
    const active=state==='attack' && this.move;
    for(const [kind,b] of this.moveButtons)b.setAttribute('aria-pressed',String(kind===this.move?.kind));
    this.caption.hidden=!active;
    if(active) {
      this.previewCast={...active,boss:true,dx:1,dy:0};
      loadRitual(this.id);
      this.moveLabel.textContent=moveName(active);
      this.caption.style.setProperty('--accent',active.color);
      this.beat.textContent='';
      this.meter.hidden=!!this.ui.app.data.settings.reducedMotion;
    }
    if(sound && state==='attack' && this.id===KUM)this.ui.app.audio.play('giantRoar');
    else if(sound && state==='attack')this.ui.app.audio.creature?.(this.id,0,this.move?.windup,this.move?.kind);
    this.lastFrame=-1;
    this.lastPose=-1;
  }

  drawGiant(time,frame,reduced){
    // Show both attacks and the actual stagger sprite, without a combat scene.
    const actor={x:0,y:0,faceX:this.back?1:-1,faceY:0,game:{app:this.ui.app},
      anim:this.state,giantStride:frame>>1,state:'chase'};
    const attacking=this.state==='attack';
    if(attacking){
      const t=time%6,roll=t<3,u=t%3;
      actor.cast={kind:roll?'roll':'quake',at:(u-1)*16,windup:1,recovery:1.6};
      actor.state=u<1?'wind':roll && u<1.4?'charge':'attack';
      actor.wind=1-u;
      actor.recovery=3-u;
      actor.healsUsed=roll?0:3;
    }
    const pose=giantPose(actor,time);
    if(!pose)return;
    const tick=Math.floor(time*(attacking?24:10));
    if(this.lastFrame===tick && this.lastSheet===pose.sheet)return;
    this.lastFrame=tick;
    this.lastSheet=pose.sheet;
    const ctx=this.canvas.getContext('2d');
    ctx.clearRect(0,0,600,500);
    ctx.save();
    ctx.translate(300,459);
    ctx.scale(4.6,4.6);
    paintGiant(ctx,actor,{project:()=>({x:0,y:0})},time);
    ctx.restore();
  }
  draw(time) {
    if(this.root.hidden)return;
    const reduced=this.ui.app.data.settings.reducedMotion;
    if(this.start==null || time<this.start)this.start=time;
    const elapsed=time-this.start;
    const move=this.state==='attack' && this.move;
    const frame=reduced?(this.state==='attack'?4:0):Math.floor(elapsed*10)%8;
    if(this.id===KUM)return this.drawGiant(reduced?0:elapsed,frame,reduced);
    const progress=move?(reduced?move.windup+.03:elapsed%(move.windup+move.recovery+.32)):0;
    // CSS advances the timing strip at 30 Hz. Repaint the HD canvas only on
    // a pose change, a stride tick, a leap or an atlas becoming available.
    const ready=motionReady(this.id), special=ritualReady(this.id);
    const tick=move?Math.floor(progress*30):frame;
    if(tick===this.lastFrame && ready===this.motionLoaded && special===this.ritualLoaded &&
        this.assetCount===assets.completed)return;
    this.lastFrame=tick;
    this.motionLoaded=ready;
    this.ritualLoaded=special;
    this.assetCount=assets.completed;
    const actor={stride:frame,game:{floorT:elapsed,app:this.ui.app}};
    let state=this.state;
    let lift=0;
    if(move){
      const remain=move.windup-progress;
      const recovery=move.recovery+remain;
      const stage=reduced?'':remain>0?'Ancang-ancang':recovery>0?'Celah serang':'';
      if(this.stage!==stage) {
        this.stage=stage;
        this.beat.textContent=t(stage)+(stage==='Celah serang'?' +'+Math.round(RECOVERY_BONUS*100)+'%':'');
        this.caption.classList.toggle('opening',stage==='Celah serang');
      }
      if(!reduced)this.meter.style.transform='scaleX('+Math.max(0,remain>0?progress/move.windup:recovery/move.recovery)+')';
      if(progress<move.windup+move.recovery){
        actor.cast=this.previewCast;
        actor.state=remain>0?'wind':move.shape==='rush' && remain>-.18?'charge':'attack';
        actor.wind=remain;
        actor.recovery=move.recovery+remain;
        actor.animT=-remain*60;
        if(!reduced && move.shape==='leap' && remain>0 && remain<.32)lift=15*Math.sin(Math.PI*remain/.32);
      }else state='idle';
    }
    const index=move && ready && special && !lift ? ritualIndex(this.id,actor) : -1;
    if(index>=0 && index===this.lastPose && frame===this.lastStride)return;
    this.lastPose=index;
    this.lastStride=frame;
    const ctx=this.canvas.getContext('2d');
    ctx.clearRect(0,0,600,500);
    ctx.save();
    ctx.scale(2,2);
    const face=this.back?{x:0,y:-1}:{x:1,y:0};
    ctx.translate(150,231-lift);
    if(!drawPainted(ctx,this.id,state,frame,0,0,false,face,210,actor)){
      ctx.scale(5,5);drawCell(ctx,this.id,state,frame,0,0);
    }
    ctx.restore();
  }
}
