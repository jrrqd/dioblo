import { KUM, kumPlan, insideKum } from '../kumbookarno.js';
import {kumAim} from '../kum-art.js';
import {showMastery,showStep} from '../skill-tree-vfx.js';
import { fallenReport, watchPeer, showResult, canWatch } from './afterlife.js';
import { beginMonsterWarning, advanceMonsterWarning } from './monster-warnings.js';
import { updateChart } from '../floor-chart.js';
import { advanceHeroPose, warmHero } from '../hero-motion.js';
import { Game } from '../scenes/game.js';
import { SKILLS } from '../skills.js';
import { CLASSES, makeCharacter } from '../classes.js';
import { generateFloor } from '../dungeon.js';
import { Enemy } from '../entities/enemy.js';
import { Pickup } from '../entities/pickup.js';
import { loadEnvironment, loadProps } from '../painted.js';
import {resetEnvironment,breakScenery,advanceEnvironment} from '../environment-feedback.js';
import {placeHazards} from '../hazards.js';
import { drawPartyPlates } from './party-plates.js';
import { placeTirta } from '../tirta.js';
import { OnlineConnection } from './client.js';
import { OnlineControls } from './controls.js';
import { forgetOnlineSession } from './profile.js';

// Visible hero poses and monster motion sheets are requested by their
// renderers. Load shared scenery sequentially after the first server reply.
let scenery;
function warmOnlineScenery() {
  return scenery ||= loadEnvironment().then(()=>loadProps()).catch(()=>{scenery=null;});
}

function isolatedApp(app,hero) {
  // Game consumes an ordinary character for its renderer. Define an own
  // value, bypassing App's campaign setter and its localStorage checkpoint.
  const view=Object.create(app);
  Object.defineProperty(view,'character',{value:makeCharacter(hero.cls,hero.name,hero.gender)});
  return view;
}
function position(actor,state,snap) {
  if(snap||actor.tx===undefined||Math.hypot(state.x-actor.x,state.y-actor.y)>4){
    actor.x=state.x;actor.y=state.y;
  }
  actor.tx=state.x;actor.ty=state.y;
  if(actor.anim!==state.anim)actor.animT=0;
  actor.anim=state.dead?'dead':state.anim;
  actor.faceX=state.faceX;actor.faceY=state.faceY;
  actor.dead=state.dead;actor.hp=state.hp;actor.maxHp=state.maxHp;
}
function advance(actor,blend=.27,steady=false,aiming=false) {
  const dx=(actor.tx-actor.x)*blend,dy=(actor.ty-actor.y)*blend;
  actor.x+=dx;actor.y+=dy;
  actor.animT=(actor.animT||0)+1;
  actor.frame=Math.floor(actor.animT/5)%4;
  if(actor.char){
    if(actor.anim==='walk')actor.stride=((actor.stride||0)+Math.hypot(dx,dy)*2.85)%4;
    advanceHeroPose(actor,1/60,steady,aiming);
  }else if(actor.anim==='walk')actor.stride=(actor.stride||0)+.13;
  if(actor.dead)actor.deadT=(actor.deadT||0)+1;
}
function syncList(rows,map,actors,revision,snap,create,update,skip) {
  let count=0;
  for(const row of rows){
    if(skip?.(row))continue;
    let actor=map.get(row.id);
    if(!actor){actor=create(row);map.set(row.id,actor);}
    actor.seenRevision=revision;
    // The transport reuses unchanged delta rows. Their actor keeps animating
    // toward the last authoritative target between network updates.
    if(snap || actor.snapshotRow!==row){update(actor,row);actor.snapshotRow=row;}
    actors[count++]=actor;
  }
  actors.length=count;
  for(const [key,actor] of map)if(actor.seenRevision!==revision)map.delete(key);
}

