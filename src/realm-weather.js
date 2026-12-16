// Coordinates scroll at multiple depths with the camera. No particle allocation or
// simulation state is needed on a save/load, pause or floor transition.
// [moteA, moteB, dy, dx, shaftRgb, glowStyle]
const effects = [
  ['#c4acff', '#94dcff', -3, 3, '165,175,245', 1],   // 0: grave lights (Makam / Sundel Bolong)
  ['#e3fa8e', '#a2cc62', 6, 5, '185,225,130', 1],      // 1: leaves and fireflies (Hutan / Buto Ijo)
  ['#ff8130', '#ffda75', -18, 9, '255,168,84', 2],     // 2: cinders (Kawah Bara / Bujang Ganong)
  ['#ffd8ae', '#ffaba5', 9, 11, '255,186,142', 0],     // 3: frangipani & ash (Pura Senja / Rangda)
  ['#95edff', '#b6fce0', -8, 16, '128,236,232', 1],   // 4: sea spray (Nyai Roro Kidul)
  ['#e7bcff', '#b8a2ff', -4, -8, '196,136,255', 2],   // 5: eclipse dust (Batara Kala)
];

const BIOME_AMBIENCE = {
  kraton: ['#ffa855','#e6d9ac',-6,3,'162,192,235',0],
  reruntuhan_kuil: ['#f5d9a6', '#c8b18a', -4, 4, '245,204,136', 0],
  goa_nangka: ['#cfe88d', '#8fb565', 3, 4, '164,204,122', 1],
  sumur_abadi: ['#8ee8dc', '#68b8c4', -3, 6, '132,216,208', 1],
  akar_prahara: ['#ff9c68', '#d97654', -9, 6, '235,146,96', 2],
  kadhaton_murni: ['#ffe194', '#d8b25a', -5, 3, '255,214,126', 1],
};

const mod = (n, m) => ((n % m) + m) % m;

// A small, feathered fan of light filtered by broken roof slats.
// Cache by climate instead of building two gradient paths every frame.
const shafts=new Map();
function shaft(rgb) {
  if(shafts.has(rgb))return shafts.get(rgb);
  const c=document.createElement('canvas');
  c.width=128;c.height=128;
  const g=c.getContext('2d');
  const rays=[[0,.46,.46],[-.25,.13,.46],[.16,.09,.58],[.32,.04,.48],[-.42,.03,.35]];
  for(const [offset,width,strength] of rays){
    for(let y=0;y<128;y++){
      const u=y/128,span=30+u*76,center=64+offset*span,w=width*span;
      const beam=g.createLinearGradient(center-w,0,center+w,0);
      beam.addColorStop(0,'rgba('+rgb+',0)');
      beam.addColorStop(.5,'rgba('+rgb+',1)');
      beam.addColorStop(1,'rgba('+rgb+',0)');
      g.fillStyle=beam;
      g.globalAlpha=strength*(1-u)*(1-u);
      g.fillRect(0,y,128,1);
    }
  }
  shafts.set(rgb,c);
  return c;
}

function drawShafts(ctx, rgb, cam, t, boost) {
  const beam=shaft(rgb);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.transform(1,0,-.55,1,0,0);
  for(let i=0;i<2;i++){
    const x=mod(230+i*360-(cam.x-cam.y)*5,880)-110;
    ctx.globalAlpha=(.24+.03*Math.sin(t*.41+i))*boost;
    ctx.drawImage(beam,x-95+Math.sin(t*.21+i)*6,0,190,246);
  }
  ctx.restore();
}

// Small puffs sampled at different ages rise from the nearest brazier lips.
// Stable seeds keep them continuous across camera movement and light sorting.
let smoke;
export function brazierAir(ctx,lights,cam,time,settings){
  if(settings.lowQuality || !lights.length)return;
  if(!smoke){
    smoke=document.createElement('canvas');
    smoke.width=smoke.height=64;
    const g=smoke.getContext('2d');
    for(let i=0;i<13;i++){
      const x=32+Math.cos(i*17)*11,y=32+Math.sin(i*9)*12;
      const puff=g.createRadialGradient(x,y,0,x,y,17);
      puff.addColorStop(0,'rgba(225,203,178,.4)');
      puff.addColorStop(1,'rgba(148,167,190,0)');
      g.fillStyle=puff;
      g.fillRect(0,0,64,64);
    }
  }
  const t=settings.reducedMotion?0:time;
  const z=cam.zoom;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const light of lights){
    const dx=light.x+.5-cam.x,dy=light.y+.5-cam.y;
    const x=240+(dx-dy)*10*z+cam.shakeX,y=135+((dx+dy)*5-29)*z+cam.shakeY;
    if(x< -65 || x>535 || y<0 || y>355)continue;
    const seed=light.x*2.37+light.y*5.18;
    for(let i=0;i<4;i++){
      const u=mod(t*.38+seed+i*.25,1);
      const size=(13+u*25)*z;
      const drift=u*(19+Math.sin(u*6+seed+t)*6)*z;
      ctx.globalAlpha=.25*Math.sin(u*Math.PI)*(1-u*.6);
      ctx.drawImage(smoke,x+drift-size*.5,y-u*40*z-size*.5,size,size);
    }
  }
  ctx.restore();
}

export function weather(ctx, index, cam, time, settings, opts) {
  if (settings?.lowQuality) return;
  const spec = index >= 0 && index < effects.length
    ? effects[index]
    : (opts?.biomeId ? BIOME_AMBIENCE[opts.biomeId] : null);
  if (!spec) return;
  const [a, b, dy, dx, shaftRgb, glowStyle] = spec;
  const reduced = !!settings?.reducedMotion;
  const bossPhase = opts?.bossPhase || 0;
  const bossBoost = bossPhase >= 3 ? 1.55 : bossPhase >= 2 ? 1.3 : opts?.bossWeight > 0.35 ? 1.15 : 1;
  const t = reduced ? 0 : time;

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
