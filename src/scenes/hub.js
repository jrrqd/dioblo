import { advanceHeroPose, warmHero } from '../hero-motion.js';
import { hubPlate } from '../hud-metal.js';
import { getLanguage, t } from '../i18n.js';
import { templeRenderer } from '../temple-renderer.js';
import { brazierFire } from '../environment.js';
import { drawBiomeDetails } from '../biome-details.js';
import { kratonAir, drawKratonYard, drawKratonGate } from '../kraton-light.js';
// DIOBLO — Loka Kadhaton · the Kraton hub.
//
// The prepare phase. Not a menu with buttons: a place. The player walks the
// courtyard of the Yogyakarta Kraton and visits the attendants before opening
// the descent gate.
//
// Under hard permadeath this screen carries the whole game's tension: the
// Lumbung granary is the only thing that survives death, so every item you
// leave here is an item you will not lose, and every item you carry down is
// a gamble.

import { W, H, clamp, randInt } from '../config.js';
import { Camera } from '../iso.js';
import { Fx } from '../fx.js';
import { Lighting, torchColor } from '../lighting.js';
import { drawPropAt } from '../gfx.js';
import { moveWithSlide } from '../collision.js';
import { drawCell, drawFootShadow, FACES, ANIM_TICKS, FRAMES } from '../art.js';
import { CLASSES } from '../classes.js';
import { loadSkillArt, loadLobbyIdles } from '../painted.js';
import { warmRewards } from '../reward-art.js';
import { layoutStation, paintStation } from '../kraton-panels.js';
import { rollBlessings } from '../data/blessings.js';
import { CODEX, AMBIENT } from '../data/lore.js';
import { BLESSING_FLAVOR } from '../data/flavor.js';
import { archiveRoster as MONSTERS } from '../field-guide.js';
import { CONSUMABLES, sellValue, canEquip, BASE_ITEMS, charStats } from '../items.js';
import { text, textLines, textWidth, panel, button, bar, vignette, wrapText, effectiveSize, drawTouchStick } from '../ui.js';

const FLOOR = 1;
const WALL = 2;

// Station nameplates. Nine pixels is the smallest size where the words
// still separate; at eight the letters of "Pintu Jelajah" touch.
const LABEL_SIZE = 9;
const LABEL_H = 18;
const stationPanels=new Set(['kitab','kiai','lumbung','pintujelajah','meditasi']);
const TOUCH_MENU={x:5,y:H-42,w:60,h:38};
const KEY_MENU={x:5,y:H-30,w:83,h:24};
const ACTION_WIDTH=136;
const menuRect=touch=>touch?TOUCH_MENU:KEY_MENU;

function hudText(ctx,value,x,y,width,size,color,align='center',serif=false){
  ctx.font=(serif?'bold ':'600 ')+Math.min(effectiveSize(size),size+1.5)+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
  ctx.textBaseline='middle';ctx.textAlign=align;
  ctx.fillStyle='#050506';ctx.fillText(value,x+.4,y+.7,width);
  ctx.fillStyle=color;ctx.fillText(value,x,y,width);
}

function nameplate(p,s,cam){
  const width=textWidth(s.label,LABEL_SIZE);
  const w=width<=32?52:width<=56?76:112;
  const y=p.y-stationHeight(s,cam)*(s.id==='meditasi'?.64:.96)-LABEL_H-3;
  return {x:p.x-w/2,y,w};
}

// Eye-to-ground distances in the standing paintings share a 202 px reference.
const BODY_SCALE = [202/211,202/189,202/201,202/199,202/196,1];
const IDLE_SECONDS = [4.8,3.6,4.1,4.4,3.0,5.7];

function stationHeight(s,camera) {
  const depth=(s.x-camera.x)+(s.y-camera.y);
  return 34*BODY_SCALE[s.idleRow]*(1+clamp(depth*.009,-.12,.12));
}

