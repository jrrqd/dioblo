// DIOBLO — Phase 2 Gameplay Systems Regression Suite
// Covers Workstreams 1-5: Blessings/Synergies, 5 Legendaries, Combat Feel,
// Lv.60 Progression & Save Migration, and Uji Pusaka Exploit Resistance.

import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();

const { app } = await import('../src/main.js');
const { makeCharacter, CLASSES } = await import('../src/classes.js');
const { canEquip, charStats, itemName } = await import('../src/items.js');
const { load, save } = await import('../src/save.js');
const {
  BLESSING_CATEGORIES, BLESSINGS_V2, SYNERGIES, BUILD_ARCHETYPES,
  classBlessingPool,
} = await import('../src/data/blessings-v2.js');
const {
  SYNERGY_CAPS, activeSynergies, draftBlessings, modifyPrimaryVolley,
} = await import('../src/blessings-engine.js');
const {
  LEGENDARY_IDS, LEGENDARIES, rollLegendary, hasLegendary,
} = await import('../src/legendaries.js');
const { Projectile } = await import('../src/entities/projectile.js');
const { weaponRhythm, applyEnemyStagger } = await import('../src/combat-feel.js');
const {
  MILESTONES, SPECIALIZATIONS, SKILL_MUTATIONS, ensureProgression,
  chooseSpecialization, chooseMutation, unlockedMilestones,
} = await import('../src/progression.js');
const { newTrial, resumeTrial, choose, draft } = await import('../src/trial.js');
const { stageObjectiveFor, claimObjectiveReward } = await import('../src/trial-encounters.js');

// ── 1. BLESSINGS & SYNERGIES CATALOG ────────────────────────────────────────
const catsPresent = new Set(Object.values(BLESSINGS_V2).map(b => b.cat));
for (const cat of BLESSING_CATEGORIES) {
  assert.ok(catsPresent.has(cat), `Missing blessing category: ${cat}`);
}
for (const cls of Object.keys(CLASSES)) {
  const pool = classBlessingPool(cls);
  assert.ok(pool.length >= 12, `${cls} must have >=12 blessings, got ${pool.length}`);
  assert.ok(BUILD_ARCHETYPES[cls].length >= 3, `${cls} must have >=3 build archetypes`);
}
assert.ok(SYNERGIES.length >= 8, 'Expected at least 8 cross-blessing synergies');

// Verify synergy detection & hard caps
const synHero = makeCharacter('pemburu', 'SynTest');
synHero.runUpgrades = ['venom', 'explosive_arrows', 'pierce', 'storm_spark', 'splitting_arrows', 'ricochet_shot'];
const syns = activeSynergies(synHero).map(s => s.id);
assert.ok(syns.includes('venom_inferno'), 'Poison + Fire should unlock venom_inferno');
assert.ok(syns.includes('storm_pierce'), 'Pierce + Lightning should unlock storm_pierce');
assert.ok(syns.includes('spirit_barrage'), 'Multishot + Bounce should unlock spirit_barrage');

const volley = modifyPrimaryVolley({ char: synHero }, 4, 20, 1, 0);
assert.ok(volley.count <= SYNERGY_CAPS.maxProjectilesPerShot, 'Volley count must respect hard cap');
console.log('1. Blessings catalog, categories, archetypes & caps: PASS');

// ── 2. FIVE ORIGINAL LEGENDARY PUSAKA ITEMS ─────────────────────────────────
assert.equal(LEGENDARY_IDS.length, 5);
for (const id of LEGENDARY_IDS) {
  const item = rollLegendary(id, 5);
  assert.equal(item.legendary, id);
  assert.equal(itemName(item), LEGENDARIES[id].name[0]);
  assert.ok(item.affixes.some(a => a.kind === 'tradeoff'), `${id} must have a build trade-off`);
}

// Pesilat unarmed identity check
const pesilat = makeCharacter('pesilat', 'Unarmed');
for (const id of LEGENDARY_IDS) {
  assert.equal(canEquip(pesilat, rollLegendary(id, 5)), false, `Pesilat must not equip ${id}`);
}
pesilat.equipped.weapon = rollLegendary('keris_naga_sasra', 5);
assert.equal(hasLegendary(pesilat, 'keris_naga_sasra'), false, 'hasLegendary must ignore weapon on Pesilat');

