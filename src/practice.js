import { warmFloor } from "./monster-motion.js";
import { loadSorcery } from "./sorcery.js";
import { view } from "./boss-court.js";
import { finishRound, drawRunClock, order } from './guardian-run.js';
import { carveCourt, finishStone } from './court-plan.js';
import { BOSS_MOVES } from './boss-moves.js';
import { drawDrillExit } from './drill-footwork.js';
// A one-opponent exhibition. Only input, audio and the leave callback connect
// to the running app. All campaign data belongs to a separate character sheet.
import { Game } from './scenes/game.js';
import { MONSTERS } from './data/monsters.js';
import { CLASSES, makeCharacter } from './classes.js';
import { BIOMES, biomeFor } from './data/biomes.js';
import { bfsDistances } from './dungeon.js';
import { rollItem } from './items.js';
import { W, H } from './config.js';
import { getLanguage } from './i18n.js';

const weapons={satria:'tombak',pemburu:'sumpit',dukun:'tongkat',pesilat:null};
const bossDepth={buto_ijo:5,rangda:15,sundel_bolong:2,bujang_ganong:15,nyai_roro_kidul:13,batara_kala:31};
const returnFrames=72;

function practiceApp(realApp,id,cls,gender) {
  const hero=makeCharacter(cls,CLASSES[cls].name,gender);
  hero.level=5;
  hero.gold=0;
  hero.stats={daya:3,vitalitas:2,fokus:4};
  if(weapons[cls])hero.equipped.weapon=rollItem(weapons[cls],5,()=>.5,'putih');
  hero.equipped.chest=rollItem('baju',5,()=>.5,'putih');
  hero.tutorial={move:true,attack:true,dash:true,skill:true,equip:true};
  for(const skill of CLASSES[cls].skills)hero.skills[skill]=2;
  return {
    practiceId:id,character:hero,audio:realApp.audio,input:realApp.input,
    get worldScale(){return realApp.worldScale;},
    interface:{get controls(){return realApp.interface?.controls;}},
    data:{settings:{...realApp.data.settings},character:hero,stash:[],cakra:[]},
    persist(){},recordRun(){},
  };
}

function room(id,seed) {
  const boss=!!MONSTERS[id].boss;
  const biome=boss ? biomeFor(bossDepth[id]) :
    BIOMES.find(area=>area.pool.some(([type])=>type===id)) || BIOMES[0];
  const w=21,h=21,tiles=new Uint8Array(w*h);
  const entrance={x:8,y:12};
  const f={
    w,h,seed,tiles,entrance,depth:1,biome,kind:boss?'lord':'normal',layout:'practice',
    monsters:[{x:11,y:9,type:id,lord:boss}],items:[],props:[],torches:[],
    // Game's canvas pass expects a coordinate. Keep its beacon out of view.
    stairs:{x:-128,y:-128},
  };
  const arena=carveCourt(f,id,10,10);
  arena.role='arena';
  f.rooms=[arena];
  finishStone(f,arena);
  f.dist=bfsDistances(tiles,w,h,entrance.x,entrance.y);
  return f;
}

export class Practice extends Game {
  constructor(realApp,{id,returnTo,cls,gender,drill,run}={}) {
    if(!Object.hasOwn(MONSTERS,id))id='tuyul';
    if(!Object.hasOwn(weapons,cls))cls='satria';
    super(practiceApp(realApp,id,cls,gender),{depth:1,seed:0x1d10b10});
    this.practice=true;
    this.id=id;
    const chosen=BOSS_MOVES[id]?.find(m=>m.kind===drill);
    if(chosen){
      const e=this.opponent;
      e.drill=chosen;
      e.phase=chosen.minPhase;
      // A short-range move must connect from its initial position. During
      // repetitions the lord walks into range before locking the warning.
      if(chosen.shape==='disc'||chosen.shape==='sector')e.castRange=chosen.radius*.86;
      this.drill={kind:chosen.kind,attempts:0,hits:0};
    }
    this.returnTo=returnTo==='hub'?'hub':'title';
    this.run=run;
    this.roundTicks=0;
    // Only the timed challenge waits at the starting line. An unavailable
    // atlas falls back to the base cast, and the exit stays live throughout.
    if(run && typeof Image!=='undefined'){
      this.readyTicks=300;
      this.roundReady=Promise.allSettled([this.heroReady,this.prepareGuardian(id)])
        .then(()=>{this.readyTicks=0;});
    }
    this.leave=result=>run?finishRound(realApp,this,result):realApp.leavePractice(this.returnTo,id,result);
    this.practiceResult=null;
    this.finished=false;
    // Every opponent deserves the health bar in a duel. Suppress the stairs
    // compass, which is meaningful only during exploration.
    this.hud.activeElite=this.opponent;
    this.hud.trail=1;
    this.hud.update=(_,dt)=>{
      this.hud.trail=Math.max(this.opponent.hp/this.opponent.maxHp,this.hud.trail-dt*.45);
    };
    this.hud.minimap=()=>{};
  }

  prepareGuardian(id) {
    const jobs=[warmFloor([{type:id}]),view(id).decode()];
    if(!this.app.data.settings.reducedMotion)jobs.push(loadSorcery(id).ready);
    return Promise.allSettled(jobs);
  }

