import { maximizeCharacter } from '../character-boost.js';
import { setLanguage, getLanguage, t } from '../i18n.js';
// DIOBLO — Loka Kadhaton · title screen.
//
// The title is a diorama of the Kraton courtyard at night: layered stone, a
// horizon of temple roofs, torches that breathe, and two things that have no
// business being there. The menu sits on top like a card laid over the scene.
//
// Everything here is drawn with plain canvas primitives plus the shared UI
// helpers. No images, no fonts to load, no network.

import { W, H, PAL, DIFFICULTIES } from '../config.js';
import { text, textWidth, panel, button, vignette, setFontScale } from '../ui.js';
import { makeCanvas } from '../art.js';
import { CLASSES } from '../classes.js';
import { AMBIENT } from '../data/lore.js';

const DT = 1 / 60;
const HORIZON = 112;

// Torch posts along the courtyard. x/y is the flame, s the scale, p the phase
// so no two torches breathe in time.
const TORCHES = [
  { x: 40, y: 104, s: 0.85, p: 0.0 },
  { x: 110, y: 95, s: 0.9, p: 1.1 },
  { x: 166, y: 92, s: 0.95, p: 2.3 },
  { x: 314, y: 92, s: 0.95, p: 0.6 },
  { x: 370, y: 95, s: 0.9, p: 3.2 },
  { x: 440, y: 104, s: 0.85, p: 1.7 },
  { x: 16, y: 150, s: 1.0, p: 2.9 },
  { x: 464, y: 150, s: 1.0, p: 0.8 },
  { x: 84, y: 206, s: 1.2, p: 1.4 },
  { x: 398, y: 208, s: 1.2, p: 2.7 },
];

const MIST = [
  { x: 30, y: 118, rx: 120, ry: 11, a: 0.05, s: 3.2 },
  { x: 220, y: 132, rx: 150, ry: 9, a: 0.04, s: 2.1 },
  { x: 400, y: 146, rx: 130, ry: 12, a: 0.05, s: 2.6 },
  { x: 150, y: 190, rx: 170, ry: 10, a: 0.03, s: 1.5 },
  { x: 340, y: 226, rx: 160, ry: 8, a: 0.03, s: 1.9 },
];

// -- small helpers -----------------------------------------------------------

// Truncates a line that would run past the panel width.
function clampLine(str, size, maxWidth) {
  let value = t(str || '');
  if (textWidth(value, size) <= maxWidth) return value;
  while (value.length > 4 && textWidth(value + '...', size) > maxWidth) value = value.slice(0, -1);
  return value + '...';
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Draws a string one character at a time so the gaps stay even.
function spacedText(ctx, str, cx, y, size, gap, color, opts = {}) {
  const weight = opts.weight || 'normal';
  let total = 0;
  for (const ch of str) total += textWidth(ch, size, weight) + gap;
  total -= gap;
  let x = Math.round(cx - total / 2);
  for (const ch of str) {
    const w = textWidth(ch, size, weight);
    text(ctx, ch, x, y, color, { ...opts, size, weight, align: 'left' });
    x += w + gap;
  }
  return total;
}

// A tajug roof: stacked tiers that shrink toward the finial.
function drawRoof(g, cx, baseY, hw, h, col, dark) {
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const w = hw * (1 - (i / tiers) * 0.76);
    const y = baseY - h * (i / tiers);
    const th = h / tiers + 1;
    g.fillStyle = i % 2 ? col : dark;
    g.beginPath();
    g.moveTo(cx - w, y);
    g.lineTo(cx + w, y);
    g.lineTo(cx + w * 0.6, y - th);
    g.lineTo(cx - w * 0.6, y - th);
    g.closePath();
    g.fill();
  }
  g.fillStyle = col;
  g.fillRect(Math.round(cx) - 1, Math.round(baseY - h - 7), 2, 7);
}

// -- static background -------------------------------------------------------

