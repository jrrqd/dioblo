import { maximizeCharacter } from '../character-boost.js';
import { charStats } from '../items.js';
import { drawPainted } from '../painted.js';
// DIOBLO — Loka Kadhaton · class selection.
//
// Three candidates stand in the light of the Kraton courtyard. Each panel is a
// character sheet: what they carry, what they can do, and what they cost.

import { W, H, PAL } from '../config.js';
import { text, textWidth, wrapText, panel, button, vignette, flash } from '../ui.js';
import { makeCanvas } from '../art.js';
import { getCell, FACES, FRAMES } from '../art.js';
import { CLASSES, makeCharacter, randomName } from '../classes.js';
import { CLASS_LORE } from '../data/lore.js';
import { SKILL_TEXT } from '../data/skills_text.js';

const ORDER = ['satria', 'pemburu', 'dukun'];
const CARD_W = 140;
const CARD_H = 176;
const CARD_Y = 44;
const CARD_X0 = 20;
const CARD_GAP = 10;
// The name field sits between the cards and the button row, so nothing the
// player has to read is ever painted on top of a card.
const FIELD_X = 180;
const FIELD_W = 140;
const FIELD_Y = 222;
const BTN_Y = 242;

export class ClassSelect {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.sel = 0;
    this.hover = -1;
    this.buttons = [];
    this.name = '';
    this.caret = 0;
    this.editing = false;
    this.flashT = 0;

    this.onKey = (e) => this.handleKey(e);
    window.addEventListener('keydown', this.onKey);

