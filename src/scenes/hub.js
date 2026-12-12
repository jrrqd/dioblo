import { advanceHeroPose, warmHero } from '../hero-motion.js';
import { getLanguage } from '../i18n.js';
import { templeRenderer } from '../temple-renderer.js';
import { torchAtmosphere } from '../environment.js';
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

import { W, H, TILE_W, TILE_H, WALL_H, RARITY_COLOR, clamp, randInt } from '../config.js';
import { Camera } from '../iso.js';
import { Fx } from '../fx.js';
import { Lighting, torchColor } from '../lighting.js';
import { drawFloor, drawWall, drawPropAt, drawSprite, drawShadow } from '../gfx.js';
import { moveWithSlide } from '../collision.js';
import { drawCell, drawFootShadow, FACES, ANIM_TICKS, FRAMES } from '../art.js';
import { CLASSES } from '../classes.js';
import { drawSkillIcon, loadSkillArt, loadLobbyIdles } from '../painted.js';
import { SKILLS } from '../skills.js';
import { SKILL_TEXT } from '../data/skills_text.js';
import { BLESSINGS, rollBlessings } from '../data/blessings.js';
import { CODEX, NPC_LORE, AMBIENT } from '../data/lore.js';
import { BLESSING_FLAVOR } from '../data/flavor.js';
import { MONSTERS } from '../data/monsters.js';
import { CONSUMABLES, itemName, sellValue, canEquip, BASE_ITEMS, charStats } from '../items.js';
import { text, textLines, textWidth, panel, button, bar, vignette, wrapText, effectiveSize, drawTouchStick } from '../ui.js';

const FLOOR = 1;
const WALL = 2;
const VOID = 0;