// Live mechanical tests for all 5 legendaries
// 2a. Keris Naga Sasra: 3rd strike fires fiery serpent
{
  const t = newTrial({ cls: 'satria', name: 'Naga' }, 101);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  const before = g.projectiles.length;
  g.playerAttack(g.player, { x: 1, y: 0 });
  g.playerAttack(g.player, { x: 1, y: 0 });
  assert.equal(g.projectiles.length, before, 'Strikes 1-2 should not fire Naga serpent');
  g.playerAttack(g.player, { x: 1, y: 0 });
  assert.equal(g.projectiles.length, before + 1, '3rd strike must fire Naga serpent');
  assert.ok(events.some(e => e.type === 'legendary.naga_serpent'));
}

// 2b. Tombak Guntur: strike triggers chain lightning
{
  const t = newTrial({ cls: 'satria', name: 'Guntur' }, 102);
  t.hero.equipped.weapon = rollLegendary('tombak_guntur', 5);
  t.hero.equipped.offhand = null;
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  // Place two living enemies close together
  const e0 = g.enemies[0], e1 = g.enemies[1];
  e0.x = g.player.x + 1; e0.y = g.player.y; e0.hp = e0.maxHp = 500;
  e1.x = e0.x + 1.5; e1.y = e0.y; e1.hp = e1.maxHp = 500;
  const hp1Before = e1.hp;
  g.damageEnemy(e0, 40, { kind: 'physical' });
  assert.ok(e1.hp < hp1Before, 'Tombak Guntur must chain lightning to nearby enemy');
  assert.ok(events.some(e => e.type === 'legendary.guntur_chain'));
}

// 2c. Busur Alas Purwo: arrow impact splits into 2 bounded secondary projectiles
{
  const t = newTrial({ cls: 'pemburu', name: 'Purwo' }, 103);
  t.hero.equipped.weapon = rollLegendary('busur_alas_purwo', 5);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  const e0 = g.enemies[0];
  e0.hp = e0.maxHp = 500;
  const proj = new Projectile(g, { x: e0.x - 1, y: e0.y, dx: 1, dy: 0, speed: 9, dmg: 20, owner: 'player' });
  const before = g.projectiles.length;
  g.playerHitEnemy(e0, proj);
  assert.equal(g.projectiles.length, before + 2, 'Busur Alas Purwo must spawn 2 split arrows');
  assert.equal(g.projectiles[before].splitDepth, 1);
  // Ensure split children do NOT split again (no infinite multiplication)
  const beforeChild = g.projectiles.length;
  g.playerHitEnemy(e0, g.projectiles[before]);
  assert.equal(g.projectiles.length, beforeChild, 'Split child must not split recursively');
  assert.ok(events.some(e => e.type === 'legendary.purwo_split'));
}

// 2d. Tongkat Nyai Roro Kidul: skill cast releases spectral tidal wave
{
  const t = newTrial({ cls: 'dukun', name: 'Kidul' }, 104);
  t.hero.equipped.weapon = rollLegendary('tongkat_nyai_roro_kidul', 5);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  const e0 = g.enemies[0];
  g.player.faceX = 1; g.player.faceY = 0;
  e0.x = g.player.x + 2.5; e0.y = g.player.y; e0.hp = e0.maxHp = 500;
  const hpBefore = e0.hp;
  g.player.mana = g.player.stats.maxMana;
  assert.ok(g.player.useSkill(0));
  assert.ok(e0.hp < hpBefore && e0.slowT > 0, 'Spectral tidal wave must damage and slow foes');
  assert.ok(events.some(e => e.type === 'legendary.kidul_wave'));
}

// 2e. Tameng Garuda: perfect block reflects enemy projectile
{
  const t = newTrial({ cls: 'satria', name: 'Garuda' }, 105);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  g.guardUntil = g.floorT + 0.25;
  const hpBefore = g.player.hp;
  const projBefore = g.projectiles.length;
  const incoming = new Projectile(g, {
    x: g.player.x + 0.5, y: g.player.y, dx: -1, dy: 0, speed: 6, dmg: 25, owner: 'enemy',
  });
  g.enemyHitPlayer(incoming);
  assert.equal(g.player.hp, hpBefore, 'Garuda perfect block must prevent damage');
  assert.equal(g.projectiles.length, projBefore + 1, 'Garuda must reflect a player-owned projectile');
  assert.equal(g.projectiles[projBefore].owner, 'player');
  assert.ok(g.projectiles[projBefore].dx > 0, 'Reflected projectile must travel back toward attacker');
  assert.ok(events.some(e => e.type === 'legendary.garuda_reflect'));
}
console.log('2. All 5 Legendary Pusaka mechanics & Pesilat unarmed invariant: PASS');

