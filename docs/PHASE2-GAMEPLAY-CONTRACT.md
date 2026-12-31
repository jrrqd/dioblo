# DIOBLO — Phase 2 Gameplay Integration Contract

This contract defines the boundary between **Phase 2 Gameplay Systems** (`feature/phase2-gameplay`) and the **Neon Art, Rendering, Animation, UI & Audio team**. All gameplay logic emits structured, deterministic events without modifying the WebGL/Canvas rendering engine or replacing artwork.

## 1. Gameplay Event Bus

All Phase 2 combat, blessing, synergy, legendary, and trial events are emitted through `emitGameplayEvent(game, type, payload)` in `src/blessings-engine.js`.

- **Ring buffer:** `game.gameplayEvents` (capped at 64 entries, oldest evicted).
- **Live listener hook** — Keep the scene adapter attached. For diagnostics, chain the existing listener or read the event ring. Replacing the listener suppresses visual and sound feedback.
- **Base envelope:** `{ type: string, t: number, ...payload }` where `t` is `game.floorT` in seconds. `type` is guaranteed never to be overwritten by payload keys.

## 2. Legendary Item Identifiers & Contracts

Defined in `src/legendaries.js`. All five map onto existing `BASE_ITEMS` bases so wardrobe, `held-gear.js`, and existing item icons work immediately, while exposing `item.legendary` and `item.trialRelic` for custom art upgrades.

| `item.legendary` | `item.trialRelic` | `base` / `slot` | Classes | Trigger Condition | Event Emitted | VFX / Audio Request |
| --- | --- | --- | --- | --- | --- | --- |
| `keris_naga_sasra` | `naga` | `keris` / `weapon` | `satria` | Every 3rd qualifying primary strike | `legendary.naga_serpent` | Fiery Naga serpent projectile + flame wake along `(dx, dy)` + fire hiss SFX |
| `tombak_guntur` | `guntur` | `tombak` / `weapon` | `satria` | Qualifying strike hit (1.0s cd) | `legendary.guntur_chain` | Forked lightning arcs across `targets` + thunder crack SFX |
| `busur_alas_purwo` | `purwo` | `panah` / `weapon` | `pemburu` | Primary arrow impact (`splitDepth === 0`) | `legendary.purwo_split` | Emerald leaf-shard burst at `(x, y)` + twin split arrow trails |
| `tongkat_nyai_roro_kidul` | `kidul` | `tongkat` / `weapon` | `dukun` | Any active skill cast (2.2s cd) | `legendary.kidul_wave` | Jade/teal spectral tidal crest sweeping along `(dx, dy)` + surf roar SFX |
| `tameng_garuda` | `garuda` | `tameng` / `offhand` | `satria`, `pemburu`, `dukun` (**never** `pesilat`) | Perfect block (`Tahan Diri` within 0.25s) vs enemy projectile | `legendary.garuda_reflect` | Golden Garuda wing flash at `(x, y)` + gilded reflected bolt + gong chime SFX |

**Pesilat Unarmed Invariant:** `canEquip()` and `hasLegendary()` strictly exclude `pesilat` from equipping weapons or offhands.

## 3. Event Catalog & Payload Structures

