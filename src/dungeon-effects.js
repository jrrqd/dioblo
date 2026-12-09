// Small world-space meshes share the dungeon depth buffer with the character art.
const TAU = Math.PI * 2;
const pigment = hex => parseInt(hex.slice(1), 16);

function puddle(mesh, x, z, radius, seed, color) {
  const center = [x, .025, z];
  function edge(i) {
    const angle = i * TAU / 10;
    const r = radius * (.82 + .18 * Math.sin(angle * 3 + seed));
    return [x + Math.cos(angle) * r, .025, z + Math.sin(angle) * r * .74];
  }
  for (let i = 0; i < 10; i++) mesh.tri(center, edge(i+1), edge(i), color);
}

export function bloodStain(mesh, stain, lowQuality) {
  const r = stain.r * .077;
  puddle(mesh, stain.x, stain.y, r, stain.seed, 0x67212b);
  if(!lowQuality){
    // Short crescents of reflected light, broken by a darker drying edge.
    for(let i=0;i<5;i++){
      const a=stain.seed+i*.81,d=r*(.35+.08*i);
      const x=stain.x+Math.cos(a)*d,z=stain.y+Math.sin(a)*d*.68;
      const w=r*(i===1?.22:.095);
      mesh.tri([x-w,.031,z],[x,.031,z-.041],[x+w,.031,z-.05],i===1?0xa3483b:0x93313a,.07);
    }
  }
  for (let i = 1; i <= (lowQuality ? 2 : 5); i++) {
    const angle = stain.seed + i * 2.4;
    const length = r * (.65 + i * .23);
    puddle(mesh, stain.x + Math.cos(angle)*length, stain.y + Math.sin(angle)*length,
      r / (2.4+i*.4), angle, 0x842734);
  }
}

// Open bands leave the underlying stone visible through each dropped item.
export function itemSeal(mesh, drop, color, time) {
  const n = 16, relic = !!drop.item?.relicOf, rare = drop.item?.rarity && drop.item.rarity !== 'putih';
  const r = relic ? 0.6 : 0.46;
  const offset = 0.26 * Math.sin(time * 1.42 + drop.x + drop.y);
  const pulse = 0.28 + (rare ? 0.12 : 0) + 0.08 * Math.sin(time * 2.6 + drop.x);
  const point = (i, d, off = offset) => {
    const a = off + i * TAU / n;
    return [drop.x + Math.cos(a) * d, 0.046, drop.y + Math.sin(a) * d];
  };
  for (let i = 0; i < n; i++) {
    const end = i + (i % 4 === 3 ? 0.55 : 1);
    const a = point(i, r), b = point(i, r - 0.05), c = point(end, r), d = point(end, r - 0.05);
    mesh.tri(a, b, c, color, pulse);
    mesh.tri(c, b, d, color, pulse);
    if (i % 4 === 0) {
      mesh.tri(point(i - 0.48, r + 0.025), point(i, r + (relic ? 0.2 : 0.16)), point(i + 0.48, r + 0.025), color, pulse + 0.28);
    }
    // Inner counter-rotating sacred ring for rare and relic drops.
    if (rare && i % 2 === 0) {
      const innerR = r * 0.64;
      const p1 = point(i, innerR, -offset * 1.3);
      const p2 = point(i, innerR - 0.032, -offset * 1.3);
      const p3 = point(i + 0.72, innerR, -offset * 1.3);
      mesh.tri(p1, p2, p3, color, pulse + 0.18);
    }
  }
}