export class OnlineGame extends Game {
  constructor(app,{session}) {
    const initial=session.snapshot;
    const hero=initial.players.find(p=>p.id===session.id);
    if(!hero)throw Error('Hero missing from join response');
    super(isolatedApp(app,hero),{depth:initial.depth,seed:initial.seed,online:true});
    this.host=app;this.session=session;this.lastTick=-1;this.viewRevision=0;
    this.peers=new Map();this.mobs=new Map();this.drops=new Map();
    this.lastEvent=initial.events?.at(-1)?.id||0;
    this.controls=new OnlineControls(this);
    this.hidden=()=>{if(document.hidden)this.onVisibility();};
    document.addEventListener('visibilitychange',this.hidden);
    this.accept(initial);
    // Resume a pending local strike without replaying old effects.
    for(const event of initial.events||[])if(event.kind==='windup')beginMonsterWarning(this,event);
    this.connection=new OnlineConnection(session,s=>this.accept(s),s=>{
      if(this.closed)return;
      if(s==='expired')forgetOnlineSession(session.token);
      this.controls.connection(s);
      if(s==='connected'){
        void warmOnlineScenery();
        this.heroReady ||= warmHero(this.char.cls,this.char.gender);
      }
    });
  }
  spawnFloor() {
    // Geometry is deterministic. Populations, inventory, death and XP are
    // resolved by the server; never spawn or simulate solo actors here.
    this.cam.bounds={minX:0,minY:0,maxX:this.floor.w-1,maxY:this.floor.h-1};
    this.kumRoom=null;this.kumPlan=kumPlan(this.floor);
    this.hazards=placeHazards(this.floor);
    resetEnvironment(this);
    this.tirta=placeTirta(this.floor);this._springFloor=this.floor;
    this.canvasCourt=null;this.pelita=0;this.floorT=0;
    this.fx.reset();this.combatVfx.reset();
  }
  recordGiant(key){
    const records=this.host.data[key];
    if(records && !records.includes(KUM)){
      records.push(KUM);
      this.host.persist();
    }
  }
  accept(s) {
    if(this.closed||s.tick<this.lastTick)return;
    const own=s.players.find(p=>p.id===this.session.id);
    if(!own)return;
    const changed=s.depth!==this.depth||s.seed!==this.seed;
    if(changed){
      this.seed=s.seed;this.depth=s.depth;this.floor=generateFloor(s.depth,s.seed);
      this.mobs.clear();this.drops.clear();this.spawnFloor();
      this.audio.setMusic('dungeon',this.floor.kind==='lord'?2:1,this.floor.biome.id);
    }
    const snap=changed||this.lastTick<0;
    const previous=this.snapshot;
    this.lastTick=s.tick;this.snapshot=s;this.own=own;
    if(s.broken && s.broken!==previous?.broken){
      for(const id of s.broken.slice(this.fractures.length))breakScenery(this,id,snap);
    }
    if(own.dead&&!this.player.dead)forgetOnlineSession(this.session.token);
    position(this.player,own,snap);
    this.player.mana=own.mana;this.player.stats.maxHp=own.maxHp;this.player.stats.maxMana=own.maxMana;
    this.char.level=own.level;this.char.gold=own.gold;this.char.xp=own.xp;
    this.char.potions=own.potions;
    this.char.mastery=own.mastery||0;
    for(const skill of own.skills){
      this.char.skills[skill.id]=own.level>=skill.unlockAt?1:0;
      this.player.skillCds[skill.id]=Math.max(0,(skill.readyAt-s.tick)/20);
      this.player.skillDurations[skill.id]=SKILLS[skill.id].cd;
    }
    this.tirtaSpent=!!own.springUsed;
    const revision=++this.viewRevision;
    if(snap || s.players!==previous.players)syncList(s.players,this.peers,this.allies,revision,snap,p=>{
      return {id:p.id,remoteHero:true,poseOffset:p.x+p.y,kind:p.cls,char:{cls:p.cls,gender:p.gender}};
    },(a,p)=>{a.name=p.name;position(a,p,snap);},p=>p.id===own.id||p.away);
    if(snap || s.enemies!==previous.enemies)syncList(s.enemies,this.mobs,this.enemies,revision,snap,
      e=>new Enemy(this,{type:e.type,x:e.x,y:e.y,lord:e.boss,champion:e.champion}),
      (a,e)=>{
        position(a,e,snap);
        if(e.type===KUM){
          this.kumRoom=e.dead ? null : (this.kumRoom || this.kumPlan);
          this.kumPlan=null;
          a.healsUsed=e.healsUsed||0;
          a.state=e.state;a.phase=e.phase;a.wind=e.wind;a.cast=e.cast;a.recovery=e.recovery;
        }
      });
    // A room snapshot includes distant enemies. Only mark a participant,
    // never an unsealed bystander, spectator or late arrival after victory.
    if(changed)this.foughtGiant=false;
    if(this.kumRoom && !own.dead && insideKum(this.kumRoom,own,.3) && !this.foughtGiant){
      this.foughtGiant=true;
      this.recordGiant('encounters');
    }
    if(this.foughtGiant && !this.kumRoom && this.mobs.get(KUM)?.dead){
      if(!own.dead)this.recordGiant('defeated');
      this.foughtGiant=false;
    }
    if(snap || s.loot!==previous.loot)syncList(s.loot,this.drops,this.pickups,revision,snap,
      o=>new Pickup(this,{...o,item:o.base?{base:o.base,rarity:o.rarity,affixes:[]}:null}),()=>{});
    if(snap){const focus=this.watching||own;this.cam.x=focus.x;this.cam.y=focus.y;}
    for(const event of s.events||[])if(event.id>this.lastEvent) {
      this.lastEvent=event.id;
      if(event.tick>=s.tick-20)this.effect(event);
    }
    this.controls.refresh(s,own);
    if(own.dead && !this.fallen){
      this.fallen=fallenReport(s,own);
      this.onVisibility();
      showResult(this);
    }
    if(this.watching){
      if(canWatch(this.watching) && this.allies.includes(this.watching))
        this.controls.showSpectator(this.watching);
      else if(!watchPeer(this))showResult(this);
    }
    if(this.deathSummary){
      const eligible=this.allies.some(canWatch) && !this.controls.expired;
      if(this.deathSummary.spectate!==eligible){
        this.deathSummary.spectate=eligible;
        this.host.interface.signature='';
      }
    }
  }
  effect(e) {
    const actor=e.actor===this.session.id?this.player:this.peers.get(e.actor);
    const cls=actor?.char?.cls;
    const point=this.cam.project(e.x,e.y);
    const color=cls?CLASSES[cls].accent:'#df9169';
    // A short snapshot can end before the painted recovery frames arrive.
    // Play each confirmed gesture once, without extending its gameplay time.
    const target=e.kind==='hurt'?(e.target===this.session.id?this.player:this.peers.get(e.target)):actor;
    if(target && !target.dead && this.lastTick-e.tick<5){
      if(e.kind==='attack'||e.kind==='cast'){
        const spell=e.kind==='cast'||cls==='dukun';
        target.networkPose={state:spell?'cast':'attack',tick:0,duration:spell?20:19,x:e.faceX??target.faceX,y:e.faceY??target.faceY};
      }else if(e.kind==='dash'){
        const x=target.tx-target.x,y=target.ty-target.y;
        const moved=Math.hypot(x,y)>.01;
        target.networkPose={state:'dash',tick:0,duration:13,x:moved?x:target.faceX,y:moved?y:target.faceY};
      }else if(e.kind==='hurt' && !target.networkPose){
        target.networkPose={state:'hurt',tick:0,duration:7,x:target.faceX,y:target.faceY};
      }
    }
    // Only the local hero speaks. Ignore old events on reconnect.
    if(target===this.player && target && this.lastTick-e.tick<5 &&
       ['attack','cast','dash','hurt','level'].includes(e.kind)){
      this.audio.hero?.(target.char,e.kind);
    }
    switch(e.kind) {
      case 'hit':case 'hurt':
        this.fx.number(point.x,point.y-18,e.value,e.kind==='hurt'?'#f08a77':'#f5d59b');
        this.combatVfx.emit('impact',e.x,e.y,{color:e.kind==='hurt'?'#d66959':color,radius:.6,life:.2});break;
      case 'attack':case 'cast':{
        if(!actor)break;
        actor.animT=0;
        const dx=e.faceX??actor.faceX,dy=e.faceY??actor.faceY,angle=Math.atan2(dy,dx);
        const move=e.skill||CLASSES[cls].startSkills[0];
        const kind=cls==='pesilat'?'pesilat':e.skill?'ring':cls==='satria'?'slash':'dart';
        const reach=kind==='dart'?(e.travel??3.2):1.65;
        this.combatVfx.emit(kind,e.x,e.y,{skill:move,move:move==='rentak_empat'?'strike':move,
          stage:move==='gong_langit'?0:1,dx,dy,angle,arc:1.1,radius:reach,color,life:.37,
          to:kind==='dart'?{x:e.x+dx*reach,y:e.y+dy*reach}:undefined});
        if(cls!=='pesilat')this.audio.play(e.kind==='cast'||cls==='dukun'?'magic':cls==='pemburu'?'bow':'swing');
        break;
      }
      case 'windup':
        if(e.target===this.session.id)beginMonsterWarning(this,e);
        else this.combatVfx.emit('gather',e.x,e.y,{color:'#e9986f',radius:1.05,life:.4});
        break;
      case 'mastery':showMastery(this,e,e.actor===this.session.id);break;
      case 'dash':case 'summon':case 'spring':
        if(e.kind==='dash' && e.step && cls)showStep(this,e,cls,e.step);
        if(e.kind==='dash' && e.actor===this.session.id)this.dashReadyAt=e.tick+20;
        this.combatVfx.emit(e.kind==='dash'?'wake':'rise',e.x,e.y,
          {color,radius:1.05,life:.4});break;
      case 'kill':case 'death':this.fx.blood(point.x,point.y-5,7);break;
      case 'level':case 'pickup':case 'potion':
        if(e.actor===this.session.id){
          this.audio.play(e.kind==='pickup'?'coin':e.kind==='potion'?'potion':'magic');
          this.fx.number(point.x,point.y-12,e.name||((e.kind==='level'?'Lv ':'+')+(e.value||'')),'#e5c778');
        }break;
    }
  }
  watch(step){if(!watchPeer(this,step))showResult(this);}
  results(){showResult(this);}
  act(action) {
    if(!this.player.dead&&!this.showMap&&!this.closed&&!document.hidden)this.connection?.command(action);
  }
  onVisibility() {
    if(!this.connection)return;
    this.connection.setMotion({...this.connection.motion,dx:0,dy:0,attack:false});
    this.connection.queue.length=0;
  }
  update(input) {
    if(!this.connection||this.closed)return;
    if(this.deathSummary)return;
    if(this.watching){
      if(input.pressed('menu')){this.results();return;}
      if(input.pressed('left'))this.watch(-1);
      if(input.pressed('right'))this.watch(1);
    }else{
      if(!this.host.interface?.treeOpen)this.updateCommands(input);
    }
    this.updateActors(input);
  }
  updateCommands(input){
    if(input.pressed('inventory') && !this.showMap){
      this.controls.party.open=!this.controls.party.open;
      if(this.controls.party.open && !input.gamepadActive && !input.isTouch)
        this.controls.roster.querySelector('button:enabled')?.focus({preventScroll:true});
    }
    if(input.pressed('map')||(this.showMap&&input.pressed('menu')))this.toggleMap();
    else if(input.pressed('menu')){
      if(this.controls.party.open)this.controls.party.open=false;
      else {this.leave();return;}
    }
    if(this.showMap){
      const old=this.routeStop;
      updateChart(this,input);
      if(this.routeStop!==old)this.controls.map.setAttribute('aria-description',this.mapDirections());
    }
    const mv=input.moveVector(),dx=mv.x+mv.y,dy=mv.y-mv.x,len=Math.hypot(dx,dy)||1;
    let ax=dx||dy?dx/len:this.player.faceX,ay=dx||dy?dy/len:this.player.faceY;
    if(input.manualAim){
      ax=input.manualAim.x;ay=input.manualAim.y;
    }else if(input.mouse.inside&&!input.isTouch&&!input.gamepadActive){
      const giant=kumAim(this,input.mouse.x,input.mouse.y);
      const to=giant ? {tx:giant.x,ty:giant.y} : this.cam.unproject(input.mouse.x,input.mouse.y);
      const mx=to.tx-this.player.x,my=to.ty-this.player.y,ml=Math.hypot(mx,my);
      if(ml>.15){ax=mx/ml;ay=my/ml;}
    }
    const enabled=!this.player.dead&&!this.showMap&&!this.host.orientationPaused;
    // Show the local aim on this frame. A confirmed cast, hit or death
    // retains its server-authored facing through the action's animation.
    if(enabled && (this.player.anim==='idle'||this.player.anim==='walk')){
      this.player.faceX=ax;this.player.faceY=ay;
    }
    this.connection.setMotion({depth:this.depth,dx:enabled?dx/len:0,dy:enabled?dy/len:0,aimX:ax,aimY:ay,attack:enabled&&input.isDown('attack')});
    if(input.pressed('attack'))this.act({attack:true});
    if(input.pressed('dash'))this.act({dash:true});
    if(input.pressed('interact'))this.act({interact:true});
    if(input.pressed('potion')||input.pressed('belt1'))this.act({potion:'obat'});
    if(input.pressed('belt2'))this.act({potion:'bai'});
    for(let i=0;i<5;i++)if(input.pressed('skill'+(i+1)))this.act({skill:i});
  }
  updateActors(input){
    this.player.dashCd=Math.max(0,((this.dashReadyAt||0)-this.lastTick)/20);
    this.hud.update(this,1/60);
    this.floorT+=1/60;this.combatVfx.update(1/60);this.fx.update();
    // A local confirmed step reaches 90% in four frames. Remote figures
    // continue through their longer interpolation window between packets.
    advanceEnvironment(this,1/60);
    const steady=this.app.data?.settings?.reducedMotion;
    const shake=steady?0:(this.fx.shakeAmt||0);
    this.cam.shakeX=shake*Math.sin(this.floorT*139);
    this.cam.shakeY=shake*.6*Math.cos(this.floorT*177);
    advance(this.player,.45,steady,!!input.manualAim || input.mouse.inside&&!input.isTouch&&!input.gamepadActive);
    for(const a of this.allies)advance(a,.27,steady);
    for(const e of this.enemies){
      advance(e,e.type===KUM && e.state==='charge' ? .66 : .27);
      if(e.cast?.online)advanceMonsterWarning(this,e,1/60);
    }
    for(const p of this.pickups)p.t+=1/60;
    const focus=this.watching||this.player;
    this.cam.x+=(focus.x-this.cam.x)*.28;this.cam.y+=(focus.y-this.cam.y)*.28;
  }
  canDescend(){
    const stairs=this.floor.stairs,p=this.own;
    return !!p && !p.dead && Math.hypot(p.x-stairs.x-.5,p.y-stairs.y-.5)<1.25 &&
      !this.enemies.some(e=>e.isBoss&&!e.dead);
  }
  toggleMap(){
    this.controls.party.open=false;
    this.host.input.cancelSticks?.();
    this.showMap=!this.showMap;this.controls.map.setAttribute('aria-pressed',String(this.showMap));
    this.controls.actions.hidden=this.showMap||this.player.dead||!!this.controls.expired;
    this.controls.root.classList.toggle('show-chart',this.showMap);
    if(this.showMap)this.controls.map.setAttribute('aria-description',this.mapDirections());
    else this.controls.map.removeAttribute('aria-description');
    this.onVisibility();
  }
  drawCombatOverlay(ctx) {
    if(this.showMap){this.drawBigMap(ctx);return;}
    drawPartyPlates(this,ctx);
    if(!this.fallen)super.drawCombatOverlay(ctx);
  }
  leave(){if(!this.closed)this.host.goNow('title');}
  dispose(){if(this.closed)return;this.closed=true;document.removeEventListener('visibilitychange',this.hidden);this.controls.dispose();void this.connection?.close();}
}