const STATIONS = [
  { id: 'kiai', art: 'kiai', x: 6.5, y: 6.5, label: 'Kiai' },
  { id: 'lumbung', art: 'lumbung', x: 18.5, y: 6.5, label: 'Lumbung' },
  { id: 'kitab', art: 'kitab', x: 6.5, y: 15.5, label: 'Kitab' },
  { id: 'pintujelajah', art: 'pintujelajah', x: 18.5, y: 15.5, label: 'Pintu Jelajah' },
  { id: 'gema', art: 'gema', x: 12.5, y: 10.5, label: 'Gema' },
  // Keep the seated figure clear of the south cornice and gatekeeper.
  { id: 'meditasi', art: 'meditasi', x: 15.5, y: 16.5, label: 'Meditasi' },
];

export function buildHub() {
  const w = 26, h = 22;
  const tiles = new Uint8Array(w * h).fill(WALL);
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) tiles[y * w + x] = FLOOR;
  }
  // A ring of columns gives the courtyard depth.
  const pillars = [[8, 8], [17, 8], [8, 13], [17, 13], [12, 5], [12, 18]];
  for (const [x, y] of pillars) {
    tiles[y * w + x] = WALL;
    tiles[y * w + x + 1] = WALL;
    tiles[(y + 1) * w + x] = WALL;
    tiles[(y + 1) * w + x + 1] = WALL;
  }
  // The descent gate, south-east.
  for (let y = 19; y < 21; y++) {
    for (let x = 20; x < 24; x++) tiles[y * w + x] = FLOOR;
  }
  const torches = [[4,4],[21,4],[4,17],[21,17],[12,3]].map(([x,y])=>({x,y}));
  const stairs = {x:22,y:19};
  const gx=stairs.x+.5, gy=stairs.y+.5;
  const bodies = [
    ...STATIONS.map(s=>({x:s.x,y:s.y,radius:s.id==='lumbung'?.48:.36})),
    ...torches.map(t=>({x:t.x+.5,y:t.y+.5,radius:.26})),
    // Two jambs leave the central archway open.
    {x:gx-.58,y:gy+.58,radius:.23}, {x:gx+.58,y:gy-.58,radius:.23},
  ];
  const stations=STATIONS.map((s,idleRow)=>({...s,idleRow,frame:0,attention:0,look:1,engaged:false}));
  // The arch shares the guard's panel. Keep it out of the attendant list
  // so it never creates a seventh body, a greeting or a second NPC label.
  const guard=stations.find(s=>s.id==='pintujelajah');
  const arch={x:gx,y:gy,id:guard.id,label:guard.label};
  return { w, h, tiles, pillars, torches, stairs, bodies, stations, arch,
    biome:{id:'kraton',tile:'kraton'},seed:0x4b524154,entrance:{x:12,y:12} };
}

export class Hub {
  constructor(app) {
    this.app = app;
    this.audio = app.audio;
    if (!app.character) {
      app.go('classSelect');
      return;
    }
    this.char = app.character;
    this.hub = buildHub();
    loadLobbyIdles();
    this.cam = new Camera();
    this._list = [];
    this._pool = [];
    this._scratch = { x: 0, y: 0 };
    this.fx = new Fx();
    this.lighting = new Lighting();
    this.t = 0;

    const spawn = this.hubFloorAt(this.hub.entrance.x,this.hub.entrance.y);
    this.px = spawn.x;
    this.py = spawn.y;
    this.cam.x = this.px;
    this.cam.y = this.py;
    this.faceX = 0;
    this.faceY = 1;
    this.anim = 'idle';
    this.frame = 0;
    this.stride=0;
    this.heroReady=warmHero(this.char.cls,this.char.gender);
    this.animT = 0;

    this.panel = null;
    this.panelData = {};
    this.buttons = [];
    this.hover = -1;
    this.message = null;
    this.messageT = 0;
    this.blessingOptions = null;
    this.codexScroll = 0;
    this.blessingScroll = 0;
    this.blessingFlavor = BLESSING_FLAVOR;

    this.audio.setMusic('hub', 0);
  }

  hubFloorAt(x, y) {
    const t = this.hub.tiles[y * this.hub.w + x];
    return { x: x + 0.5, y: y + 0.5, solid: t !== FLOOR };
  }

  solidAt(x, y) {
    if (x < 0 || y < 0 || x >= this.hub.w || y >= this.hub.h) return true;
    return this.hub.tiles[y * this.hub.w + x] !== FLOOR;
  }

