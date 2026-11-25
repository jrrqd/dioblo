import { needsIntro } from '../intro-manifest.js';
// DIOBLO — Loka Kadhaton · loading screen.
//
// The loading screen is not decoration. It is the first thing the player sees
// and it does the work that would otherwise stall the first frame: baking
// every character animation sheet, deriving every footprint shadow, and
// pre-rendering the ground tiles for all five biomes.
//
// The progress bar is honest. It advances with the work actually completed,
// and the screen holds for a minimum time so it never flashes past.

import { W, H, PAL } from '../config.js';
import { text, textWidth, bar, vignette } from '../ui.js';
import { makeCanvas } from '../art.js';
import { getSheet, getShadow, spriteIds, drawCell, drawFootShadow, FRAMES } from '../art.js';
import { getFloorTile, getWallTile, BIOME_IDS } from '../gfx.js';
import { biomeFor } from '../data/biomes.js';
import { AMBIENT } from '../data/lore.js';

const MIN_SHOWN = 0.9;      // seconds the screen stays up even if work finishes
const WORK_PER_FRAME = 2;   // bake items per frame, so the bar can be seen

// Short, useful things to know before the first step.
const TIPS = [
  'Kematian menghapus segalanya. Level, barang, emas, semuanya.',
  'Lumbung menyimpan barangmu. Emas tidak. Bawa seperlunya.',
  'Cakra mencatat namamu, bukan kekuatannya. Rekor tidak memberi kuasa.',
  'Pamor pada bilah keris adalah doa yang dibaca.',
  'Setiap lima lantai ada penjaga. Setiap sepuluh, ada bos.',
  'Kecepatan datang dari langkahmu, bukan dari ubin.',
  'Kiai menjual dan memberkati. Kitab mengatur jurus. Gema menyimpan kenangan.',
  'Meditasi di Kraton gratis, sekali lagi saja.',
  'Semua makhluk di bawah berasal dari tradisi yang nyata. Baca Gema.',
  'Bawa secukupnya. Yang tertinggal di kraton tidak akan menuntumu turun.',
];

// A handful of the ambient lines are pure lore and read well here.
const LORE_TIPS = AMBIENT.filter((l) => l.length < 78);

// The Indonesian name of a biome, for the progress readout.
function biomeName(id) {
  for (let d = 1; d <= 40; d++) {
    const b = biomeFor(d);
    if (b.tile === id) return b.name;
  }
  return id;
}

export class Loading {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.done = false;
    this.leaving = false;
    this.tipIndex = 0;
    this.tipT = 0;

    this.jobs = this.buildJobs();
    this.total = this.jobs.length;
    this.doneJobs = 0;
    this.progress = 0;

