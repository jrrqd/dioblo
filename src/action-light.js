import {HAZARDS,PERIOD,WARNING,hazardPhase} from './hazards.js';
import { fireReach } from './fire.js';

const BOSS_AURA = {
  buto_ijo: '#9ef24b',
  sundel_bolong: '#7cb4ff',
  rangda: '#ff4f2e',
  bujang_ganong: '#ffa438',
  nyai_roro_kidul: '#28f5df',
  batara_kala: '#c962ff',
};

function parseHex(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return 0xffaa66;
  const s = hex.slice(1);
  if (s.length === 3) {
    const r = parseInt(s[0] + s[0], 16);
    const g = parseInt(s[1] + s[1], 16);
    const b = parseInt(s[2] + s[2], 16);
    return (r << 16) | (g << 8) | b;
  }
  const n = parseInt(s.slice(0, 6), 16);
  return Number.isFinite(n) ? n : 0xffaa66;
}

// Four local lights fit the WebGL 1 minimum fragment-uniform budget alongside the lanterns.
export class ActionLight {
  constructor() {
    this.positions = new Float32Array(16);
    this.colors = new Float32Array(12);
    this.sources = [];
  }

  collect(scene, hero, settings, time = 0) {
    const sources = this.sources;
    sources.length = 0;
    const limit = settings.lowQuality ? 2 : 4;
    const reduced = !!settings.reducedMotion;
    const add = (x, y, height, radius, color, energy) => {
      const distance = (x - hero.x) ** 2 + (y - hero.y) ** 2;
      const score = energy / (1 + distance * 0.042);
      if (distance > 225 || energy < 0.035 || (sources.length === limit && score <= sources[limit - 1].score)) return;
      const source = { x, y, height, radius, color: color || '#ffaa66', energy, score };
      let i = sources.findIndex(other => score > other.score);
      if (i < 0) i = sources.length;
      sources.splice(i, 0, source);
      if (sources.length > limit) sources.pop();
    };
    for (const e of scene.combatVfx?.events || []) {
      const u = e.t / Math.max(0.001, e.life), fade = Math.max(0, 1 - u * u);
      let x = e.x, y = e.y, height = 0.78, energy = 1.04;
      if (e.kind === 'wake') {
        x += Math.cos(e.angle) * e.radius * u; y += Math.sin(e.angle) * e.radius * u; height = 0.34;
      } else if (e.kind === 'cone' || e.kind === 'slash') {
        const reach = e.radius * (e.kind === 'cone' ? fireReach(u) * 0.79 : 0.72);
        x += Math.cos(e.angle) * reach; y += Math.sin(e.angle) * reach;
        energy = e.kind === 'cone' ? 1.12 : 0.88;
      } else if (e.to) {
        x = e.to.x; y = e.to.y;
        add((e.x + x) / 2, (e.y + y) / 2, 0.85, 2.25, e.color, 0.8 * fade);
      } else if (e.kind === 'gather') {
        energy = 0.44 + 0.35 * u;
      } else if (e.kind === 'rise') {
        height = 0.3 + u * 1.5;
      } else if (e.kind === 'ring' || e.kind === 'burst' || e.kind === 'slam') {
        energy = 1.15;
      }
      add(x, y, height, Math.min(4.4, 1.05 + (e.radius || 1) * 0.72), e.color, energy * fade);
    }
    for (const p of scene.projectiles || []) {
      if (!p.dead) add(p.x, p.y, 0.84, 1.75, p.color, 0.74);
    }
    for (const e of scene.enemies || []) {
      if (e.dead) continue;
      const bossTone = e.cast?.color || BOSS_AURA[e.type] || '#ff7846';
      if (e.state === 'wind' || e.state === 'charge') {
        const charge = e.state === 'charge'
          ? 1
          : Math.max(0, 1 - Math.max(0, e.wind) / Math.max(0.01, e.cast?.windup ?? e.def?.attack?.windup ?? 0.5));
        const tone = e.cast?.color || (e.isBoss ? bossTone : '#ff854f');
        add(e.x, e.y, e.isBoss ? 1.35 : 0.66, e.isBoss ? 3.1 : 1.65, tone, (e.isBoss ? 0.36 : 0.24) + 0.68 * charge);
        if (e.cast?.boss && charge > 0.55 && !reduced) {
          for (const pin of e.cast.marks || []) if (!pin.inner) {
            add(pin.x, pin.y, 0.38, 1.45, tone, (charge - 0.55) * 1.05);
          }
        }
      } else if (e.isBoss) {
        const phase = e.phase || 1;
        const pulse = reduced ? 0 : Math.sin(time * (2.6 + phase * 0.9)) * 0.1;
        const power = (phase >= 3 ? 0.62 : phase >= 2 || e.enraged ? 0.44 : 0.24) + pulse;
        add(e.x, e.y, 1.25, phase >= 2 ? 3.2 : 2.4, bossTone, power);
      } else if (e.isChampion) {
        add(e.x, e.y, 0.9, 1.65, e.enraged ? '#ff5238' : '#d876ff', 0.26);
      }
    }
    if(!reduced && scene.fractures){
      for(let i=scene.fractures.length-1;i>=0;i--){
        const part=scene.fractures[i];
        if(part.age>=.26)break;
        const fade=1-part.age/.26;
        add(part.x,part.y,.6,1.85,'#ffb35d',.85*fade*fade);
      }
    }
    for(const h of scene.hazards || []){
      const age=hazardPhase(scene,h);
      if(age>=18 && age<PERIOD-WARNING)continue;
      const charge=Math.max(0,1-(PERIOD-age)/WARNING);
      const storm=h.type==='storm',fire=h.type==='fire';
      const burst=Math.max(0,1-age/(storm?9:18));
      const energy=.52*charge**2+(storm?1.64:fire?1.28:.91)*burst;
      const lift=reduced?0:burst*(storm?1.09:fire?.68:.22);
      add(h.x,h.y,.36+lift,2.25+1.35*burst,HAZARDS[h.type].color,energy);
    }
    for (const z of scene.zones || []) {
      const pulse = reduced ? 1 : 0.88 + 0.16 * Math.sin(time * 4.5 + z.x + z.y);
      add(z.x, z.y, 0.24, Math.max(1.2, z.r * 1.12), z.color, 0.48 * Math.min(1, z.t * 3) * pulse);
    }
    for (const p of scene.pickups || []) {
      if (!p.dead && p.kind === 'item' && p.item?.rarity !== 'putih') {
        const relic = !!p.item?.relicOf;
        add(p.x, p.y, 0.48, relic ? 1.6 : 1.25, p.color, relic ? 0.36 : 0.25);
      }
    }
    if (hero.hurtT > 0 && !reduced) {
      add(hero.x, hero.y, 0.95, 1.9, '#ff3e30', Math.min(0.45, hero.hurtT * 0.04));
    }
    this.colors.fill(0);
    sources.forEach((s, i) => {
      const color = parseHex(s.color);
      const power = s.energy * (reduced ? 0.35 : 1);
      this.positions.set([s.x, s.height, s.y, 1 / Math.max(0.25, s.radius * s.radius)], 4 * i);
      this.colors.set([(color >> 16) / 255 * power, (color >> 8 & 255) / 255 * power, (color & 255) / 255 * power], 3 * i);
    });
  }

  halos(vertices) {
    for (const s of this.sources) {
      const hex = parseHex(s.color);
      const color = [hex >> 16, hex >> 8 & 255, hex & 255].map(v => v / 255 * s.energy);
      const radius = Math.min(1.22, s.radius * 0.42);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        // Screen-facing halo; normal.xy carries its signed radial coordinates.
        const side = u * radius * 0.66;
        vertices.push(s.x + side, s.height + v * radius, s.y - side, u, v, 0, ...color, -2);
      }
      if (s.energy > 0.58) {
        const core = radius * 0.45;
        const hot = color.map(v => Math.min(1.4, v * 0.72 + 0.14));
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          const side = u * core * 0.66;
          vertices.push(s.x + side, s.height + v * core, s.y - side, u, v, 0, ...hot, -2);
        }
      }
    }
  }
}
