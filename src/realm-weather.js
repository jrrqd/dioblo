// Coordinates scroll at multiple depths with the camera. No particle allocation or
// simulation state is needed on a save/load, pause or floor transition.
// [moteA, moteB, dy, dx, mistRgb, shaftRgb, glowStyle]
const effects = [
  ['#c4acff', '#94dcff', -3, 3, '124,116,196', '165,175,245', 1],   // 0: grave lights (Makam / Sundel Bolong)
  ['#e3fa8e', '#a2cc62', 6, 5, '88,136,84', '185,225,130', 1],      // 1: leaves and fireflies (Hutan / Buto Ijo)
  ['#ff8130', '#ffda75', -18, 9, '158,64,32', '255,168,84', 2],     // 2: cinders (Kawah Bara / Bujang Ganong)
  ['#ffd8ae', '#ffaba5', 9, 11, '168,78,68', '255,186,142', 0],     // 3: frangipani & ash (Pura Senja / Rangda)
  ['#95edff', '#b6fce0', -8, 16, '52,148,156', '128,236,232', 1],   // 4: sea spray (Nyai Roro Kidul)
  ['#e7bcff', '#b8a2ff', -4, -8, '118,62,168', '196,136,255', 2],   // 5: eclipse dust (Batara Kala)
];

const BIOME_AMBIENCE = {
  reruntuhan_kuil: ['#f5d9a6', '#c8b18a', -4, 4, '96,82,64', '245,204,136', 0],
  goa_nangka: ['#cfe88d', '#8fb565', 3, 4, '66,92,58', '164,204,122', 1],
  sumur_abadi: ['#8ee8dc', '#68b8c4', -3, 6, '44,102,98', '132,216,208', 1],
  akar_prahara: ['#ff9c68', '#d97654', -9, 6, '114,54,42', '235,146,96', 2],
  kadhaton_murni: ['#ffe194', '#d8b25a', -5, 3, '112,86,44', '255,214,126', 1],
};

const mod = (n, m) => ((n % m) + m) % m;

function drawMist(ctx, mistRgb, cam, t, boost) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const count = 4;
  for (let i = 0; i < count; i++) {
    const depth = 0.32 + i * 0.14;
    const x = mod(i * 157.3 + t * (5 + i * 2.2) - (cam.x - cam.y) * (6 * depth), 620) - 70;
    const y = 165 + i * 24 + Math.sin(t * 0.35 + i * 2.1) * 10 - ((cam.x + cam.y) * 1.4) % 24;
    const rx = 115 + i * 24;
    const ry = 34 + i * 7;
    const alpha = (0.042 + 0.014 * Math.sin(t * 0.45 + i * 1.7)) * boost;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, `rgba(${mistRgb},${alpha.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${mistRgb},${(alpha * 0.42).toFixed(3)})`);
    g.addColorStop(1, `rgba(${mistRgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawShafts(ctx, shaftRgb, cam, t, boost) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const base = mod(110 + i * 235 - (cam.x - cam.y) * 3.2, 540) - 30;
    const sway = Math.sin(t * 0.28 + i * 2.7) * 12;
    const x0 = base + sway;
    const width = 44 + i * 18;
    const alpha = (0.026 + 0.011 * Math.sin(t * 0.55 + i * 1.9)) * boost;
    const g = ctx.createLinearGradient(x0, 0, x0 + 68, 240);
    g.addColorStop(0, `rgba(${shaftRgb},${alpha.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(${shaftRgb},${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(1, `rgba(${shaftRgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - width * 0.5, 0);
    ctx.lineTo(x0 + width * 0.5, 0);
    ctx.lineTo(x0 + width * 0.95 + 64, 270);
    ctx.lineTo(x0 - width * 0.25 + 64, 270);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function weather(ctx, index, cam, time, settings, opts) {
  if (settings?.lowQuality) return;
  const spec = index >= 0 && index < effects.length
    ? effects[index]
    : (opts?.biomeId ? BIOME_AMBIENCE[opts.biomeId] : null);
  if (!spec) return;
  const [a, b, dy, dx, mistRgb, shaftRgb, glowStyle] = spec;
  const reduced = !!settings?.reducedMotion;
  const bossPhase = opts?.bossPhase || 0;
  const bossBoost = bossPhase >= 3 ? 1.55 : bossPhase >= 2 ? 1.3 : opts?.bossWeight > 0.35 ? 1.15 : 1;
  const t = reduced ? 0 : time;

  // Layered ground mist and subtle diagonal light shafts give cavernous depth.
  drawMist(ctx, mistRgb, cam, t, bossBoost);
  drawShafts(ctx, shaftRgb, cam, t, bossPhase >= 2 ? 1.2 : 1);

  if (reduced) return;

  const count = bossPhase >= 2 ? 48 : 38;
  const speed = bossPhase >= 2 ? 1.32 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const phase = i * 7.19 + time * (0.63 + (i % 5) * 0.19) * speed;
    const depth = 0.42 + (i % 3) * 0.3;
    const x = mod(i * 123.7 + Math.sin(phase) * 7 + depth * (time * dx * speed - (cam.x - cam.y) * 9), 500) - 10;
    const y = mod(i * 71.9 + depth * (time * dy * speed - (cam.x + cam.y) * 5) + Math.cos(phase) * 3.5, 290) - 10;
    const light = (0.46 + 0.54 * Math.sin(phase)) * depth;
    ctx.fillStyle = i % 2 ? a : b;
    if (glowStyle === 2 || (glowStyle === 1 && i % 2 === 0)) {
      ctx.globalAlpha = (glowStyle === 2 ? 0.11 : 0.085) * light * Math.min(1.35, bossBoost);
      ctx.beginPath();
      ctx.arc(x, y, (glowStyle === 2 ? 3.1 : 2.5) * depth, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = (index < 0 ? 0.52 : 0.76) * light;
    ctx.beginPath();
    ctx.ellipse(x, y, (index === 3 ? 1.65 : glowStyle === 2 ? 1.05 : 0.78) * depth, 0.44 * depth, phase, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
