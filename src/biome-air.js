import { W, H } from './config.js';
import { FLOOR, mulberry32 } from './dungeon.js';
import { torchPulse } from './fire.js';

// Scattered light, opacity, wind and the vertical stretch of the ground haze.
const climates = {
  reruntuhan_kuil:   ['#b9c6b8', .17, .39, .88],
  makam_jeruk_purut: ['#a0b4e8', .27, .26, 1.38],
  hutan_larangan:    ['#add79e', .21, .36, 1.08],
  goa_nangka:        ['#adc295', .18, .18, .90],
  kawah_bara:        ['#e9794b', .24, .60, 1.34],
  sumur_abadi:       ['#87d5de', .26, .33, 1.17],
  pura_senja:        ['#efb6aa', .18, .43, .84],
  akar_prahara:      ['#d69577', .22, .50, 1.01],
  kadhaton_murni:    ['#fadd98', .18, .27, 1.13],
};

const fields = new WeakMap();
const sprites = new Map();

// Bake once per climate. Overlapping tufts follow a sinuous ridge.
// Each sprite is only 16 KiB at RGBA8.
function ribbon(color, variant) {
  const key = color + variant;
  if (sprites.has(key)) return sprites.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const random = mulberry32(1753 + variant);
  for (let i = 0; i < 50; i++) {
    const u = random();
    const x = 16 + 96 * u;
    const y = 16 + 3 * Math.sin(8 * u + variant * 2) + (random() - .5) * 6;
    const height = 2 + random() * 7;
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    cloud.addColorStop(0, color);
    cloud.addColorStop(.46, color + '84');
    cloud.addColorStop(1, color + '00');
    ctx.setTransform(10 + random() * 6, Math.sin(x * .09) * 2, 0, height, x, y);
    ctx.globalAlpha = Math.sin(u * Math.PI) * .37;
    ctx.fillStyle = cloud;
    ctx.fillRect(-1, -1, 2, 2);
  }
  sprites.set(key, canvas);
  return canvas;
}

function buildField(floor, color) {
  const random = mulberry32(floor.seed ^ 0x656d6275);
  const banks = [];
  // Reservoir sampling gives each walkable tile in a cell an equal chance.
  // The generator and gameplay random streams never depend on rendering.
  for (let row = 0; row < floor.h; row += 6) {
    for (let col = 0; col < floor.w; col += 6) {
      let count = 0, x, y;
      for (let j = row; j < Math.min(floor.h, row + 6); j++) {
        for (let i = col; i < Math.min(floor.w, col + 6); i++) {
          if (floor.tiles[j * floor.w + i] !== FLOOR) continue;
          if (random() * ++count < 1) { x = i + .5; y = j + .5; }
        }
      }
      if (!count) continue;
      let heat = 0, flame = 0;
      for (const torch of floor.torches) {
        const strength = 1 - ((torch.x + .5 - x) ** 2 + (torch.y + .5 - y) ** 2) / 21;
        if (strength > heat) {
          heat = strength;
          flame = torch.x * 2.371 + torch.y * 5.183;
        }
      }
      const variant = Math.floor(random() * 3);
      banks.push({
        x, y, heat, flame, phase: random() * Math.PI * 2, width: 93 + random() * 52,
        mist: ribbon(color, variant), light: ribbon('#ffb575', variant),
      });
    }
  }
  fields.set(floor, banks);
  return banks;
}

// Both world renderers call this before combat effects and HUD. The Canvas
// path has already applied canvasScale to its context at this point.
const projected = {};
export function drawBiomeAir(ctx, scene) {
  const { floor, cam, player, app } = scene;
  const climate = climates[floor.biome?.id];
  if (!climate || scene.showMap) return;
  const [color, density, wind, stretch] = climate;
  const settings = app.data.settings;
  const t = settings.reducedMotion ? 0 : scene.floorT;
  const banks = fields.get(floor) || buildField(floor, color);
  const simple = settings.lowQuality || app.worldScale === 1;
  const mobile = app.interface?.touchLayout;
  const zoom = cam.zoom;
  const halfW = W / (2 * cam.canvasScale), halfH = H / (2 * cam.canvasScale);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (let i = 0; i < banks.length; i++) {
    if (simple ? i % 4 !== 0 : mobile && i % 3 === 2) continue;
    const bank = banks[i];
    const p = cam.project(bank.x, bank.y, projected);
    if (Math.abs(p.x - W / 2) > halfW + 90 * zoom || Math.abs(p.y - H / 2) > halfH + 35 * zoom) continue;
    const phase = t * wind + bank.phase;
    const width = bank.width * zoom;
    const height = width * .24 * stretch;
    const x = p.x - width / 2 + 15 * zoom * Math.sin(phase);
    const y = p.y - height * .66 + zoom * 3 * Math.cos(phase * 1.3);
    // Thin the haze at the hero's feet and leave boss telegraphs readable.
    const distance = (player.x - bank.x) ** 2 + (player.y - bank.y) ** 2;
    const alpha = density * (.84 + .16 * Math.cos(phase * 1.7)) *
      Math.min(1, .32 + distance / 21) * (scene.hud?.activeElite?.isBoss ? .56 : 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(bank.mist, x, y, width, height);
    if (!simple && bank.heat > (mobile ? .44 : .14)) {
      ctx.globalAlpha = alpha * bank.heat * torchPulse(t, bank.flame);
      ctx.drawImage(bank.light, x + width * .12, y - zoom * 2, width * .76, height * .85);
    }
  }
  // Alas Purwo / Nusantara atmospheric fireflies & ember dust motes (zero allocations,
  // auto-disabled on lowQuality and frozen under reducedMotion).
  if (!simple) {
    const bio = floor.biome?.id;
    const isForest = bio === 'hutan_larangan' || bio === 'akar_prahara';
    const isLava = bio === 'kawah_bara';
    const moteCol = isForest ? '#d6ff8a' : isLava ? '#ff9d42' : '#ebd9a8';
    const moteCount = mobile ? 8 : 16;
    ctx.fillStyle = moteCol;
    for (let i = 0; i < moteCount; i++) {
      const seed = (floor.seed + i * 7919) % 1000;
      const fx = ((seed * 1.37 + t * (isForest ? 9 : 5)) % W + W) % W;
      const fy = ((seed * 0.73 - t * (isLava ? 14 : 6) + Math.sin(t * 1.8 + i) * 10) % H + H) % H;
      const pulse = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * (isForest ? 3.4 : 2.1) + i * 1.9));
      ctx.globalAlpha = pulse * (isForest ? 0.72 : 0.42);
      const sz = isForest ? 1.7 : 1.3;
      ctx.fillRect(fx, fy, sz, sz);
    }
  }
  ctx.restore();
}