  say(msg, color = '#cfc4a0') {
    this.message = msg;
    this.messageColor = color;
    this.messageT = 170;
  }

  // ── update ───────────────────────────────────────────────────────────────

  update(input) {
    const dt = 1 / 60;
    this.t += dt;
    this.updateGreetings(dt);
    if (this.messageT > 0) this.messageT--;

    if (this.panel === 'gema' && this.app.interface?.available) {
      if(input.pressed('menu') || input.pressed('interact'))this.closePanel();
      else if(input.pressed('up') || input.pressed('left'))this.app.interface.archive?.turn(-1);
      else if(input.pressed('down') || input.pressed('right'))this.app.interface.archive?.turn(1);
      this.fx.update();return;
    }
    if (this.panel) {
      // These fixed panels are rebuilt on entry and after actions. Keep
      // scrolling panels dynamic, and reflow on locale/scale changes.
      if(!stationPanels.has(this.panel) || this._lay?.lang!==getLanguage() ||
         this._lay?.scale!==effectiveSize(10))this.layoutPanel();
      this.handlePanelInput(input);
      this.fx.update();
      return;
    }

    const m=menuRect(this.app.interface?.touchLayout && !input.gamepadActive);
    if (input.pressed('menu') || (input.clicked && input.mouse.x>=m.x && input.mouse.x<=m.x+m.w &&
        input.mouse.y>=m.y && input.mouse.y<=m.y+m.h)) {
      this.app.persist();
      this.app.go('title');
      return;
    }
    if (input.clicked) {
      const overPrompt=(!this.app.interface?.touchLayout || input.gamepadActive) &&
        Math.abs(input.mouse.x-W/2)<=ACTION_WIDTH/2 && Math.abs(input.mouse.y-(H-18))<=12;
      const station=(overPrompt && this.nearestStation()) || this.stationAt(input.mouse);
      if(station) {
        this.openPanel(station.id);
        return;
      }
    }
    // Movement.
    const mv = input.moveVector();
    let wx = 0, wy = 0;
    if (mv.x || mv.y) {
      const k = mv.x, m = mv.y;
      wx = (k + m) / 2;
      wy = (m - k) / 2;
      const len = Math.hypot(wx, wy) || 1;
      wx /= len; wy /= len;
      this.faceX = wx; this.faceY = wy;
    }
    const speed = 3.2 * (mv.strength ?? 1);
    const x=this.px,y=this.py;
    this.move(wx * speed * dt, wy * speed * dt);
    this.stride=(this.stride+2.85*Math.hypot(this.px-x,this.py-y))%4;
    this.anim = Math.hypot(this.px-x,this.py-y)>0.0001 ? 'walk' : 'idle';
    advanceHeroPose(this,dt,this.app.data.settings.reducedMotion);
    this.animT += dt * 60;
    this.frame = Math.floor(this.animT / 9) % 4;

    // Interaction.
    const near = this.nearestStation();
    if (near && input.pressed('interact')) this.openPanel(near.id);

    this.cam.x += (this.px - this.cam.x) * 0.16;
    this.cam.y += (this.py - this.cam.y) * 0.16;
    this.cam.bounds = { minX: 1, maxX: this.hub.w - 2, minY: 1, maxY: this.hub.h - 2 };
    this.cam.clampTo(this.hub.w, this.hub.h);
    this.fx.update();
  }

  move(dx, dy) {
    const ent = { x: this.px, y: this.py };
    moveWithSlide((tx, ty) => this.solidAt(tx, ty), ent, dx, dy, 0.3, this.hub.bodies);
    this.px = ent.x;
    this.py = ent.y;
  }