// The sky, the roofs and the courtyard never move, so they are baked once.
function buildBackground() {
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');

  // Night sky: cold at the top, warm near the horizon where the torches are.
  const sky = g.createLinearGradient(0, 0, 0, HORIZON + 8);
  sky.addColorStop(0, '#05060d');
  sky.addColorStop(0.55, '#0d0c18');
  sky.addColorStop(1, '#2a1a12');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, HORIZON + 8);

  // A few stars, thinning toward the horizon.
  for (let i = 0; i < 46; i++) {
    const x = (i * 97 + 31) % W;
    const y = (i * 53 + 7) % 84;
    const b = 0.10 + ((i * 17) % 7) * 0.035;
    g.fillStyle = `rgba(190,200,225,${b})`;
    g.fillRect(x, y, 1, 1);
  }

  // Distant ridge behind the temple.
  g.fillStyle = '#0a0a12';
  g.beginPath();
  g.moveTo(0, HORIZON);
  g.lineTo(40, 82);
  g.lineTo(88, 96);
  g.lineTo(150, 70);
  g.lineTo(214, 94);
  g.lineTo(286, 74);
  g.lineTo(348, 98);
  g.lineTo(410, 78);
  g.lineTo(W, 98);
  g.lineTo(W, HORIZON);
  g.closePath();
  g.fill();

  // Temple roofs, three depths so the kraton reads as a layered silhouette.
  drawRoof(g, 62, HORIZON, 46, 34, '#0b0b13', '#08080f');
  drawRoof(g, 150, HORIZON, 58, 44, '#0d0d16', '#090910');
  drawRoof(g, 240, HORIZON, 78, 58, '#101019', '#0b0b12');
  drawRoof(g, 340, HORIZON, 62, 46, '#0d0d16', '#090910');
  drawRoof(g, 428, HORIZON, 48, 36, '#0b0b13', '#08080f');

  // Courtyard stone. Rows crowd together toward the horizon.
  const depth = H - HORIZON;
  for (let i = 0; i < 16; i++) {
    const t0 = Math.pow(i / 16, 2.1);
    const t1 = Math.pow((i + 1) / 16, 2.1);
    const y0 = HORIZON + depth * t0;
    const y1 = HORIZON + depth * t1;
    const shade = 0.10 + (i / 16) * 0.05;
    g.fillStyle = `rgba(${34 + i * 2},${28 + i * 2},${22 + i * 2},${shade + 0.18})`;
    g.fillRect(0, Math.round(y0), W, Math.round(y1 - y0) + 1);
  }

  // Perspective joints fanning out from the vanishing point.
  g.strokeStyle = 'rgba(10,8,7,0.55)';
  g.lineWidth = 1;
  for (let j = -8; j <= 8; j++) {
    g.beginPath();
    g.moveTo(240, HORIZON);
    g.lineTo(240 + j * 62, H + 4);
    g.stroke();
  }
  for (let i = 1; i < 16; i++) {
    const t = Math.pow(i / 16, 2.1);
    const y = Math.round(HORIZON + depth * t);
    g.fillStyle = 'rgba(8,7,6,0.35)';
    g.fillRect(0, y, W, 1);
  }

  return c;
}

// -- the scene ---------------------------------------------------------------

export class Title {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.sel = 0;
    this.settingsOpen = false;
    this.bg = buildBackground();
    this.glows = null;

    this.ambientT = 0;
    this.ambientIndex = Math.floor(Math.random() * AMBIENT.length);

    this.buttons = [
      { id: 'mulai', label: 'Mulai', x: 180, y: 85, w: 120, h: 17 },
      { id: 'kelas', label: 'Pilih Kelas', x: 180, y: 105, w: 120, h: 17 },
      { id: 'kredit', label: 'Kredit', x: 180, y: 125, w: 120, h: 17 },
      { id: 'pengaturan', label: 'Pengaturan', x: 180, y: 145, w: 120, h: 17 },
      { id: 'intro', label: getLanguage()==='en'?'Replay Intro':'Putar Intro', x:180,y:165,w:120,h:17 },
    ];

    // The settings block is an overlay on the title, not a scene of its own.
    this.setRect = { x: 8, y: 66, w: 168, h: 196 };
    this.maxStatsButton = {x:16,y:224,w:152,h:16,label:''};
    this.languageButtons = [{id:'id',label:'Indonesia',x:16,y:192,w:74,h:14},{id:'en',label:'English',x:94,y:192,w:74,h:14}];
    this.diffButtons = ['ringan', 'biasa', 'berat'].map((id, i) => ({
      id,
      label: DIFFICULTIES[id].name,
      x: 16 + i * 52,
      y: 94,
      w: 48,
      h: 14,
    }));
    // Text size. The pixel font has a hard floor of seven pixels, so the
    // only way to go bigger is to scale everything up.
    this.textButtons = [
      { id: 'normal', label: 'Normal', scale: 1 },
      { id: 'besar', label: 'Besar', scale: 1.15 },
      { id: 'besar2', label: 'R besar', scale: 1.3 },
    ].map((b, i) => ({
      id: b.id,
      label: b.label,
      scale: b.scale,
      x: 16 + i * 52,
      y: 132,
      w: 48,
      h: 14,
    }));
    this.muteButton = { x: 88, y: 170, w: 78, h: 14 };