    this.bg = this.buildBackdrop();
    this.app.audio.setMusic('hub', 0);
  }

  // The scene must not leak its key listener when it is replaced.
  dispose() {
    window.removeEventListener('keydown', this.onKey);
  }

  buildBackdrop() {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#08070d');
    sky.addColorStop(0.6, '#121019');
    sky.addColorStop(1, '#1d1610');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // Stone floor lines in perspective.
    g.strokeStyle = 'rgba(10,9,8,0.5)';
    for (let j = -6; j <= 6; j++) {
      g.beginPath();
      g.moveTo(W / 2, 0);
      g.lineTo(W / 2 + j * 70, H);
      g.stroke();
    }
    return c;
  }

  handleKey(e) {
    if (!this.editing) return;
    if (e.key === 'Backspace') {
      this.name = this.name.slice(0, -1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      this.editing = false;
      e.preventDefault();
    } else if (e.key.length === 1 && this.name.length < 14 && /[a-zA-Z0-9 \-']/.test(e.key)) {
      this.name += e.key;
      e.preventDefault();
    }
  }

  // ── update ───────────────────────────────────────────────────────────────

  update(input) {
    this.t += 1 / 60;
    this.caret += 1;
    if (this.flashT > 0) this.flashT -= 1;

    this.buttons = [];
    const mx = input.mouse.x, my = input.mouse.y;
    this.hover = -1;

    const cardX = (i) => CARD_X0 + i * (CARD_W + CARD_GAP);
    for (let i = 0; i < ORDER.length; i++) {
      const x = cardX(i);
      if (mx >= x && mx <= x + CARD_W && my >= CARD_Y && my <= CARD_Y + CARD_H) this.hover = i;
    }

    // Buttons.
    this.addButton(CARD_X0, BTN_Y, 110, 16, 'Acak', () => {
      this.sel = Math.floor(Math.random() * ORDER.length);
      this.name = '';
      this.app.audio.play('click');
    });
    this.addButton(140, BTN_Y, 150, 16, 'Mulai Turun', () => this.beginRun());
    this.addButton(300, BTN_Y, 90, 16, 'Kembali', () => this.app.go('title'));
    this.addButton(400, BTN_Y, 60, 16, 'Acak Nama', () => {
      this.name = randomName(ORDER[this.sel]);
      this.app.audio.play('click');
    });

    // Clicking a card selects it; clicking the name field focuses it.
    if (input.clicked) {
      if (this.hover >= 0) {
        this.sel = this.hover;
        this.app.audio.play('click');
      } else {
        const fx = FIELD_X, fy = FIELD_Y;
        if (mx >= fx && mx <= fx + FIELD_W && my >= fy && my <= fy + 16) {
          this.editing = true;
        }
      }
    }

    if (input.pressed('left')) { this.sel = (this.sel + ORDER.length - 1) % ORDER.length; this.app.audio.play('hover'); }
    if (input.pressed('right')) { this.sel = (this.sel + 1) % ORDER.length; this.app.audio.play('hover'); }
    if (input.pressed('confirm')) this.beginRun();
    if (input.pressed('menu')) this.app.go('title');
  }

  addButton(x, y, w, h, label, action, disabled = false) {
    this.buttons.push({ x, y, w, h, label, action, disabled });
    return this.buttons.length - 1;
  }

  beginRun() {
    const id = ORDER[this.sel];
    const ch = makeCharacter(id, this.name);
    this.app.character = ch;
    this.app.data.character = ch;
    this.app.persist();
    this.app.audio.play('equip');
    this.app.go('hub');
  }

  // ── draw ─────────────────────────────────────────────────────────────────

  draw(ctx) {
    ctx.drawImage(this.bg, 0, 0);

    // Embers rising.
    for (let i = 0; i < 18; i++) {
      const seed = i * 97;
      const x = (seed * 13) % W;
      const y = H - ((this.t * (14 + (seed % 11)) + seed * 7) % (H + 30));
      const a = 0.10 + ((seed % 5) * 0.05);
      ctx.fillStyle = `rgba(240,180,80,${a})`;
      ctx.fillRect(x, Math.round(H - y), 1, 1);
    }

    text(ctx, 'PILIH KELAS', W / 2, 11, '#c8a03c', { size: 14, align: 'center', weight: 'bold' });
    text(ctx, 'Siapa yang turun ke Kadhaton?', W / 2, 30, '#8a8070', { size: 9, align: 'center' });

    for (let i = 0; i < ORDER.length; i++) this.drawCard(ctx, i);

    // Name field, on its own row between the cards and the buttons.
    const nx = FIELD_X, ny = FIELD_Y;
    text(ctx, 'Nama', nx - 30, ny + 4, '#8a8070', { size: 9 });
    ctx.fillStyle = 'rgba(8,7,6,0.85)';
    ctx.fillRect(nx, ny, FIELD_W, 16);
    ctx.fillStyle = this.editing ? '#f0d070' : '#7d766a';
    ctx.fillRect(nx, ny, FIELD_W, 1);
    ctx.fillRect(nx, ny + 15, FIELD_W, 1);
    ctx.fillRect(nx, ny, 1, 16);
    ctx.fillRect(nx + FIELD_W - 1, ny, 1, 16);
    const shown = this.name || '(kosong)';
    text(ctx, shown, nx + 5, ny + 4, this.name ? '#cfc4a0' : '#948d7c', { size: 9 });
    if (this.editing && Math.floor(this.caret / 16) % 2 === 0) {
      const cx = nx + 6 + textWidth(shown, 9);
      ctx.fillStyle = '#f0d070';
      ctx.fillRect(cx, ny + 3, 1, 10);
    }

    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      button(ctx, b, { hot: this.hover === -1 && this.isHot(b), disabled: b.disabled });
    }

    vignette(ctx, 0.6);
    if (this.flashT > 0) flash(ctx, '#f0d070', this.flashT / 20);
  }

  isHot(b) {
    const input = this.app.input;
    if (!input || !input.mouse.inside) return false;
    const mx = input.mouse.x, my = input.mouse.y;
    return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h;
  }

  drawCard(ctx, i) {
    const id = ORDER[i];
    const cls = CLASSES[id];
    const lore = CLASS_LORE[id] || {};
    const x = 20 + i * (CARD_W + 10);
    const y = CARD_Y;
    const sel = i === this.sel;
    const hov = i === this.hover;

    panel(ctx, x, y, CARD_W, CARD_H, {
      title: cls.name,
      edge: sel ? '#f0d070' : hov ? '#8a7038' : '#4a3a1c',
      titleColor: sel ? '#f0d070' : '#c8a03c',
    });

    // A pool of warm light under the figure.
    const g = ctx.createRadialGradient(x + CARD_W / 2, y + 44, 2, x + CARD_W / 2, y + 44, 44);
    g.addColorStop(0, 'rgba(255,180,90,0.22)');
    g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x + 1, y + 13, CARD_W - 2, 58);

    // The figure, drawn large so the silhouette reads. It is 56 pixels
    // tall, so it fills y+15..y+71 and the epithet has to start at y+74.
    const sprite = getCell(cls.art, 'idle', Math.floor(this.t * 5) % FRAMES);
    const scale = 2;
    const dw = sprite.width * scale, dh = sprite.height * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!drawPainted(ctx, cls.art, 'idle', 0, x + CARD_W / 2, y + 71, false, null, 56)) ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height,
      Math.round(x + CARD_W / 2 - dw / 2), Math.round(y + 15), dw, dh);
    ctx.restore();

    // Epithet, then the tagline wrapped to the card width. Drawn as a single
    // line it ran straight across all three cards.
    text(ctx, lore.title || '', x + CARD_W / 2, y + 74, '#c8a03c', { size: 8, align: 'center' });
    const tag = wrapText(lore.tagline || '', 8, CARD_W - 16);
    for (let i = 0; i < Math.min(2, tag.length); i++) {
      text(ctx, tag[i], x + CARD_W / 2, y + 84 + i * 9, '#b2a998', { size: 8, align: 'center' });
    }

    // Stats.
    const boosted = this.app.data.settings.unlockMaxStats
      ? charStats(maximizeCharacter(makeCharacter(cls.id, 'Preview'))) : null;
    const b = boosted ? {...cls.base,hp:boosted.maxHp,mana:boosted.maxMana,armor:boosted.armor,dmg:[Math.round(boosted.dmgMin*(1+boosted.dmgPct/100)),Math.round(boosted.dmgMax*(1+boosted.dmgPct/100))]} : cls.base;
    const rows = [
      ['HP', String(b.hp)],
      ['Roh', String(b.mana)],
      ['Armor', String(b.armor)],
      ['Damage', b.dmg[0] + '-' + b.dmg[1]],
      ['Gerak', b.speed.toFixed(2) + 'x'],
    ];
    let sy = y + 103;
    for (const [k, v] of rows) {
      text(ctx, k, x + 10, sy, '#b2a998', { size: 8 });
      text(ctx, v, x + CARD_W - 10, sy, '#cfc4a0', { size: 8, align: 'right' });
      sy += 10;
    }

    // Weapon line.
    text(ctx, cls.weaponHint, x + CARD_W / 2, y + 154, '#b09248', { size: 8, align: 'center' });

    // Skill names. Five names never fit in a 140 pixel card -- the full list
    // measured 145 pixels at eight -- so two names are shown and the rest
    // collapse into a count. If even that overflows (the player can raise the
    // text size in the title menu), fall back to a single name.
    const skills = cls.skills.map((s) => (SKILL_TEXT[s] ? SKILL_TEXT[s].name : s));
    let skillLine = skills.slice(0, 2).join(' \u00b7 ');
    if (skills.length > 2) skillLine += ' \u00b7 +' + (skills.length - 2);
    if (textWidth(skillLine, 8) > CARD_W - 16) {
      skillLine = skills[0] + (skills.length > 1 ? ' \u00b7 +' + (skills.length - 1) : '');
    }
    text(ctx, skillLine, x + CARD_W / 2, y + 163, '#a39c8b', { size: 8, align: 'center' });

    if (sel) {
      ctx.fillStyle = '#f0d070';
      ctx.fillRect(x, y + CARD_H - 2, CARD_W, 2);
    }
  }
}