    this.bg = this.buildBackdrop();
    this.app.audio.setMusic('title', 0);
  }

  // The work list. Each entry is a unit of real, visible cost.
  buildJobs() {
    const jobs = [];

    // 1. Bake every character's whole animation sheet and its shadow.
    for (const id of spriteIds()) {
      jobs.push({
        label: 'Menggambar ' + id,
        run: () => { getSheet(id); getShadow(id); },
      });
    }

    // 2. Pre-render the ground and wall tiles for every biome.
    for (const biome of BIOME_IDS) {
      for (let v = 0; v < 32; v++) {
        jobs.push({
          label: 'Menata ' + biomeName(biome),
          run: () => { getFloorTile(biome, v); },
        });
      }
      for (let v = 0; v < 8; v++) {
        jobs.push({
          label: 'Menati ' + biomeName(biome),
          run: () => { getWallTile(biome, v); },
        });
      }
    }

    return jobs;
  }

  buildBackdrop() {
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07060b');
    sky.addColorStop(0.55, '#120e14');
    sky.addColorStop(1, '#241a12');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // A horizon of temple roofs, far off and barely lit.
    g.fillStyle = '#0d0b10';
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 24) {
      const h = 54 + Math.sin(x * 0.031) * 16 + Math.cos(x * 0.017) * 9;
      g.lineTo(x, h);
      g.lineTo(x + 12, h - 9);
      g.lineTo(x + 24, h);
    }
    g.lineTo(W, H);
    g.closePath();
    g.fill();

    return c;
  }

  update(input) {
    this.t += 1 / 60;

    // Tips rotate while the work runs.
    this.tipT += 1 / 60;
    if (this.tipT > 4.5) {
      this.tipT = 0;
      this.tipIndex = (this.tipIndex + 1) % TIPS.length;
    }

    // Do a slice of the work, then let the frame paint.
    for (let i = 0; i < WORK_PER_FRAME && this.doneJobs < this.total; i++) {
      const job = this.jobs[this.doneJobs++];
      try {
        job.run();
      } catch {
        // A single failed bake must not kill the boot.
      }
    }
    this.progress = this.total ? this.doneJobs / this.total : 1;

    if (this.doneJobs >= this.total && this.t >= MIN_SHOWN) {
      this.done = true;
      if (!this.leaving) {
        this.leaving = true;
        this.app.go(needsIntro(this.app.data.settings) ? 'intro' : 'title');
      }
    }
  }

  draw(ctx) {
    ctx.drawImage(this.bg, 0, 0);

    const cx = W / 2;

    // ── logo ────────────────────────────────────────────────────────────────
    let size = 34;
    while (size > 16 && textWidth('DIOBLO', size, 'bold') > 260) size -= 2;
    ctx.globalAlpha = 0.5;
    for (const o of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1]]) {
      text(ctx, 'DIOBLO', cx + o[0], 44 + o[1], '#7a1a10', {
        size, weight: 'bold', align: 'center', shadow: false,
      });
    }
    ctx.globalAlpha = 1;
    text(ctx, 'DIOBLO', cx, 44, PAL.L, { size, weight: 'bold', align: 'center', shadowColor: '#2c0704' });

    let sub = 9;
    const subStr = 'LOKA KADHATON';
    const gap = 3;
    let total = 0;
    for (const ch of subStr) total += textWidth(ch, sub, 'bold') + gap;
    total -= gap;
    let sx = Math.round(cx - total / 2);
    for (const ch of subStr) {
      const w = textWidth(ch, sub, 'bold');
      text(ctx, ch, sx, 86, PAL.P, { size: sub, weight: 'bold' });
      sx += w + gap;
    }

    ctx.fillStyle = 'rgba(138,106,34,0.5)';
    ctx.fillRect(cx - 90, 102, 180, 1);

    // ── progress ───────────────────────────────────────────────────────────
    const bw = 200;
    const bx = Math.round(cx - bw / 2);
    bar(ctx, bx, 128, bw, 6, this.progress, '#c8a03c', '#181410');

    const pct = Math.round(this.progress * 100);
    text(ctx, pct + '%', cx, 140, '#c8a03c', { size: 8, align: 'center' });

    // ── what is being built ────────────────────────────────────────────────
    const job = this.jobs[Math.min(this.doneJobs, this.total - 1)];
    if (job && this.doneJobs < this.total) {
      text(ctx, job.label, cx, 158, '#a39c8b', { size: 8, align: 'center' });
    }

    // ── two figures crossing the floor, showing the animation ──────────────
    // They start on screen: a walker that begins off-frame reads as a
    // missing sprite.
    const frame = Math.floor(this.t * 10) % FRAMES;
    // Both walkers loop inside the frame. The old formulas put the second one
    // at x=489 on a 480 wide canvas, so half the time the PoCong was simply
    // not on screen and the loading screen looked like it had one sprite.
    const walkX = -24 + ((this.t * 24 + 100) % (W + 48));
    const walkX2 = (W + 24) - ((this.t * 16 + 260) % (W + 48));
    ctx.globalAlpha = 0.9;
    drawFootShadow(ctx, 'satria', walkX, 206);
    drawCell(ctx, 'satria', 'walk', frame, walkX, 206, false);
    drawFootShadow(ctx, 'pocong', walkX2, 206);
    drawCell(ctx, 'pocong', 'walk', frame, walkX2, 206, true);
    ctx.globalAlpha = 1;

    // ── tip ────────────────────────────────────────────────────────────────
    const tip = TIPS[this.tipIndex];
    text(ctx, tip, cx, 222, '#b0a898', { size: 9, align: 'center' });

    // Embers rising from the floor.
    for (let i = 0; i < 16; i++) {
      const seed = i * 137;
      const x = (seed * 13) % W;
      const y = H - ((this.t * (12 + (seed % 9)) + seed * 11) % (H + 40));
      ctx.fillStyle = `rgba(240,180,80,${0.08 + (seed % 4) * 0.04})`;
      ctx.fillRect(x, Math.round(H - y), 1, 1);
    }

    vignette(ctx, 0.5);
  }
}