// ── 3. COMBAT FEEL, STAGGER, ELITE FURY & INDEPENDENT AIM ───────────────────
assert.ok(weaponRhythm({ cls: 'satria', equipped: { weapon: { base: 'belati' } } }).windup <
  weaponRhythm({ cls: 'satria', equipped: { weapon: { base: 'gada' } } }).windup);
{
  const t = newTrial({ cls: 'pemburu', name: 'AimTest' }, 106);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  // Independent movement & aiming: move left while aiming right
  const mockInput = {
    manualAim: { x: 1, y: 0 },
    gamepadActive: false,
    mouse: { inside: false, x: 0, y: 0 },
    pressed: k => k === 'attack',
    isDown: k => k === 'left' || k === 'attack',
    moveVector: () => ({ x: -1, y: 0, strength: 1 }),
  };
  g.player.update(mockInput, 1 / 60);
  assert.equal(g.player.faceX, 1, 'Ranged aim must follow manualAim independently of retreat movement');

  // Enemy poise break & elite fury
  const elite = g.enemies[0];
  elite.isChampion = true;
  elite.hp = Math.floor(elite.maxHp * 0.45);
  const events = [];
  g.onGameplayEvent = e => events.push(e);
  let staggered = false;
  for (let i = 0; i < 6; i++) {
    if (applyEnemyStagger(g, elite, { crit: true, stagger: 1.5 })) { staggered = true; break; }
  }
  assert.ok(staggered && elite.staggerT > 0, 'Heavy poise damage must stagger enemy');
  assert.ok(events.some(e => e.type === 'enemy.elite_fury'), 'Staggered low-HP elite must trigger elite fury');
}
console.log('3. Combat feel, weapon rhythm, independent aim & elite stagger: PASS');

// ── 4. LV.60 PROGRESSION & SAFE SAVE MIGRATION ──────────────────────────────
assert.equal(MILESTONES.length, 6);
assert.equal(unlockedMilestones(14).length, 1);
assert.equal(unlockedMilestones(15).length, 2);
assert.equal(unlockedMilestones(60).length, 6);

for (const cls of Object.keys(CLASSES)) {
  assert.equal(SPECIALIZATIONS[cls].length, 3);
  assert.equal(SKILL_MUTATIONS[cls].length, 2);
  const ch = makeCharacter(cls, 'Prog');
  assert.equal(chooseSpecialization(ch, SPECIALIZATIONS[cls][0].id), false, 'Cannot specialize below Lv.15');
  ch.level = 15;
  assert.equal(chooseSpecialization(ch, SPECIALIZATIONS[cls][0].id), true);
  assert.equal(chooseSpecialization(ch, SPECIALIZATIONS[cls][1].id), false, 'Specialization locks once chosen');
  const s15 = charStats(ch);
  ch.level = 25;
  assert.equal(chooseMutation(ch, SKILL_MUTATIONS[cls][0].id), true);
  ch.level = 60;
  ensureProgression(ch);
  assert.equal(ch.progression.awakened, true);
  const s60 = charStats(ch);
  assert.ok(s60.maxHp > s15.maxHp && s60.dmgPct > s15.dmgPct);
}

// Legacy v1 save migration without data loss
const legacy = makeCharacter('satria', 'LegacyHero');
delete legacy.progression;
legacy.level = 35;
legacy.mastery = 5;
save({ v: 1, character: legacy, stash: [{ uid: 1, base: 'keris' }], cakra: [], encounters: [], defeated: [], settings: {} });
const loaded = load();
assert.equal(loaded.character.name, 'LegacyHero');
assert.equal(loaded.character.mastery, 5, 'Online/existing mastery bitmask must be preserved');
assert.equal(loaded.character.progression.ultimateUnlocked, true, 'Lv.35 legacy save migrates cleanly');
assert.equal(loaded.stash.length, 1);
console.log('4. Lv.60 progression milestones & legacy v1 save migration: PASS');