    this.app.audio.setMusic('title', 0);
  }

  // -- helpers ---------------------------------------------------------------

  bestRun() {
    const cakra = (this.app.data && this.app.data.cakra) || [];
    let best = null;
    for (const r of cakra) {
      if (!best || (r.deepest || 0) > (best.deepest || 0)) best = r;
    }
    return best;
  }

  characterLine() {
    const ch = this.app.character;
    if (!ch) return 'Belum ada karakter. Pilih kelas untuk mulai turun.';
    const cls = CLASSES[ch.cls];
    const who = cls ? cls.name : ch.cls;
    return who + ' ' + ch.name + ' · lantai ' + (ch.floor || 1);
  }

  setDifficulty(id) {
    const s = this.app.data.settings;
    if (!DIFFICULTIES[id]) return;
    s.difficulty = id;
    this.app.persist();
    this.app.audio.play('click');
  }

  setTextSize(scale) {
    this.app.data.settings.textScale = scale;
    setFontScale(scale);
    this.app.persist();
    this.app.audio.play('click');
  }

  toggleMute() {
    const s = this.app.data.settings;
    s.muted = !s.muted;
    this.app.persist();
    this.app.audio.setMuted(s.muted);
    this.app.audio.play('click');
  }

  closeSettings() {
    this.settingsOpen = false;
  }

  activate(b) {
    this.app.audio.play('click');
    switch (b.id) {
      case 'mulai':
        if (this.app.character) this.app.go('hub');
        else this.app.go('classSelect');
        break;
      case 'kelas':
        this.app.go('classSelect');
        break;
      case 'kredit':
        this.app.go('credits');
        break;
      case 'intro':
        this.app.go('intro');
        break;
      case 'pengaturan':
        this.settingsOpen = true;
        break;
      default:
        break;
    }
  }

  // -- loop ------------------------------------------------------------------

  update(input) {
    this.t += DT;

    // The audio context only exists after the first user gesture, so the
    // title score has to be asked for again once it does.
    const au = this.app.audio;
    if (au.ctx && au.track !== 'title') au.setMusic('title', 0);

    this.ambientT += DT;
    if (this.ambientT > 6) {
      this.ambientT = 0;
      const step = 1 + Math.floor(Math.random() * 5);
      this.ambientIndex = (this.ambientIndex + step) % AMBIENT.length;
    }

    const m = input.mouse;
    const inside = !!(m && m.inside);
    const mx = m ? m.x : -999;
    const my = m ? m.y : -999;

    if (this.settingsOpen) {
      if (input.pressed('menu')) {
        this.closeSettings();
        return;
      }
      if (input.clicked && inside) {
        if (inRect(mx, my, this.setRect)) {
          if (inRect(mx,my,this.maxStatsButton)) {
            const settings=this.app.data.settings;
            settings.unlockMaxStats=!settings.unlockMaxStats;
            if(settings.unlockMaxStats)maximizeCharacter(this.app.character);
            this.app.persist();return;
          }
          for (const b of this.languageButtons) {
            if (inRect(mx,my,b)) { this.app.data.settings.language=b.id;setLanguage(b.id);this.app.persist();return; }
          }
          for (const b of this.diffButtons) {
            if (inRect(mx, my, b)) {
              this.setDifficulty(b.id);
              return;
            }
          }
          for (const b of this.textButtons) {
            if (inRect(mx, my, b)) {
              this.setTextSize(b.scale);
              return;
            }
          }
          if (inRect(mx, my, this.muteButton)) {
            this.toggleMute();
            return;
          }
        } else {
          this.closeSettings();
        }
      }
      return;
    }

    let hot = -1;
    if (inside) {
      for (let i = 0; i < this.buttons.length; i++) {
        if (inRect(mx, my, this.buttons[i])) {
          hot = i;
          break;
        }
      }
    }
    if (hot >= 0 && hot !== this.sel) {
      this.sel = hot;
      this.app.audio.play('hover');
    }

    if (input.pressed('up')) {
      this.sel = (this.sel + this.buttons.length - 1) % this.buttons.length;
      this.app.audio.play('hover');
    }
    if (input.pressed('down')) {
      this.sel = (this.sel + 1) % this.buttons.length;
      this.app.audio.play('hover');
    }

    if (input.clicked && hot >= 0) this.activate(this.buttons[hot]);
    else if (input.pressed('confirm')) this.activate(this.buttons[this.sel]);
  }

  // -- drawing ---------------------------------------------------------------

  draw(ctx) {
    const t = this.t;

    ctx.drawImage(this.bg, 0, 0);
    vignette(ctx, 0.52);

    // Mist drifting across the courtyard.
    for (const m of MIST) {
      const span = W + 320;
      const x = ((((m.x + t * m.s) % span) + span) % span) - 160;
      ctx.fillStyle = 'rgba(158,168,190,' + m.a + ')';
      ctx.beginPath();
      ctx.ellipse(x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Penanggalan, far off in the dark.
    drawPenanggalan(ctx, 58 + Math.sin(t * 0.21) * 5, 38 + Math.sin(t * 0.37) * 4, t);

    // Kuntilanak, walking the far edge of the courtyard.
    const kx = (((t * 6.5 + 140) % (W + 160)) + (W + 160)) % (W + 160) - 80;
    drawKuntilanak(ctx, kx, 152 + Math.sin(t * 0.6) * 2);

    this.drawTorches(ctx);
    this.drawLogo(ctx);

    this.buttons.find(b=>b.id==='intro').label=getLanguage()==='en'?'Replay Intro':'Putar Intro';
    for (let i = 0; i < this.buttons.length; i++) {
      button(ctx, this.buttons[i], { hot: i === this.sel });
    }

    // The last menu button ends at y=180, so everything below it starts here.
    // The save-status line used to be drawn at 172 and sat on top of it.
    text(ctx, this.characterLine(), 240, 187, PAL.w, { size: 8, align: 'center' });
    text(ctx, clampLine(AMBIENT[this.ambientIndex], 8, 440), 240, 198, '#a39c8b', { size: 8, align: 'center' });

    const best = this.bestRun();
    if (best) {
      const cls = CLASSES[best.cls];
      text(ctx, 'Rekor: lantai ' + (best.deepest || 0), 240, 212, PAL.P, {
        size: 10, weight: 'bold', align: 'center',
      });
      const who = best.name + (cls ? ' (' + cls.name + ')' : '');
      text(ctx, 'Pencatat: ' + who, 240, 225, PAL.s, { size: 8, align: 'center' });
    }

    text(ctx, 'Klik menu, atau pakai panah dan Enter', 240, 248, '#948d7c', { size: 8, align: 'center' });

    if (this.settingsOpen) this.drawSettings(ctx);
  }

  drawLogo(ctx) {
    const cx = 240;
    let size = 38;
    while (size > 20 && textWidth('DIOBLO', size, 'bold') > 300) size -= 2;

    // A dark red bloom behind the letters, then the gold on top.
    ctx.globalAlpha = 0.5;
    const offs = [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1]];
    for (const o of offs) {
      text(ctx, 'DIOBLO', cx + o[0], 12 + o[1], '#7a1a10', {
        size, weight: 'bold', align: 'center', shadow: false,
      });
    }
    ctx.globalAlpha = 1;
    text(ctx, 'DIOBLO', cx, 12, PAL.L, { size, weight: 'bold', align: 'center', shadowColor: '#2c0704' });

    spacedText(ctx, 'LOKA KADHATON', cx, 48, 10, 3, PAL.P, { weight: 'bold' });

    ctx.fillStyle = 'rgba(138,106,34,0.5)';
    ctx.fillRect(cx - 96, 62, 192, 1);
    ctx.fillStyle = 'rgba(200,160,60,0.85)';
    ctx.fillRect(cx - 3, 60, 6, 4);
  }

  drawTorches(ctx) {
    if (!this.glows) {
      this.glows = TORCHES.map((tt) => {
        const r = 30 * tt.s + 16;
        const g = ctx.createRadialGradient(tt.x, tt.y, 0, tt.x, tt.y, r);
        g.addColorStop(0, 'rgba(255,200,130,0.55)');
        g.addColorStop(0.35, 'rgba(226,126,48,0.24)');
        g.addColorStop(0.72, 'rgba(150,58,18,0.08)');
        g.addColorStop(1, 'rgba(90,30,8,0)');
        return { grad: g, r };
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < TORCHES.length; i++) {
      const tt = TORCHES[i];
      const g = this.glows[i];
      const f = 0.72 + Math.sin(this.t * 6.1 + tt.p) * 0.16 + Math.sin(this.t * 13.7 + tt.p * 2.3) * 0.08;
      ctx.globalAlpha = 0.5 + f * 0.5;
      ctx.fillStyle = g.grad;
      ctx.fillRect(tt.x - g.r, tt.y - g.r, g.r * 2, g.r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    // Flames and their posts.
    for (const tt of TORCHES) {
      const f = 0.8 + Math.sin(this.t * 7.3 + tt.p) * 0.14 + Math.sin(this.t * 15.1 + tt.p * 1.7) * 0.06;
      const h = (7 + f * 4) * tt.s;
      const w = (2.2 + f * 1.2) * tt.s;
      const fy = tt.y - h * 0.55 + Math.sin(this.t * 11 + tt.p) * 0.8;
      ctx.fillStyle = '#1c1712';
      ctx.fillRect(Math.round(tt.x - 1.5 * tt.s), Math.round(tt.y),
        Math.max(1, Math.round(3 * tt.s)), Math.round(9 * tt.s));
      ctx.fillStyle = 'rgba(224,74,48,0.85)';
      ctx.beginPath();
      ctx.ellipse(tt.x, fy, w, h * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,224,140,0.9)';
      ctx.beginPath();
      ctx.ellipse(tt.x, fy + h * 0.12, w * 0.45, h * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettings(ctx) {
    const r = this.setRect;
    const s = this.app.data.settings;
    panel(ctx, r.x, r.y, r.w, r.h, { title: 'Pengaturan', fill: 'rgba(8,7,6,0.96)' });

    text(ctx, 'Kesulitan', r.x + 8, r.y + 16, PAL.w, { size: 9 });
    for (const b of this.diffButtons) {
      const on = s.difficulty === b.id;
      button(ctx, b, { hot: on });
      if (on) {
        ctx.fillStyle = PAL.P;
        ctx.fillRect(b.x + 3, b.y + b.h - 4, 3, 3);
      }
    }

    text(ctx, 'Ukuran teks', r.x + 8, r.y + 54, PAL.w, { size: 9 });
    const cur = s.textScale || 1;
    for (const b of this.textButtons) {
      const on = Math.abs(cur - b.scale) < 0.01;
      button(ctx, b, { hot: on });
      if (on) {
        ctx.fillStyle = PAL.P;
        ctx.fillRect(b.x + 3, b.y + b.h - 4, 3, 3);
      }
    }

    text(ctx, 'Bisu', r.x + 8, r.y + 92, PAL.w, { size: 9 });
    const muted = !!s.muted;
    this.muteButton.label = muted ? 'Aktif' : 'Nonaktif';
    button(ctx, this.muteButton, { hot: false });
    if (muted) {
      ctx.fillStyle = PAL.P;
      ctx.fillRect(this.muteButton.x + 3, this.muteButton.y + this.muteButton.h - 4, 3, 3);
    }

    for(const b of this.languageButtons) button(ctx,b,{selected:getLanguage()===b.id});
    text(ctx, 'Semua kelas · stat maks', r.x + 8, 210, PAL.w, { size: 8 });
    this.maxStatsButton.label=s.unlockMaxStats?'Aktif':'Nonaktif';
    button(ctx,this.maxStatsButton,{selected:!!s.unlockMaxStats});
    text(ctx, 'Lv 60 · atribut 60 · jurus 5', r.x+8, 243, PAL.s, {size:8});
    text(ctx, 'Upgrade lama tetap.', r.x+8, 253, PAL.s, {size:8});
  }
}

// -- figures in the background -----------------------------------------------

// A dark shape with long hair. She should be easy to miss.
function drawKuntilanak(ctx, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = '#04050a';

  ctx.beginPath();
  ctx.moveTo(x - 10, y + 2);
  ctx.quadraticCurveTo(x - 14, y - 24, x - 1, y - 31);
  ctx.quadraticCurveTo(x + 12, y - 28, x + 10, y + 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x - 13, y + 8);
  ctx.quadraticCurveTo(x - 9, y - 10, x, y - 13);
  ctx.quadraticCurveTo(x + 9, y - 10, x + 13, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// A head that floats on its own, with the entrails still hanging.
function drawPenanggalan(ctx, x, y, t) {
  ctx.save();
  ctx.globalAlpha = 0.8;

  ctx.strokeStyle = '#3d1414';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(t * 1.3 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.moveTo(x + (i - 1) * 3, y + 6);
    ctx.quadraticCurveTo(x + (i - 1) * 3 + sway, y + 17, x + (i - 1) * 2 + sway * 0.6, y + 29);
    ctx.stroke();
  }

  ctx.fillStyle = '#0b0a10';
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,30,25,0.5)';
  ctx.fillRect(Math.round(x) - 4, Math.round(y) - 2, 2, 2);
  ctx.fillRect(Math.round(x) + 2, Math.round(y) - 2, 2, 2);
  ctx.restore();
}