export function treasure(mesh, drop, time) {
  const {x, y:z} = drop;
  const color = pigment(drop.color || '#e0b93c');
  const phase = time * 2.4 + x + z;
  const lift = .15 + .055 * Math.sin(phase);
  if (drop.kind === 'gold') {
    const count = drop.value >= 35 ? 3 : drop.value >= 8 ? 2 : 1;
    for(let i=0;i<count;i++) {
      const px=x+i*.115, pz=z-i*.08, h=.04+i*.055;
      mesh.tier(px,h,pz,.20,.20,.20,.20,.065,0xd69a35,10,.18);
      mesh.tier(px,h+.068,pz,.11,.11,.11,.11,.008,0xffda79,4,.48);
    }
    return;
  }
  if (drop.kind === 'xp') {
    mesh.tier(x,lift,z,.02,.02,.17,.17,.22,0x308aa6,5,.3,phase);
    mesh.tier(x,lift+.22,z,.17,.17,.01,.01,.27,0x85e6fa,5,.7,phase);
    return;
  }
  if (drop.kind === 'potion') {
    mesh.tier(x,lift,z,.15,.15,.18,.18,.23,0xc34042,8);
    mesh.tier(x,lift+.23,z,.18,.18,.065,.065,.10,0xe69486,8);
    mesh.tier(x,lift+.33,z,.075,.075,.075,.075,.10,0xa8814a,6);
    return;
  }
  // Rarity is carried by the setting and the rising motes, equipment by silhouette.
  mesh.tier(x,.02,z,.32,.32,.30,.30,.035,color,8,.25);
  const slot=drop.item?.slot;
  if (slot === 'weapon') {
    mesh.tier(x,lift,z,.06,.06,.06,.06,.20,0x765138);
    mesh.tier(x,lift+.20,z,.24,.10,.23,.09,.06,color);
    mesh.tier(x,lift+.26,z,.13,.09,.015,.015,.66,0xe8dec8,4,.2);
  } else if (slot === 'ring' || slot === 'amulet') {
    for(let i=0;i<8;i++) {
      const angle=i*TAU/8;
      mesh.tier(x+Math.cos(angle)*.18,lift+.21+Math.sin(angle)*.18,z,.075,.07,.065,.06,.07,0xeac476,5);
    }
    mesh.tier(x,lift+.4,z,.12,.12,.025,.025,.12,color,5,.6);
  } else {
    mesh.tier(x,lift,z,.18,.17,.31,.22,.38,0x76818a,6);
    mesh.tier(x,lift+.38,z,.31,.22,.14,.13,.13,color,6,.18);
  }
  if(drop.item?.rarity && drop.item.rarity!=='putih') {
    for(let i=0;i<3;i++) {
      const u=(time*.6+i/3)%1, a=phase+i*2.1;
      mesh.tier(x+.2*Math.cos(a),lift+u*1.25,z+.2*Math.sin(a),.045,.045,.008,.008,.09,color,4,.8);
    }
  }
}

export function missile(mesh, shot, lowQuality) {
  if(shot.delay>0)return;
  const color=pigment(shot.color), h=.82;
  const {dx,dy}=shot;
  const point=(along,side,lift=0)=>[
    shot.x+along*dx-side*dy,h+lift,shot.y+along*dy+side*dx,
  ];
  const dart=shot.form==='dart', fire=shot.form==='ember';
  // Each past segment is a thin wake following the actual flight path,
  // including homing turns. A low-quality pass samples alternate points.
  const step=lowQuality?2:1;
  for(let i=step;i<shot.trail.length;i+=step) {
    const a=shot.trail[i-step],b=shot.trail[i];
    const vx=b.x-a.x,vy=b.y-a.y,len=Math.hypot(vx,vy);
    if(len<.001)continue;
    const w=(dart?.045:.1)*i/shot.trail.length/len;
    mesh.tri([a.x,h,a.y],[b.x-vy*w,h,b.y+vx*w],[b.x+vy*w,h,b.y-vx*w],color,.55);
  }
  if(dart) {
    // Crossed facets keep the shaft and leaf point legible end-on.
    mesh.tri(point(-.55,-.03),point(-.55,.03),point(.16,0,.025),0xdbb276,.33);
    mesh.tri(point(-.55,0,-.035),point(.16,0,.03),point(-.55,0,.035),0xd5a970,.28);
    mesh.tri(point(-.03,-.12),point(-.03,.12),point(.28,0),color,.75);
    mesh.tri(point(-.03,0,-.085),point(.28,0),point(-.03,0,.085),0xffdda0,.67);
    for(const side of [-1,1])mesh.tri(point(-.32,0),point(-.63,side*.12,.06),point(-.54,0),color,.32);
    return;
  }
  const rear=fire?-.57:-.36;
  mesh.tri(point(.2,0),point(-.04,.19),point(rear,0,.06),color,.87);
  mesh.tri(point(.2,0),point(rear,0,.06),point(-.04,-.19),color,.7);
  mesh.tri(point(.16,0,.04),point(-.07,.03,.19),point(rear,0),fire?0xffd17f:0xd9c5ff,.92);
  mesh.tri(point(.16,0,.04),point(-.08,0,-.12),point(-.07,.03,.19),0xfff3cf,.97);
  if(fire && !lowQuality)mesh.tri(point(0,-.08),point(-.43,-.13,.23),point(-.16,0,.13),0xff713d,.81);
}