  stationAt(mouse) {
    if(!mouse.inside)return null;
    let nearest=null,score=Infinity;
    const near=this.nearestStation();
    for(const s of this.hub.stations) {
      const p=this.cam.project(s.x,s.y);
      if(s===near){
        const {x,y,w}=nameplate(p,s,this.cam);
        if(mouse.x>=x && mouse.x<=x+w && mouse.y>=y && mouse.y<=y+LABEL_H)return s;
      }
      const distance=Math.hypot(mouse.x-p.x,mouse.y-p.y+stationHeight(s,this.cam)*(s.id==='meditasi'?.27:.43));
      if(distance<14 && distance<score){nearest=s;score=distance;}
    }
    if(nearest)return nearest;
    // The side piers and lit opening occupy the lower part of the
    // transparent 51px sprite. A nearby NPC always wins an overlap.
    const arch=this.hub.arch;
    const p=this.cam.project(arch.x,arch.y);
    const dx=Math.abs(mouse.x-p.x),dy=p.y-mouse.y;
    return dy>=-1 && dy<=40 && dx<=21-dy*.2 ? arch : null;
  }

  updateGreetings(dt) {
    const still=this.app.data.settings.reducedMotion;
    for(const s of this.hub.stations){
      const dx=this.px-s.x, dy=this.py-s.y;
      // A slightly wider exit radius prevents flicker at interaction range.
      s.engaged=Math.hypot(dx,dy)<(s.engaged?2.15:1.9);
      const horizontal=dx-dy;
      if(Math.abs(horizontal)>.14)s.look=Math.sign(horizontal);
      const target=s.engaged?s.look:0;
      const step=dt*(s.engaged?2.7:2);
      s.attention=still?target:s.attention+clamp(target-s.attention,-step,step);
    }
  }

  nearestStation() {
    let best = null, bestD = 1.9;
    for (const s of this.hub.stations) {
      const d = Math.hypot(s.x - this.px, s.y - this.py);
      if (d < bestD) { bestD = d; best = s; }
    }
    if(best)return best;
    const a=this.hub.arch;
    return Math.hypot(this.px-a.x,this.py-a.y)<bestD ? a : null;
  }

  openPanel(id, rng) {
    const input=this.app.input;
    if(input?.stickId!=null)input.releasePointer(input.stickId);
    if(id==='kitab')loadSkillArt();
    if(id==='kiai' && typeof Image!=='undefined')this.app.interface?.prepareEmblems?.();
    if(id==='lumbung')void warmRewards();
    if(stationPanels.has(id))this.messageT=0;
    this.audio.play('click');
    this.panel = id;
    this.hover=-1;
    if(id==='lumbung'){this.showWorn=false;this.storagePages=[0,0]}
    this.codexScroll = 0; this.blessingScroll = 0;
    if (id === 'meditasi') {
      const stats = charStats(this.char);
      this.char.hp = stats.maxHp; this.char.mana = stats.maxMana;
      this.char.hasSavedVitals=false;
      this.app.persist();
    }
    this.buttons = [];
    if (id === 'kiai' && !this.char.blessings.length) {
      // The roll takes an rng, so a capture can pass a seeded one and get the
      // same three offers every time.
      this.blessingOptions = rollBlessings(rng || Math.random, 3);
    }
    if(stationPanels.has(id))this.layoutPanel();
  }

  closePanel() {
    this.panel = null;
    this.buttons = [];
    this.app.persist();
  }

  // ── panel input ──────────────────────────────────────────────────────────