// ── 5. UJI PUSAKA OBJECTIVES, GAUNTLET ROUTE & EXPLOIT RESISTANCE ───────────
{
  const objSeen = new Set();
  for (let s = 0; s < 40; s++) objSeen.add(stageObjectiveFor({ seed: s }, 1).id);
  assert.equal(objSeen.size, 4, 'All 4 procedural stage objectives must appear across seeds');

  const t = newTrial({ cls: 'pemburu', name: 'ExploitTest' }, 42);
  app.goNow('game', { trial: t });
  const g = app.scene;
  choose(g, 'draft', draft(g.trial)[0]);
  const goldBefore = g.char.gold;
  assert.equal(claimObjectiveReward(g, 1), true);
  const goldAfter = g.char.gold;
  assert.equal(claimObjectiveReward(g, 1), false, 'Duplicate objective reward claim must be rejected');
  assert.equal(g.char.gold, goldAfter, 'Gold must not double-increment on replay/reload');
  assert.ok(goldAfter >= goldBefore);

  // Gauntlet route grants class legendary
  g.hunt.target.damage(100000);
  g.nextFloor();
  assert.equal(g.trial.phase, 'route');
  assert.ok(choose(g, 'route', 'gauntlet'));
  assert.equal(g.char.equipped.weapon?.legendary, 'busur_alas_purwo');
  assert.ok(resumeTrial().claimed.includes('obj_1'));
}
console.log('5. Uji Pusaka procedural objectives, gauntlet route & exploit resistance: PASS');

// Integration checks run with the actual scene adapter left attached.
const {grantClassLegendary,canForge}=await import('../src/trial-encounters.js');
const {onBlessingSkillCast,onBlessingHit}=await import('../src/blessings-engine.js');
function integrationTrial(cls,upgrades=[]){
  const trial=newTrial({cls,name:'Integration'},17);
  trial.phase=null;
  trial.hero.runUpgrades=upgrades;
  app.goNow('game',{trial});
  return app.scene;
}
{
  const g=integrationTrial('satria');
  const weapon=g.char.equipped.weapon;
  grantClassLegendary(g);
  assert.equal(g.char.equipped.weapon,weapon);
  assert.equal(g.char.inv.at(-1).legendary,'tombak_guntur');
  assert.equal(canForge(g.char),false);
  const before=g.char.gold;
  grantClassLegendary(g);
  assert.equal(g.char.gold,before+60);
  assert.equal(g.char.inv.length,1);
}
{
  const g=integrationTrial('pemburu',['monkey_pack']);
  for(let i=0;i<18;i++)modifyPrimaryVolley(g,1,10,0,0);
  assert.equal(g.allies.length,2);
  assert.ok(g.allies.every(a=>a.kind==='kera' && Number.isFinite(a.cd)));
  assert.ok(g.gameplayEvents.some(e=>e.type==='blessing.summon'));
  g.trial.phase='event';
  g.trial.seed=3;
  g.char.gold=80;
  assert.equal(choose(g,'event','relic_forge'),false);
  assert.equal(g.char.gold,80);
  assert.deepEqual(g.trial.claimed,[]);
  g.trial.seed=4;
  assert.equal(choose(g,'event','relic_forge'),true);
  assert.equal(g.char.equipped.weapon.legendary,'busur_alas_purwo');
  const gold=g.char.gold;
  assert.equal(choose(g,'event','relic_forge'),false);
  assert.equal(g.char.gold,gold);
}
{
  const g=integrationTrial('dukun',['thrift','summon_spirits']);
  assert.equal(g.player.skillCost({mana:100}),80);
  for(let i=0;i<5;i++)onBlessingSkillCast(g,g.player,{});
  assert.equal(g.allies.length,3);
  for(let i=0;i<30;i++)g.update(app.input);
  assert.ok(g.allies.every(a=>[a.x,a.y,a.cd,a.orbit].every(Number.isFinite)));
  g.char.runUpgrades=['bounce','spirit_mult'];
  const damage=[];
  g.damageEnemy=(_e,d,o)=>damage.push([d,o.kind,o.isProc]);
  onBlessingHit(g,g.enemies[0],100,{bounced:true});
  assert.deepEqual(damage,[[30,'spirit',true]]);
}
{
  const {blessingAttackSpeed,blessingDamageMult}=await import('../src/blessings-engine.js');
  const g=integrationTrial('satria',['berserker_stance']);
  g.player.stats.maxHp=100;
  g.player.hp=90;
  assert.equal(blessingAttackSpeed(g.player),1.04);
  assert.equal(blessingDamageMult(g,null),1.12);
}
{
  const g=integrationTrial('pesilat',['thunder_fists','extended_combo']);
  g.player.pendingAttack={beat:4};
  assert.equal((await import('../src/blessings-engine.js')).blessingDamageMult(g,null),1.48);
  g.damageEnemy=()=>1;
  for(const e of g.enemies.slice(0,2))onBlessingHit(g,e,40,{isFinisher:true});
  assert.equal(g.gameplayEvents.filter(e=>e.type==='blessing.fourth_shock').length,1);
}
console.log('6. Safe gear rewards, forge guards, summons, resource cost and bounce synergy: PASS');
console.log('\nALL PHASE 2 GAMEPLAY REGRESSION TESTS PASSED.');