export function groundSpell(mesh, zone, time, simple) {
  const snare = zone.kind === 'snare';
  const count = simple ? 12 : 24;
  const color = zone.color ? pigment(zone.color) : (snare ? 0xd2bd89 : 0x84b752);
  const pulse = 0.28 + 0.12 * Math.sin(time * 3.8 + zone.x + zone.y);
  const spin = time * (snare ? -0.35 : 0.45);
  for (let i = 0; i < count; i++) {
    const a = spin + i * TAU / count, b = spin + (i + 0.84) * TAU / count;
    const point = (angle, r) => [zone.x + Math.cos(angle) * r, 0.045, zone.y + Math.sin(angle) * r];
    const outer = point(a, zone.r), inner = point(a, zone.r * 0.96), next = point(b, zone.r);
    mesh.tri(outer, inner, next, color, pulse);
    mesh.tri(inner, point(b, zone.r * 0.96), next, color, pulse);
    if (!simple && i % 4 === 0) {
      const mOuter = point(a - spin * 1.6, zone.r * 0.58);
      const mInner = point(a - spin * 1.6, zone.r * 0.52);
      const mNext = point(b - spin * 1.6, zone.r * 0.58);
      mesh.tri(mOuter, mInner, mNext, color, pulse + 0.14);
    }
    if (i % 2) continue;
    const d = zone.r * (0.28 + 0.56 * Math.abs(Math.sin(i * 4.2 + zone.x)));
    const x = zone.x + Math.cos(a) * d, z = zone.y + Math.sin(a) * d;
    if (snare) mesh.tri([x - 0.13, 0.05, z], [x, 0.31, z + 0.12], [x + 0.13, 0.05, z], color, 0.22);
    else {
      puddle(mesh, x, z, zone.r * 0.2, i, 0x465731);
      const rise = (time * 0.75 + i * 0.37) % 1;
      mesh.tier(x, 0.055 + rise * 0.38, z, 0.065, 0.065, 0.035, 0.035, 0.075, color, 5, 0.34);
    }
  }
}

export function spellVolume(mesh, event, simple) {
  const u = event.t / Math.max(0.001, event.life), color = pigment(event.color || '#ffd27f');
  const n = simple ? 5 : 12;
  if (event.kind === 'ring' || event.kind === 'gather' || event.kind === 'burst' || event.kind === 'slam') {
    const gather = event.kind === 'gather';
    const burst = event.kind === 'burst' || event.kind === 'slam';
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + (event.seed || 0) + u * (burst ? 1.4 : 1);
      const d = (event.radius || 1) * (gather ? 1 - u : burst ? 0.32 + 0.72 * u : 0.55 + 0.45 * u);
      const x = event.x + Math.cos(a) * d, z = event.y + Math.sin(a) * d;
      const h = (burst ? 0.36 : 0.24) * (1 - u);
      const y = 0.06 + (gather ? u * 0.9 : (burst ? 0.35 : 0.25) * Math.sin(Math.PI * u));
      mesh.tier(x, y, z, 0.07, 0.07, 0.008, 0.008, h, color, 4, 0.78);
    }
  }
}