| Event `type` | Payload Fields | Trigger Condition | Requested VFX / Audio |
| --- | --- | --- | --- |
| `legendary.naga_serpent` | `{ itemId, x, y, dx, dy }` | 3rd primary strike with Keris Naga Sasra | Flame serpent trail + `magic` / fire whoosh |
| `legendary.guntur_chain` | `{ itemId, x, y, targets }` | Hit with Tombak Guntur (1s cd) | Chain lightning bolts + thunder crack |
| `legendary.purwo_split` | `{ itemId, x, y, count }` | Arrow hit with Busur Alas Purwo | Emerald split burst + twang |
| `legendary.kidul_wave` | `{ itemId, x, y, dx, dy, hitCount }` | Skill cast with Tongkat Nyai Roro Kidul | Spectral tidal wave + water surge |
| `legendary.garuda_reflect` | `{ itemId, x, y, dx, dy }` | Perfect block vs enemy projectile | Golden Aegis ring + `perfect` chime |
| `synergy.trigger` | `{ id, x, y, radius? }` | Bounded cross-blessing synergy fires | Distinct dual-element ring (`venom_inferno`, `storm_pierce`, `shadow_step`, `reaper_host`, `aegis_tempest`, `siphon_curse`, `cyclone_cadence`) |
| `combat.chain_lightning` | `{ sourceId, x, y, targets: [{x,y}] }` | Any chain lightning proc | Segmented electric arc between `targets` |
| `combat.stagger` | `{ x, y, elite: boolean, dur }` | Enemy poise reaches 0 | Impact flash + brief enemy recoil pose |
| `enemy.elite_fury` | `{ enemyType, x, y }` | Champion staggered at `<= 55%` HP (once) | Crimson aura pulse + roar cue |
| `blessing.explosion` | `{ id, x, y, radius }` | `explosive_arrows` hit | Fiery detonation ring |
| `blessing.whirlwind` | `{ id, x, y, radius }` | Satria `whirlwind` 3rd hit | 360-degree steel slash ring |
| `blessing.execute` | `{ id, x, y }` | Satria `execution` threshold kill | Gold/crimson sever flash |
| `blessing.poison_spread` | `{ x, y, count }` | Pemburu `poison_spread` on death | Emerald venom cloud arcs |
| `blessing.curse_explosion` | `{ x, y, radius }` | Dukun `curse_explosion` on death | Violet spirit burst |
| `blessing.spectral_tiger` | `{ x, y, dx, dy }` | Pemburu `spectral_tiger` on skill | Spectral tiger lunge silhouette |
| `blessing.elemental_storm` | `{ x, y, radius }` | Dukun every 3rd skill | Dual fire+shock storm vortex |
| `blessing.afterimage` | `{ x, y, radius }` | Pesilat `afterimage_strike` on dash | Translucent cyan shadow strike |
| `blessing.perfect_dodge_burst` | `{ x, y, radius }` | Pesilat `dodge_retaliation` | Cyan shockwave ring |
| `blessing.retaliation` | `{ x, y, radius }` | Satria `retaliation` on hurt | Amber counter-wave |
| `blessing.fourth_shock` | `{ x, y, radius }` | Thunder Fists fourth beat | Lightning ring and thunder cue |
| `blessing.shockwave` | `{ x, y, radius }` | Shockwave Punch finisher | Jade shock ring and thunder cue |
| `blessing.aegis_pulse` | `{ x, y, radius }` | Reactive ward | Blue ring and metal cue |
| `blessing.pusaka_echo` | `{ x, y }` | Every third kill with Echo | Healing flare and chime |
| `blessing.summon` | `{ kind, x, y, dur }` | `wisp_pact`, `summon_spirits`, `reaper_host` | Spirit spawn shimmer |
| `trial.blessing_picked` | `{ id, cls, count }` | Player picks a draft blessing | Golden rise aura + `treasure` |
| `trial.legendary_granted` | `{ itemId, cls }` | Vault / Gauntlet / Forge awards Pusaka | Relic fanfare + `levelup` |
| `trial.objective_claimed` | `{ id, depth }` | Stage objective reward claimed (1x) | Gold flare and chime on the transition |
| `trial.ended` | `{ won, cls, route, kills, time }` | Trial victory or defeat | Summary panel and outcome cue |

## 4. Blessing & Synergy Identifiers (`src/data/blessings-v2.js`)

- **9 Categories (`BLESSING_CATEGORIES`):** `offensive`, `defensive`, `mobility`, `elemental`, `summoning`, `resource`, `cursed`, `legendary`, `class`.
- **Shared Pool (17 IDs):** `hunt`, `ember`, `keen_edge`, `ward`, `blood`, `aegis_pulse`, `storm`, `wind_stride`, `cinder_brand`, `storm_spark`, `wisp_pact`, `spring`, `ritual_flow`, `blood_frenzy`, `glass_pamor`, `pusaka_echo`, `celestial_ward`.
- **Satria (8 IDs):** `wide`, `finisher`, `flaming_blade`, `retaliation`, `shield_reflect`, `whirlwind`, `execution`, `berserker_stance`.
- **Pemburu (8 IDs):** `pierce`, `venom`, `splitting_arrows`, `explosive_arrows`, `poison_spread`, `monkey_pack`, `spectral_tiger`, `ricochet_shot`.
- **Dukun (8 IDs):** `bounce`, `thrift`, `chain_lightning`, `spirit_mult`, `life_drain`, `summon_spirits`, `elemental_storm`, `curse_explosion`.
- **Pesilat (8 IDs):** `wide`, `finisher`, `thunder_fists`, `afterimage_strike`, `counter_strike`, `extended_combo`, `shockwave_punch`, `dodge_retaliation`.
- **8 Bounded Synergies (`SYNERGIES`):** `venom_inferno`, `storm_pierce`, `shadow_step`, `reaper_host`, `aegis_tempest`, `siphon_curse`, `cyclone_cadence`, `spirit_barrage`.
- **Hard Safety Caps (`SYNERGY_CAPS`):** `maxRecursionDepth: 1`, `maxProjectilesPerShot: 5`, `maxSplitChildren: 2`, `maxSplitDepth: 1`, `maxTempSpirits: 3`.

## 5. Required UI Data Hooks

- **Draft / Result Cards (`src/trial-view.js`):** Read `blessingInfo(cls, id, en)` for `{ id, cat, rarity, tags, name, desc }`, `activeSynergies(char)` for active synergy badges, and `currentObjective(trial, depth)` for stage objective + reward preview.
- **Legendary Tooltips:** Read `legendaryPowerText(item, en)` from `src/legendaries.js` alongside `itemName(item)` to display signature power + trade-off text.
- **Lv.60 Progression (`src/progression.js`):** Read `unlockedMilestones(char.level)`, `SPECIALIZATIONS[char.cls]`, `SKILL_MUTATIONS[char.cls]`, and `char.progression` (`{ specialization, mutation, ultimateUnlocked, legendaryPassiveUnlocked, awakened }`) for future campaign specialization screens.