// Station nameplates. Nine pixels is the smallest size where the words
// still separate; at eight the letters of "Pintu Jelajah" touch.
const LABEL_SIZE = 9;
const LABEL_H = 12;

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
  // A station must sit clear of the south wall. The wall face is 26px tall
  // and the tile diagonally behind a station at y=18.5 covered all but the
  // head of the figure.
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
  return { w, h, tiles, pillars, torches, stairs, bodies, stations };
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
    this._range = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    this._scratch = { x: 0, y: 0 };
    this.fx = new Fx();
    this.lighting = new Lighting();
    this.t = 0;

    const spawn = this.hubFloorAt(12, 12);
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
      this.layoutPanel();
      this.handlePanelInput(input);
      this.fx.update();
      return;
    }

    if (input.pressed('menu') || (input.clicked && input.mouse.x < 90 && input.mouse.y > H-22)) {
      this.app.persist();
      this.app.go('title');
      return;
    }
    if (input.clicked) {
      const station=this.stationAt(input.mouse);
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
      const top=p.y-stationHeight(s,this.cam)*(s.id==='meditasi'?.64:.96)-LABEL_H-2;
      const dx=Math.abs(mouse.x-p.x);
      if(s===near && dx<=textWidth(s.label,LABEL_SIZE)/2+5 && mouse.y>=top-2 && mouse.y<=top+LABEL_H+2)return s;
      const distance=Math.hypot(dx,mouse.y-p.y+stationHeight(s,this.cam)*(s.id==='meditasi'?.27:.43));
      if(distance<14 && distance<score){nearest=s;score=distance;}
    }
    return nearest;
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
    return best;
  }

  openPanel(id, rng) {
    const input=this.app.input;
    if(input?.stickId!=null)input.releasePointer(input.stickId);
    if(id==='kitab')loadSkillArt();
    this.audio.play('click');
    this.panel = id;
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
      if (b.blessing && (my < 96 || my >= 186)) continue;
      if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { this.hover = i; break; }
    }
    if (input.clicked && this.hover >= 0) {
      const b = this.buttons[this.hover];
      if (!b.disabled && b.action) {
        this.audio.play('click');
        b.action();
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
    } else this.drawWorld(ctx);
    const near=this.nearestStation();
    if(near && !this.panel)this.drawStationLabel(ctx,this.cam.project(near.x,near.y),near);
    this.drawHud(ctx);
    if (this.panel) this.drawPanel(ctx);
    else drawTouchStick(ctx,this.app.input);
  }

  // The courtyard stands on a dark stone yard. Drawn at full brightness on
  // purpose: the ambient light map multiplies the whole scene, so a "dark"
  // ground colour here would come out as pure black and the courtyard would
  // float in a void.
  drawGroundPlane(ctx) {
    ctx.fillStyle = '#4a4234';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(122,108,84,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // The two isometric slopes, one tile apart, so the yard reads as ground
    // rather than as a flat wash.
    for (let i = -H; i <= W + H; i += TILE_W) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H * 0.5, H);
    }
    for (let i = -H; i <= W + H; i += TILE_W) {
      ctx.moveTo(i, H);
      ctx.lineTo(i + H * 0.5, 0);
    }
    ctx.stroke();
    // A few scattered flagstones to break up the grid.
    ctx.fillStyle = 'rgba(104,92,70,0.5)';
    for (let i = 0; i < 34; i++) {
      const gx = ((i * 137) % W);
      const gy = ((i * 71) % H);
      ctx.fillRect(gx, gy, 7, 3);
    }
  }

  drawWorld(ctx) {
    this.drawGroundPlane(ctx);
    const hub = this.hub;
    const r = this.cam.visibleRange(hub.w, hub.h, this._range);
    // Pooled, for the same reason the dungeon list is: a fresh list of
    // objects every frame made the scavenger pause the game.
    const list = this._list;
    const pool = this._pool;
    list.length = 0;
    let n = 0;
    const take = () => {
      let it = pool[n];
      if (!it) {
        it = { d: 0, kind: '', x: 0, y: 0, t: 0, p: { x: 0, y: 0 }, s: null };
        pool[n] = it;
      }
      n++;
      return it;
    };
    for (let y = r.minY; y <= r.maxY; y++) {
      for (let x = r.minX; x <= r.maxX; x++) {
        const t = hub.tiles[y * hub.w + x];
        if (t === VOID) continue;
        // Cull what cannot be on screen. The visible range is a generous
        // square, but the viewport is a diamond, so most of the tiles in it
        // were being drawn entirely off-screen.
        const p = this.cam.project(x + 0.5, y + 0.5, this._scratch);
        if (p.x < -TILE_W / 2 || p.x > W + TILE_W / 2) continue;
        if (p.y < -TILE_H / 2) continue;
        if (p.y > (t === WALL ? H + TILE_H / 2 + WALL_H : H + TILE_H / 2)) continue;
        const it = take();
        it.d = x + y; it.kind = 'tile'; it.x = x; it.y = y; it.t = t;
        it.p.x = p.x; it.p.y = p.y;
        list.push(it);
      }
    }
    for (const s of this.hub.stations) {
      const it = take();
      it.d = s.x + s.y + 0.03; it.kind = 'npc'; it.s = s;
      this.cam.project(s.x, s.y, it.p);
      list.push(it);
    }
    // The gate.
    {
      const it = take();
      it.d = 42.5; it.kind = 'gate';
      this.cam.project(hub.stairs.x+.5, hub.stairs.y+.5, it.p);
      list.push(it);
    }
    {
      const it = take();
      it.d = this.px + this.py + 0.05; it.kind = 'player';
      list.push(it);
    }

    list.sort((a, b) => a.d - b.d);

    for (const it of list) {
      if (it.kind === 'tile' && it.t === FLOOR) drawFloor(ctx, 'reruntuhan_kuil', it.x, it.y, it.p.x, it.p.y);
    }
    for (const it of list) {
      if (it.kind === 'tile' && it.t === WALL) drawWall(ctx, 'reruntuhan_kuil', it.x, it.y, it.p.x, it.p.y);
      else if (it.kind === 'npc') this.drawNpc(ctx, it.p, it.s);
      else if (it.kind === 'gate') this.drawGate(ctx, it.p);
      else if (it.kind === 'player') this.drawPlayer(ctx);
    }

    // Lighting: torch posts around the courtyard.
    this.lighting.begin('#3c342a');
    const pp = this.cam.project(this.px, this.py);
    this.lighting.add(pp.x, pp.y - 10, 96, 'rgba(255,190,120,0.5)', 1);
    for (const {x:tx,y:ty} of hub.torches) {
      const tp = this.cam.project(tx + 0.5, ty + 0.5);
      drawPropAt(ctx, 'torch', tp.x, tp.y);
      torchAtmosphere(ctx,tp.x,tp.y-12,this.t,tx,this.app.data.settings);
      const c = torchColor(this.t * 7 + tx);
      this.lighting.add(tp.x, tp.y - 12, 78, c + '0.85)', 1);
      // The flame sits in the bowl of the post. It used to float 11px above
      // it, which read as a stray orange square.
      const fl = 0.75 + Math.sin(this.t * 9 + tx * 1.7) * 0.25;
      const fh = Math.max(2, Math.round(4 * fl));
      ctx.fillStyle = c + '1)';
      ctx.fillRect(Math.round(tp.x) - 1, Math.round(tp.y) - 12, 3, fh);
      ctx.fillStyle = '#fff2c4';
      ctx.fillRect(Math.round(tp.x), Math.round(tp.y) - 11, 1, 2);
    }
    this.lighting.apply(ctx);
    vignette(ctx, 0.5);
    this.fx.drawParticles(ctx);
  }

  drawNpc(ctx, p, s) {
    drawFootShadow(ctx, s.art, p.x, p.y);
    drawCell(ctx,s.art,'idle',s.frame,p.x,p.y,false,null,s);
  }

  drawStationLabel(ctx,p,s) {
    const label = s.label;
    const w = textWidth(label, LABEL_SIZE) + 6;
    const top=p.y-stationHeight(s,this.cam)*(s.id==='meditasi'?.64:.96)-LABEL_H-2;
    ctx.fillStyle='#5b3a1df5';
    ctx.fillRect(p.x-w/2-2,top,w+4,LABEL_H);
    ctx.fillStyle='#f3cb7a';
    ctx.fillRect(p.x-w/2-2,top+LABEL_H-.5,w+4,.5);
    text(ctx, label, p.x, top + 1.5, '#ffe0a1', { size: LABEL_SIZE, align: 'center' });
  }

  drawGate(ctx, p) {
    ctx.fillStyle = '#1a1611';
    ctx.fillRect(p.x - 12, p.y - 30, 24, 30);
    ctx.fillStyle = '#4a3a22';
    ctx.fillRect(p.x - 11, p.y - 29, 22, 28);
    ctx.fillStyle = '#0a0810';
    ctx.fillRect(p.x - 8, p.y - 26, 16, 25);
    const c = torchColor(this.t * 5);
    ctx.fillStyle = c + '0.6)';
    ctx.fillRect(p.x - 6, p.y - 22, 12, 16);
    text(ctx, 'JELAJAH', p.x, p.y - 38, '#b09248', { size: 8, align: 'center' });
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
    const ch = this.char;
    const en=getLanguage()==='en', pad=this.app.input.gamepadActive;
    const gradient=ctx.createLinearGradient(0,0,0,42);
    gradient.addColorStop(0,'#03090ef0');
    gradient.addColorStop(1,'#03090e00');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,W,42);
    text(ctx,'KRATON',W/2,6,'#ffdfa1',{size:13,weight:'bold',align:'center'});
    text(ctx,fitText(ch.name,9,65)+'  ·  '+CLASSES[ch.cls].name+'  ·  Lv '+ch.level,10,5,'#eee2c9',{size:9});
    text(ctx,(ch.gold||0)+' Koin',W-10,6,'#f0c477',{size:9,align:'right'});
    const stats=charStats(ch);
    bar(ctx,11,20,55,3,ch.hp/stats.maxHp,'#b83935');
    bar(ctx,72,20,55,3,ch.mana/stats.maxMana,'#397fb2');
    const station=this.nearestStation();
    const touch=this.app.interface?.touchLayout && !pad;
    const hint=touch ? (en?'Drag on the left to walk':'Geser sisi kiri untuk berjalan') : station ? (pad?'[X] ':'[F] ')+station.label :
      pad ? (en?'Approach a station and press X':'Dekati tempat tujuan lalu tekan X') :
      (en?'Select a destination or walk up and press F':'Pilih tujuan atau dekati lalu tekan F');
    const w=textWidth(hint,9)+24;
    ctx.fillStyle='#071013e6';ctx.fillRect(W/2-w/2,H-26,w,18);
    ctx.fillStyle='#bc9256';ctx.fillRect(W/2-w/2,H-26,w,.65);
    text(ctx,hint,W/2,H-22,'#f1dbac',{size:9,align:'center'});

    // Message.
    if (this.messageT > 0) {
      ctx.globalAlpha = Math.min(1, this.messageT / 30);
      text(ctx, this.message, W / 2, H - 42, this.messageColor || '#cfc4a0', { size: 9, align: 'center' });
      ctx.globalAlpha = 1;
    }

    text(ctx, touch?'Menu':pad?'B  ·  Menu':'ESC  ·  Menu', 10, H - 17, '#d6c6ab', { size: 8 });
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
    const lay = { panel: this.panel };
    this._lay = lay;

    switch (this.panel) {
      case 'kiai': {
        this.addButton(366, 31, 50, 11, 'Tutup', () => this.closePanel());
        // The shop used to sit at x=120, on top of the potion list on the left
        // and across the greeting on the right. It lives under the list now.
        const shop = [['obat', 'Obat Darah', 120], ['bai', 'Obat Roh', 150], ['penawar', 'Penawar', 80]];
        lay.shop = shop.map(([id, label, price], i) => {
          const x = 72, y = 140 + i * 18, w = 138, h = 16;
          this.addButton(x, y, w, h, label + ' (' + price + ' K)', () => this.buy(id, price), ch.gold < price);
          return { id, label, price, x, y, w, h };
        });
        this.addButton(240, 190, 160, 16, 'Jual Semua Putih', () => this.sellJunk());

        // Blessings: the one already taken, or three offers to choose from.
        lay.blessing = null;
        lay.offers = [];
        if (ch.blessings.length) {
          const b = BLESSINGS[ch.blessings[0]];
          if (b) {
            lay.blessing = {
              name: b.name,
              flavor: (this.blessingFlavor || '')[ch.blessings[0]] || '',
            };
            this.blessingMaxScroll = Math.max(0, 20 + wrapText(lay.blessing.flavor, 8, 150).length * (effectiveSize(8) + 2) - 90);
            if (this.blessingMaxScroll) {
              this.addButton(240, 208, 76, 11, 'Naik', () => { this.blessingScroll = Math.max(0, this.blessingScroll - 45); });
              this.addButton(324, 208, 76, 11, 'Turun', () => { this.blessingScroll = Math.min(this.blessingMaxScroll, this.blessingScroll + 45); });
            }
          }
        } else if (this.blessingOptions) {
          let offset = 0;
          this.blessingOptions.forEach((bid, i) => {
            const b = BLESSINGS[bid];
            if (!b) return;
            const flavor = (this.blessingFlavor || '')[bid] || '';
            const lines = wrapText(flavor, 8, 160);
            const row = 98 + offset - this.blessingScroll;
            offset += 20 + lines.length * (effectiveSize(8) + 2) + 8;
            const x = 244, y = row - 2, w = 160, h = 16;
            this.addButton(x, y, w, h, b.name, () => {
              ch.blessings.push(bid);
              this.blessingOptions = null;
              this.blessingScroll = 0;
              this.app.persist();
              this.say('Berkat: ' + b.name, '#f0d070');
            });
            this.buttons.at(-1).blessing = true;
            lay.offers.push({
              bid,
              name: b.name,
              x, y, w, h,
              // The flavour line sits BELOW the button. It used to be drawn at
              // row+13, inside the button's own box, so the button fill painted
              // over it and the description was never readable.
              flavor, lines,
              flavorY: row + 15,
            });
          });
          this.blessingMaxScroll = Math.max(0, offset - 90);
          this.addButton(240, 208, 76, 11, 'Naik', () => { this.blessingScroll = Math.max(0, this.blessingScroll - 45); });
          this.addButton(324, 208, 76, 11, 'Turun', () => { this.blessingScroll = Math.min(this.blessingMaxScroll, this.blessingScroll + 45); });
        }
        break;
      }

      case 'lumbung': {
        this.addButton(386, 27, 50, 11, 'Tutup', () => this.closePanel());
        const slots = Object.keys(ch.equipped);
        lay.equipped = slots.map((slot, i) => {
          const it = ch.equipped[slot];
          const x = 52 + (i % 4) * 96;
          const y = 68 + Math.floor(i / 4) * 16;
          const w = 92, h = 14;
          if (it) {
            this.addButton(x, y, w, h, '', () => {
              ch.inv.push(it);
              ch.equipped[slot] = null;
              this.app.persist();
            });
          }
          return { slot, item: it, x, y, w, h };
        });
        const column = (title, list, x, source) => {
          const items = list.slice(0, 8).map((it, i) => {
            const y = 132 + i * 16;
            this.addButton(x, y, 180, 14, '', () => {
              if (source === 'stash') {
                if (ch.inv.length >= 20) { this.say('Bawaan penuh.'); return; }
                ch.inv.push(it);
                this.app.data.stash = this.app.data.stash.filter((s) => s.uid !== it.uid);
              } else {
                ch.inv = ch.inv.filter((s) => s.uid !== it.uid);
                this.app.data.stash.push(it);
              }
              this.app.persist();
            });
            return { item: it, x, y, w: 180, h: 14 };
          });
          return { title, x, items, empty: !items.length };
        };
        lay.cols = [
          column('Lumbung', this.app.data.stash, 52, 'stash'),
          column('Bawaan', ch.inv, 248, 'bag'),
        ];
        break;
      }

      case 'kitab': {
        this.addButton(356, 27, 50, 11, 'Tutup', () => this.closePanel());
        this.addButton(120, 218, 160, 16, 'Akhiri Latihan (Reset)', () => this.respec());
        const cls = CLASSES[ch.cls];
        const rows = [];
        let y = 60;
        for (const [slot,sid] of cls.skills.entries()) {
          const def = SKILLS[sid];
          const t = SKILL_TEXT[sid];
          const rank = ch.skills[sid] || 0;
          if (!def || !t) continue;
          const canLearn = (ch.skillPoints || 0) > 0 && rank < 5 &&
            (rank > 0 || ch.level >= (def.unlockAt || 1));
          this.addButton(280, y - 3, 60, 14, rank > 0 ? 'Tambah' : 'Pelajari', () => {
            if (rank > 0) ch.skills[sid] = rank + 1;
            else ch.skills[sid] = 1;
            ch.skillPoints = Math.max(0, (ch.skillPoints || 0) - 1);
            this.app.persist();
          }, !canLearn);
          rows.push({
            sid,slot,
            // The name shares the row with the rank and the button, so it is
            // fitted to the gap instead of running underneath them.
            name: fitText(t.name || def.name, 10, 132),
            descLines: wrapText(t.desc || '', 8, 164).slice(0, 2),
            rank,
            y,
            canLearn,
          });
          y += 30;
        }
        lay.rows = rows;
        break;
      }

      case 'pintujelajah': {
        this.addButton(336, 41, 50, 11, 'Tutup', () => this.closePanel());
        const maxDepth = Math.max(1, (ch.deepest || 0) + 1);
        const sel = this.panelData.depth || 1;
        lay.maxDepth = maxDepth;
        lay.sel = sel;
        lay.floors = [];
        for (let d = 1; d <= Math.min(maxDepth, 6); d++) {
          const x = 102 + (d - 1) * 44;
          const risk = d > (ch.deepest || 0) ? 'BARU' : 'aman';
          this.addButton(x, 118, 40, 18, 'L' + d, () => {
            this.panelData.depth = d;
            this.say('Dipilih: lantai ' + d);
          }, false, { selected: d === sel });
          lay.floors.push({ d, x, y: 118, w: 40, h: 18, risk, selected: d === sel });
        }
        lay.diff = 1 + Math.max(0, sel - (ch.deepest || 0) - 1) * 0.35;
        // The depth is read at click time, not captured at paint time, so the
        // floor the player picked is the floor they get.
        this.addButton(102, 188, 160, 18, 'TURUN', () => {
          const depth = this.panelData.depth || 1;
          this.closePanel();
          this.app.go('game', { depth });
        });
        break;
      }

      case 'meditasi': {
        this.addButton(180, 174, 120, 20, 'Selesai', () => this.closePanel());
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
        panel(ctx, 110, 65, 260, 140, { title: 'Meditasi selesai' });
        textLines(ctx, wrapText('Darah dan Roh pulih sepenuhnya.', 10, 220), 130, 100, '#b9dfbd', { size: 10, lineHeight: effectiveSize(10) + 2 });
        text(ctx, 'Darah: ' + this.char.hp + '   Roh: ' + this.char.mana, 130, 148, '#ebce93', { size: 10 });
        this.paintButtons(ctx); return;
      case 'kiai': return this.drawKiai(ctx);
      case 'lumbung': return this.drawLumbung(ctx);
      case 'kitab': return this.drawKitab(ctx);
      case 'pintujelajah': return this.drawGatePanel(ctx);
      case 'gema': if(!this.app.interface?.available)return this.drawGema(ctx); return;
      default: return;
    }
  }

  // Paints the registered buttons. The list is the same list the hit test
  // used, so the box the player sees is the box the player has to click.
  paintButtons(ctx) {
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      if (b.blessing) { ctx.save(); ctx.beginPath(); ctx.rect(240, 96, 168, 90); ctx.clip(); }
      button(ctx, b, { hot: this.hover === i, disabled: b.disabled, selected: b.selected });
      if (b.blessing) ctx.restore();
    }
  }

  drawKiai(ctx) {
    const ch = this.char;
    const lay = this._lay || {};
    panel(ctx, 60, 30, 360, 190, { title: 'Kiai' });
    const lore = NPC_LORE.kiai;
    text(ctx, lore.greet, 72, 48, '#cfc4a0', { size: 9 });
    text(ctx, lore.hint, 72, 62, '#8a8070', { size: 8 });

    text(ctx, 'Obat yang dibawa:', 72, 84, '#c8a03c', { size: 9 });
    let y = 98;
    for (const id of ['obat', 'bai', 'penawar']) {
      text(ctx, CONSUMABLES[id] ? CONSUMABLES[id].name : id, 80, y, '#cfc4a0', { size: 9 });
      text(ctx, 'x' + (ch.potions[id] || 0), 200, y, '#cfc4a0', { size: 9, align: 'right' });
      y += 13;
    }

    // Blessings.
    text(ctx, 'Berkat', 240, 84, '#c8a03c', { size: 9 });
    ctx.save(); ctx.beginPath(); ctx.rect(240, 96, 168, 90); ctx.clip();
    if (lay.blessing) {
      text(ctx, lay.blessing.name, 248, 98 - this.blessingScroll, '#f0d070', { size: 9 });
      textLines(ctx, wrapText(lay.blessing.flavor, 8, 150), 248, 116 - this.blessingScroll, '#8a8070', { size: 8, lineHeight: effectiveSize(8) + 2 });
    }
    for (const o of lay.offers || []) {
      textLines(ctx, o.lines, o.x, o.flavorY, '#8a8070', { size: 8, lineHeight: effectiveSize(8) + 2 });
    }
    ctx.restore();

    this.paintButtons(ctx);
  }

  drawLumbung(ctx) {
    const lay = this._lay || {};
    panel(ctx, 40, 26, 400, 216, { title: 'Lumbung' });
    text(ctx, 'Barang yang disimpan di sini selamat-death. Barang yang dibawa mati bersamamu.',
      52, 42, '#8a8070', { size: 8 });

    // Equipped.
    text(ctx, 'Dipakai', 52, 56, '#c8a03c', { size: 9 });
    for (const e of lay.equipped || []) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(e.x, e.y, e.w, e.h);
      if (!e.item) {
        text(ctx, e.slot, e.x + 4, e.y + 3, '#948d7c', { size: 8 });
      } else {
        const col = RARITY_COLOR[e.item.rarity] || '#d8d4c8';
        ctx.fillStyle = col;
        ctx.fillRect(e.x, e.y, 2, e.h);
        text(ctx, itemName(e.item), e.x + 6, e.y + 3, col, { size: 8 });
      }
    }

    // Stash and bag.
    for (const c of lay.cols || []) {
      text(ctx, c.title, c.x, 118, '#c8a03c', { size: 9 });
      for (const it of c.items) {
        const col = RARITY_COLOR[it.item.rarity] || '#d8d4c8';
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(it.x, it.y, it.w, it.h);
        ctx.fillStyle = col;
        ctx.fillRect(it.x, it.y, 2, it.h);
        text(ctx, itemName(it.item), it.x + 6, it.y + 3, col, { size: 8 });
      }
      if (c.empty) text(ctx, '-', c.x + 4, 132, '#948d7c', { size: 8 });
    }

    this.paintButtons(ctx);
  }

  drawKitab(ctx) {
    const ch = this.char;
    const lay = this._lay || {};
    panel(ctx, 70, 26, 340, 216, { title: 'Kitab' });
    text(ctx, 'Poin keterampilan: ' + (ch.skillPoints || 0), 82, 42, '#f0d070', { size: 9 });

    for (const r of lay.rows || []) {
      drawSkillIcon(ctx,ch.cls,r.slot,82,r.y,23);
      text(ctx, r.name, 111, r.y, r.rank > 0 ? '#eee1be' : '#c2b59e', { size: 10 });
      text(ctx, 'P' + r.rank, 250, r.y, '#c8a03c', { size: 9 });
      textLines(ctx, r.descLines, 111, r.y + 11, '#b2a593', { size: 8, lineHeight: 9 });
    }

    this.paintButtons(ctx);
  }

  drawGatePanel(ctx) {
    const ch = this.char;
    const lay = this._lay || {};
    panel(ctx, 90, 40, 300, 180, { title: 'Pintu Jelajah' });
    const lore = NPC_LORE.pintujelajah;
    // The greeting used to be drawn on one line. It is eighty-odd characters
    // wide, so it ran straight out through the right-hand wall of the panel.
    textLines(ctx, wrapText(lore.greet, 9, 276), 102, 58, '#cfc4a0', { size: 9, lineHeight: 10 });
    textLines(ctx, wrapText(lore.hint || '', 8, 276), 102, 80, '#8a8070', { size: 8, lineHeight: 9 });

    text(ctx, 'Turun ke lantai:', 102, 104, '#c8a03c', { size: 9 });
    for (const f of lay.floors || []) {
      text(ctx, f.risk, f.x + 20, 138, f.risk === 'BARU' ? '#e0b93c' : '#a39c8b', { size: 8, align: 'center' });
    }

    const sel = lay.sel || 1;
    const diff = lay.diff || 1;
    text(ctx, 'Lantai ' + sel + '  ·  bahaya hantu x' + diff.toFixed(2), 102, 158, '#cfc4a0', { size: 9 });
    const deepest = ch.deepest || 0;
    text(ctx, deepest > 0
      ? 'Lantai terdalam yang pernah kau capai: L' + deepest + '.'
      : 'Belum pernah kau turun ke bawah.', 102, 174, '#8a8070', { size: 8 });

    this.paintButtons(ctx);
  }

  codexMaxScroll() {
    return Math.max(0, Object.keys(MONSTERS).reduce((height, id) =>
      height + 15 + (CODEX[id]?.lore ? wrapText(CODEX[id].lore, 8, 214).length * (effectiveSize(8) + 2) : 0), 0) - 152);
  }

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