  handlePanelInput(input) {
    if (input.pressed('menu') || input.pressed('interact')) {
      this.closePanel();
      return;
    }
    const mx = input.mouse.x, my = input.mouse.y;
    this.hover = -1;
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { this.hover = i; break; }
    }
    if (input.clicked && this.hover >= 0) {
      const b = this.buttons[this.hover];
      if (!b.disabled && b.action) {
        this.audio.play('click');
        b.action();
        if(stationPanels.has(this.panel))this.layoutPanel();
      }
    }
    if (this.panel === 'kiai' && input.wheel) {
      this.blessingScroll = clamp(this.blessingScroll + input.wheel * 12, 0, this.blessingMaxScroll || 0);
    }
    if (this.panel === 'gema' && input.wheel) {
      this.codexScroll = clamp(this.codexScroll + input.wheel * 12, 0, this.codexMaxScroll());
    }
  }

  // Registers a button for the hit test. `opts` carries the extra state the
  // painter needs, so the painter never has to guess whether a button is the
  // selected one.
  addButton(x, y, w, h, label, action, disabled = false, opts = {}) {
    const b = { x, y, w, h, label, action, disabled, ...opts };
    this.buttons.push(b);
    return b;
  }

  // ── draw ─────────────────────────────────────────────────────────────────

  draw(ctx) {
    for(const s of this.hub.stations){
      s.drawHeight=stationHeight(s,this.cam);
      const phase=this.t/IDLE_SECONDS[s.idleRow]+s.idleRow*.37;
      const strength=Math.abs(s.attention);
      // Settle the current idle toward its resting frame before lifting the prop.
      const cycle=(phase+.5)%1-.5;
      const idleWeight=Math.max(0,1-strength/.25);
      s.frame=this.app.data.settings.reducedMotion?0:(Math.round(cycle*idleWeight*24)+24)%24;
      s.greetingFrame=strength>.25?5+Math.sign(s.attention)*Math.round((strength-.25)/.75*5):null;
    }
    const hero = {x:this.px,y:this.py,faceX:this.faceX,faceY:this.faceY,frame:this.frame,anim:this.anim,animT:this.animT,stride:this.stride,poseTime:this.poseTime,poseSteady:this.poseSteady,poseOctant:this.poseOctant,game:this};
    const gpu = templeRenderer();
    if (gpu?.render(ctx,this.hub,this.cam,hero,this.t,this,this.hub.stations)) {
      this.rendererName = 'WebGL';
    } else {
      this.rendererName='Canvas';
      this.drawWorld(ctx,hero);
    }
    const near=this.nearestStation();
    kratonAir(ctx,this,near);
    if(near && near!==this.hub.arch && !this.panel && !this.app.interface?.blocking)this.drawStationLabel(ctx,this.cam.project(near.x,near.y),near);
    if(!stationPanels.has(this.panel))this.drawHud(ctx);
    if (this.panel) this.drawPanel(ctx);
    else drawTouchStick(ctx,this.app.input);
  }

  drawWorld(ctx,hero) {
    drawKratonYard(ctx,this);
    drawBiomeDetails(ctx,this.hub,this.cam,this.t,this.app.data.settings,hero);
    const hub = this.hub;
    // Pooled, for the same reason the dungeon list is: a fresh list of
    // objects every frame made the scavenger pause the game.
    const list = this._list;
    const pool = this._pool;
    list.length = 0;
    let n = 0;
    const take = () => {
      let it = pool[n];
      if (!it) {
        it = { d: 0, kind: '', x: 0, y: 0, p: { x: 0, y: 0 }, s: null };
        pool[n] = it;
      }
      n++;
      return it;
    };
    for (const s of this.hub.stations) {
      const it = take();
      it.d = s.x + s.y + 0.03; it.kind = 'npc'; it.s = s;
      this.cam.project(s.x, s.y, it.p);
      list.push(it);
    }
    // Sort each torch with the actors so it never paints over a nearer face.
    for(const torch of hub.torches){
      const it=take();
      it.d=torch.x+torch.y+1;it.kind='torch';it.x=torch.x;it.y=torch.y;
      this.cam.project(torch.x+.5,torch.y+.5,it.p);
      list.push(it);
    }
    const gate=take();
    gate.d=hub.arch.x+hub.arch.y;gate.kind='gate';
    this.cam.project(hub.arch.x,hub.arch.y,gate.p);
    list.push(gate);
    {
      const it = take();
      it.d = this.px + this.py + 0.05; it.kind = 'player';
      list.push(it);
    }

    list.sort((a, b) => a.d - b.d);

    const pp=this.cam.project(this.px,this.py,this._scratch);
    const settings=this.app.data.settings;
    const time=settings.reducedMotion?0:this.t;
    this.lighting.begin('#787f8e');
    this.lighting.add(pp.x,pp.y-10,83,'rgba(255,199,136,0.50)',1);
    for(const it of list){
      const p=it.p;
      if(it.kind==='npc'){
        this.drawNpc(ctx,p,it.s);
        this.lighting.add(p.x,p.y-13,32,'rgba(255,205,144,0.33)',1);
      }else if(it.kind==='torch'){
        const seed=it.x*2.371+it.y*5.183;
        drawPropAt(ctx,'torch',p.x,p.y);
        brazierFire(ctx,p.x,p.y-19,time,seed,settings);
        this.lighting.add(p.x,p.y-21,78,torchColor(time*7+seed)+'0.85)',1);
      }else if(it.kind==='gate'){
        // Mirror the WebGL monument fade when approaching between the
        // pillars. Keep the player readable until the depth order flips.
        const overlap=Math.min((29-Math.abs(p.x-pp.x))/10,(58-p.y+pp.y)/14);
        ctx.globalAlpha=1-.78*clamp(overlap,0,1);
        drawKratonGate(ctx,p);
        ctx.globalAlpha=1;
        this.lighting.add(p.x,p.y-12,53,'rgba(255,196,107,0.72)',1);
      }else if(it.kind==='player')this.drawPlayer(ctx);
    }
    this.lighting.apply(ctx);
    vignette(ctx, 0.25);
    this.fx.drawParticles(ctx);
  }

  drawNpc(ctx, p, s) {
    drawFootShadow(ctx, s.art, p.x, p.y);
    drawCell(ctx,s.art,'idle',s.frame,p.x,p.y,false,null,s);
  }

  drawStationLabel(ctx,p,s) {
    const {x,y,w}=nameplate(p,s,this.cam);
    ctx.save();
    hubPlate(ctx,x,y,w,LABEL_H);
    hudText(ctx,t(s.label),p.x,y+LABEL_H/2,w-19,LABEL_SIZE,'#ffe6b7','center',true);
    ctx.restore();
  }

  drawPlayer(ctx) {
    const p = this.cam.project(this.px, this.py);
    const cls = CLASSES[this.char.cls];
    drawFootShadow(ctx, cls.art, p.x, p.y);
    const frame = Math.floor(this.animT / (ANIM_TICKS[this.anim] || 10)) % FRAMES;
    const wantLeft = this.faceX < -0.05;
    const flip = (FACES[cls.art] || 'right') === 'right' ? wantLeft : !wantLeft;
    drawCell(ctx,cls.art,this.anim,frame,p.x,p.y,flip,{x:this.faceX,y:this.faceY},this);
  }

  drawHud(ctx) {
    const ch=this.char,stats=charStats(ch);
    const en=getLanguage()==='en',pad=this.app.input.gamepadActive;
    const touch=this.app.interface?.touchLayout && !pad;
    ctx.save();
    hubPlate(ctx,3,1,158,31,'vitals');
    hudText(ctx,fitText(ch.name,9,60),13,12,60,10,'#ffedce','left',true);
    hudText(ctx,CLASSES[ch.cls].name+'  ·  Lv '+ch.level,151,12,73,8.5,'#ebca90','right');
    bar(ctx,14,21,61,4,ch.hp/stats.maxHp,'#b83935');
    bar(ctx,89,21,61,4,ch.mana/stats.maxMana,'#397fb2');
    hubPlate(ctx,W/2-69,0,138,29,'crown');
    hudText(ctx,'KRATON',W/2,12,82,13,'#ffe2a5','center',true);
    hubPlate(ctx,W-105,1,102,23);
    hudText(ctx,(ch.gold||0)+' '+t('Koin'),W-54,12.5,80,9,'#f7cb80');
    if(!this.panel && !this.app.interface?.blocking){
      const station=this.nearestStation();
      const m=menuRect(touch);
      hubPlate(ctx,m.x,m.y,m.w,m.h);
      hudText(ctx,touch?'Menu':pad?'B  ·  Menu':'ESC  ·  Menu',m.x+m.w/2,m.y+m.h/2,m.w-20,touch?11:9,'#ffe1aa','center',true);
      // Touch uses the actual DOM button when in range. Never put a
      // second movement prompt behind it or under an active thumb.
      if(!(touch && (station || this.app.input.touch?.active))){
        const hint=touch ? (en?'Drag on the left to walk':'Geser sisi kiri untuk berjalan') :
          station ? (pad?'[X]  ':'[F]  ')+t(station.label) :
          pad ? (en?'Approach a station and press X':'Dekati tempat tujuan lalu tekan X') :
          (en?'Select a destination or walk up and press F':'Pilih tujuan atau dekati lalu tekan F');
        const w=station?ACTION_WIDTH:touch?190:254;
        hubPlate(ctx,(W-w)/2,H-30,w,24);
        hudText(ctx,hint,W/2,H-18,w-24,9,station?'#ffe4aa':'#eedfc6');
      }
    }
    if(this.messageT>0){
      ctx.globalAlpha=Math.min(1,this.messageT/30);
      hudText(ctx,t(this.message),W/2,H-51,W-40,9,this.messageColor||'#cfc4a0');
    }
    ctx.restore();
  }

  // ── panels ───────────────────────────────────────────────────────────────
  //
  // Layout owns the geometry, the draw pass only paints it.
  //
  // This split is not tidiness. The hit test ran against a button list that
  // was rebuilt in the DRAW pass, while the list the click was tested against
  // was rebuilt in the layout pass. The two never agreed: the layout pass
  // cleared the list and registered only a handful of structural buttons
  // ("Tutup", the Kiai shop, "Akhiri Latihan"), while every button the player
  // could actually see -- TURUN, the floor buttons, the three blessings, the
  // stash and bag slots, the skill rows -- was registered later, in the draw
  // function. So the gate could be seen and could not be clicked, and the
  // hover highlight was computed against the wrong list.
  //
  // Now layoutPanel() registers every button and stores the geometry on
  // this._lay, and the draw functions read the same numbers. The button that
  // is painted is the button that is hit-tested, by construction.

  layoutPanel() {
    this.buttons = [];
    const ch = this.char;
    const lay = { panel:this.panel,lang:getLanguage(),scale:effectiveSize(10) };
    this._lay = lay;

    switch (this.panel) {
      case 'kitab':
      case 'kiai':
      case 'lumbung':
        layoutStation(this,lay);
        break;

      case 'pintujelajah': {
        this.addButton(382, 13, 72, 39, t('Tutup'), () => this.closePanel());
        const maxDepth = Math.max(1, (ch.deepest || 0) + 1);
        const sel = this.panelData.depth || 1;
        lay.maxDepth = maxDepth;
        lay.sel = sel;
        lay.floors = [];
        for (let d = 1; d <= Math.min(maxDepth, 6); d++) {
          const x = 33 + (d - 1) * 70;
          const risk = d > (ch.deepest || 0) ? 'BARU' : 'aman';
          const target=this.addButton(x, 110, 64, 40, 'L' + d, () => {
            this.panelData.depth = d;
            this.say((getLanguage()==='en'?'Selected floor ':'Dipilih: lantai ') + d);
          }, false, { selected: d === sel });
          lay.floors.push({target,risk});
        }
        lay.diff = 1 + Math.max(0, sel - (ch.deepest || 0) - 1) * 0.35;
        // The depth is read at click time, not captured at paint time, so the
        // floor the player picked is the floor they get.
        this.addButton(292, 192, 154, 44, getLanguage()==='en'?'DESCEND':'TURUN', () => {
          const depth = this.panelData.depth || 1;
          this.closePanel();
          this.app.go('game', { depth });
        });
        break;
      }

      case 'meditasi': {
        this.addButton(163, 170, 154, 40, t('Selesai'), () => this.closePanel());
        break;
      }
      case 'gema': {
        this.addButton(72, 218, 80, 16, 'Naik', () => { this.codexScroll = Math.max(0, this.codexScroll - 70); });
        this.addButton(160, 218, 80, 16, 'Turun', () => { this.codexScroll = Math.min(this.codexMaxScroll(), this.codexScroll + 70); });
        this.addButton(366, 27, 50, 11, 'Tutup', () => this.closePanel());
        break;
      }

      default:
        break;
    }
  }

  drawPanel(ctx) {
    switch (this.panel) {
      case 'meditasi':
      case 'pintujelajah': return paintStation(ctx,this);
      case 'kiai': return this.drawKiai(ctx);
      case 'lumbung': return this.drawLumbung(ctx);
      case 'kitab': return this.drawKitab(ctx);
      case 'gema': if(!this.app.interface?.available)return this.drawGema(ctx); return;
      default: return;
    }
  }

  // Paints the registered buttons. The list is the same list the hit test
  // used, so the box the player sees is the box the player has to click.
  paintButtons(ctx) {
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      button(ctx, b, { hot: this.hover === i, disabled: b.disabled, selected: b.selected });
    }
  }

  drawKiai(ctx) { paintStation(ctx,this); }
  drawLumbung(ctx) { paintStation(ctx,this); }
  drawKitab(ctx) { paintStation(ctx,this); }

  drawGema(ctx) {
    panel(ctx, 60, 26, 360, 216, { title: 'Gema' });
    text(ctx, 'Catatan Hantu', 72, 42, '#c8a03c', { size: 9 });
    const ids = Object.keys(MONSTERS);
    ctx.save(); ctx.beginPath(); ctx.rect(72, 56, 218, 152); ctx.clip();
    let y = 56 - this.codexScroll;
    for (const id of ids) {
      const m = MONSTERS[id];
      const c = CODEX[id];
      text(ctx, m.name, 74, y, m.boss ? '#c8402f' : '#cfc4a0', { size: 9 });
      text(ctx, c ? c.region || m.source : m.source, 200, y, '#8a8070', { size: 8 });
      y += 13;
      if (c && c.lore) {
        const lines = wrapText(c.lore, 8, 214);
        textLines(ctx, lines, 74, y, '#a39c8b', { size: 8, lineHeight: effectiveSize(8) + 2 });
        y += lines.length * (effectiveSize(8) + 2);
      }
      y += 2;
    }

    ctx.restore();

    // Cakra ledger.
    ctx.save(); ctx.beginPath(); ctx.rect(298, 40, 110, 168); ctx.clip();
    const cakra = this.app.data.cakra || [];
    if (cakra.length) {
      text(ctx, 'Cakra', 300, 42, '#c8a03c', { size: 9 });
      let ky = 56;
      for (const rec of cakra.slice(0, 6)) {
        text(ctx, rec.name + ' · ' + (CLASSES[rec.cls]?.name || '?') + ' · L' + rec.deepest, 300, ky, '#cfc4a0', { size: 8 });
        ky += 11;
      }
    }

    ctx.restore();
    this.paintButtons(ctx);
  }

  // ── actions ──────────────────────────────────────────────────────────────

  buy(id, price) {
    const ch = this.char;
    if (ch.gold < price) { this.say('Koin tidak cukup.', '#e04a30'); return; }
    ch.gold -= price;
    ch.potions[id] = (ch.potions[id] || 0) + 1;
    this.app.persist();
    this.audio.play('coin');
    this.say('Dibeli: ' + (CONSUMABLES[id]?.name || id));
  }

  sellJunk() {
    const ch = this.char;
    let gold = 0, n = 0;
    ch.inv = ch.inv.filter((it) => {
      if (it.rarity === 'putih') { gold += sellValue(it); n++; return false; }
      return true;
    });
    ch.gold += gold;
    this.app.persist();
    this.audio.play('coin');
    this.say(n ? n + ' barang dijual, +' + gold + ' Koin' : 'Tidak ada barang putih.');
  }

  respec() {
    const ch = this.char;
    let spent = 0;
    for (const sid in ch.skills) spent += ch.skills[sid];
    ch.skillPoints = spent;
    ch.skills = {};
    const cls = CLASSES[ch.cls];
    for (const s of cls.startSkills) ch.skills[s] = 1;
    this.app.persist();
    this.say('Latihan diulang. ' + spent + ' poin dikembalikan.');
  }
}

// ── helpers ────────────────────────────────────────────────────────────────

function charMaxHp(ch) { return charStats(ch).maxHp; }
function charMaxMana(ch) { return charStats(ch).maxMana; }

// Truncates a string to a PIXEL width, not a character count. The pixel font
// is not monospaced, so a character count either overflows the box or wastes
// half of it.
function fitText(str, size, maxW) {
  let s = String(str || '');
  if (!s) return '';
  if (textWidth(s, size) <= maxW) return s;
  while (s.length > 1 && textWidth(s + '…', size) > maxW) s = s.slice(0, -1);
  return s + '…';
}
