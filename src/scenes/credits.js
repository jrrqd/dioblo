// DIOBLO — Loka Kadhaton · credits.
//
// A slow upward column on a black field, with the creatures of the tradition
// drifting behind it. The Inspiration section names the region each creature
// comes from: these are living traditions, and the game borrows from them.

import { W, H } from '../config.js';
import { text, textWidth, panel } from '../ui.js';
import { makeCanvas } from '../art.js';
import { CODEX } from '../data/lore.js';

const SPEED = 14;        // pixels per second
const SECTION_GAP = 26;
const HEADER_BOTTOM = 50;
// Scroll offset that puts the first line of the column at the top of the
// content area. Starting the roll at zero left the whole screen empty until
// the column had scrolled in, which is how the credits used to open on a
// black frame.
const SCROLL_START = 222;

// Height each line occupies in the column.
function lineHeight(kind) {
  if (kind === 'gap') return SECTION_GAP;
  if (kind === 'title') return 26;
  if (kind === 'head') return 20;
  return 13;
}

// Every entry, in order. Text is short so the column stays readable.
function buildColumn() {
  const lines = [];
  const push = (str, kind) => lines.push({ str, kind });

  push('KARYA', 'head');
  push('Desain, kode, dan dunia', 'body');
  push('Untuk Whoever Tajam', 'body');
  push('', 'gap');

  push('ASET & LISENSI', 'head');
  push('Ilustrasi dan sprite: aset generatif & kode', 'body');
  push('Narasi: ElevenLabs (elevenlabs.io)', 'body');
  push('Pak Imam - Calm / Eleven v4', 'body');
  push('Prototipe nonkomersial / non-commercial', 'body');
  push('Musik dan efek disintesis di peramban', 'body');
  push('Mesin: Canvas 2D, ES modules, tanpa dependensi', 'body');
  push('', 'gap');

  push('INSPIRASI MITOLOGI', 'head');
  const ids = Object.keys(CODEX);
  for (const id of ids) {
    const c = CODEX[id];
    push((c.name || id) + '  ' + (c.region ? '- ' + c.region : ''), 'body');
  }
  push('', 'gap');

  push('MUSIK', 'head');
  push('Skala slendro, gamelan, genderang', 'body');
  push('Disintesis langsung di peramban', 'body');
  push('', 'gap');

  push('KREDIT TEKNIS', 'head');
  push('Canvas 2D, isometric 2:1, hurtbox lingkaran', 'body');
  push('Dunia acak: bilangan prima rooms-and-corridors', 'body');
  push('Uji otomatis: parse, lint, 500 lantai, bot', 'body');
  push('', 'gap');

  push('KEMATIAN MENGHAPUS SEGALANYA', 'body');
  push('Kembalilah, atau jangan kembali sama sekali.', 'body');

  return lines;
}

export class Credits {
  constructor(app) {
    this.app = app;
    this.lines = buildColumn();
    this.scroll = SCROLL_START;
    this.t = 0;
    this.total = this.lines.reduce((a, l) => a + lineHeight(l.kind), 0);
    this.bg = this.buildBackdrop();
    this.app.audio.setMusic('title', 0);
  }

  buildBackdrop() {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.fillStyle = '#05050a';
    g.fillRect(0, 0, W, H);
    return c;
  }

  update(input) {
    this.t += 1 / 60;
    this.scroll += (SPEED / 60) + input.wheel * 12;
    if (this.scroll < 0) this.scroll = 0;
    // Loop the roll back to the top once the last line has gone under the
    // header.
    if (this.scroll > this.total + 260) this.scroll = SCROLL_START;
    if (input.pressed('menu') || input.pressed('confirm')) this.app.go('title');
  }

  draw(ctx) {
    ctx.drawImage(this.bg, 0, 0);

    // Drifting silhouettes: the things that live under Kadhaton.
    for (let i = 0; i < 7; i++) {
      const ph = i * 1.7;
      const x = (i * 83 + Math.sin(this.t * 0.25 + ph) * 16 + W) % (W + 60) - 30;
      const y = (i * 47 + Math.cos(this.t * 0.19 + ph) * 10 + H) % (H + 60) - 30;
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#8a8070';
      ctx.beginPath();
      ctx.ellipse(x, y, 16 + i, 24 + i, 0.3, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.ellipse(x + 10, y - 20, 6, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Fixed header. The credit roll used to include the title, which meant
    // the screen opened on an entirely black frame and took seconds to show
    // anything at all.
    text(ctx, 'DIOBLO', W / 2, 12, '#c8a03c', { size: 18, align: 'center', weight: 'bold' });
    text(ctx, 'LOKA KADHATON', W / 2, 34, '#8a7038', { size: 9, align: 'center' });
    ctx.fillStyle = '#2a2214';
    ctx.fillRect(W / 2 - 60, HEADER_BOTTOM - 4, 120, 1);

    // The column rises from the bottom of the screen.
    let y = H + 6 - this.scroll;
    for (const line of this.lines) {
      if (line.kind === 'gap') {
        y += SECTION_GAP;
        continue;
      }
      if (y > HEADER_BOTTOM - 4 && y < H + 20) {
        const style = {
          title: { size: 20, color: '#c8a03c', weight: 'bold' },
          subtitle: { size: 9, color: '#8a7038' },
          head: { size: 11, color: '#f0d070', weight: 'bold' },
          body: { size: 9, color: '#8a8070' },
        }[line.kind] || { size: 9, color: '#cfc4a0' };
        text(ctx, line.str, W / 2, y, style.color, { size: style.size, align: 'center', weight: style.weight });
      }
      y += lineHeight(line.kind);
    }

    // A fade at the top so the column emerges from under the header.
    const top = ctx.createLinearGradient(0, HEADER_BOTTOM - 4, 0, HEADER_BOTTOM + 16);
    top.addColorStop(0, 'rgba(5,5,10,1)');
    top.addColorStop(1, 'rgba(5,5,10,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, HEADER_BOTTOM - 4, W, 20);

    // Running title.
    text(ctx, 'Karya', 6, 6, '#7d766a', { size: 8 });
    text(ctx, 'ESC untuk kembali', W - 6, 6, '#7d766a', { size: 8, align: 'right' });

    // A fade at the bottom so text enters and leaves softly.
    const grad = ctx.createLinearGradient(0, H - 26, 0, H);
    grad.addColorStop(0, 'rgba(5,5,10,0)');
    grad.addColorStop(1, 'rgba(5,5,10,1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - 26, W, 26);
  }
}