  // Game calls this hook during construction before starting the music.
  spawnFloor() {
    this.floor=room(this.app.practiceId,this.seed);
    const {entrance}=this.floor;
    this.cam.x=this.player.x=entrance.x+.5;
    this.cam.y=this.player.y=entrance.y+.5;
    this.player.faceX=Math.SQRT1_2;
    this.player.faceY=-Math.SQRT1_2;
    super.spawnFloor();
    const e=this.opponent=this.enemies[0];
    // Preserve pattern, movement, resistance, armour and phase thresholds.
    // Normalize endurance so early foes survive a combo and late lords can
    // be practised without wearing endgame equipment.
    const tier=e.def.tier;
    e.maxHp=e.hp=e.isBoss ? Math.round(350+e.def.hp*.08) : Math.round(86+e.def.hp*.63);
    e.dmgMin=e.isBoss?24:8+tier*2;
    e.dmgMax=e.isBoss?37:e.dmgMin+6;
    e.cd=.75;
  }

  enemyAttack(e) {
    // Count released casts, never windups interrupted by a stun or a root.
    super.enemyAttack(e);
    if(this.drill && e.cast && !e.cast.cancelled)this.drill.attempts++;
  }
  recordHit(cast) {
    // A fan can touch the hero with more than one projectile.
    if(this.drill && !cast.scored){
      this.drill.hits++;
      cast.scored=true;
    }
  }
  nextFloor() {}
  gainXp() {}
  collect() {return false;}
  finishDeath() {this.die();}
  die() {
    if(this.practiceResult)return;
    this.player.anim='dead';
    this.audio.play('die');
    this.audio.setMusic(null);
    this.resolveDuel('lost');
  }
  onEnemyDeath(enemy) {
    if(this.practiceResult)return;
    this.audio.play('die');
    this.combatVfx.emit('rise',enemy.x,enemy.y,{radius:1.7,color:'#ffe4a9',life:.95});
    this.resolveDuel('won');
  }
  resolveDuel(result) {
    this.practiceResult=result;
    this.remaining=returnFrames;
    this.projectiles.length=0;
    this.cam.shakeX=this.cam.shakeY=0;
  }
  exit(result) {
    if(this.finished)return;
    this.finished=true;
    this.leave(result);
  }
  update(input) {
    if(this.finished)return;
    if(input.pressed('menu'))return this.exit(this.run?'exit':this.practiceResult || 'exit');
    if(this.readyTicks>0){this.readyTicks--;return;}
    if(this.run && !this.prefetched && this.opponent.hp<=this.opponent.maxHp*.5 && typeof Image!=='undefined'){
      this.prefetched=true;
      const next=order[this.run.splits.length+1];
      if(next)this.prepareGuardian(next);
    }
    if(this.practiceResult) {
      this.floorT+=1/60;
      this.combatVfx.update(1/60);
      this.fx.update();
      if(this.opponent.dead){
        this.opponent.update(1/60);
        // Finish the last swing, then settle while the court clears.
        const p=this.player;
        p.animT++;
        p.hurtT=Math.max(0,p.hurtT-1);
        p.dashT=Math.max(0,p.dashT-1);
        if(p.animT>17 && p.anim!=='idle'){p.anim='idle';p.animT=0;p.frame=0;}
      }
      this.hud.update(this,1/60);
      if(--this.remaining<=0)this.exit(this.practiceResult);
      return;
    }
    this.showInv=this.showMap=false;
    // Do not consume or clear actions on the shared input device.
    if(this.sourceInput!==input) {
      this.sourceInput=input;
      this.duelInput=Object.create(input);
      this.duelInput.pressed=action=>action!=='inventory' && action!=='map' &&
        action!=='menu' && input.pressed(action);
    }
    if(this.run)this.roundTicks++;
    super.update(this.duelInput);
  }

  drawTelegraphs(ctx) {
    super.drawTelegraphs(ctx);
    if(this.drill && !this.practiceResult)drawDrillExit(ctx,this);
  }

  drawHud(ctx) {
    super.drawHud(ctx);
    if(this.run)drawRunClock(ctx,this);
    if(this.readyTicks>0){
      ctx.save();
      ctx.fillStyle='#080a10b3';ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';
      ctx.fillStyle='#ffd992';ctx.font='bold 16px Georgia,serif';
      ctx.fillText(this.opponent.def.name,W*.5,H*.5-2);
      ctx.font='9px system-ui,sans-serif';ctx.fillStyle='#fff1da';
      ctx.fillText(getLanguage()==='en'?'Preparing the arena…':'Menyiapkan arena…',W*.5,H*.5+15);
      ctx.restore();
      return;
    }
    if(this.drill && !this.practiceResult){
      const en=getLanguage()==='en';
      const {attempts,hits}=this.drill;
      ctx.save();
      ctx.textAlign='right';
      ctx.font='600 8px system-ui,sans-serif';
      ctx.fillStyle='#0b0b14de';ctx.fillRect(W-101,6,96,17);
      ctx.fillStyle='#ffe1a5';
      ctx.fillText((en?'Casts ':'Jurus ')+attempts+'  ·  '+(en?'Hits ':'Kena ')+hits,W-10,17,86);
      ctx.restore();
    }
    if(!this.practiceResult || (this.opponent.isBoss && this.practiceResult==='won'))return;
    const en=getLanguage()==='en',won=this.practiceResult==='won';
    ctx.save();
    ctx.fillStyle='rgba(12,10,14,.86)';
    ctx.fillRect(W/2-96,H/2-15,192,30);
    ctx.fillStyle=won?'#ffe1a5':'#ffb4a2';
    ctx.font='bold 13px Georgia,serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(won?(en?'Victory':'Menang'):(en?'Defeat':'Kalah'),W/2,H/2,174);
    ctx.restore();
  }
}
