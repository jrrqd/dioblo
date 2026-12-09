# DIOBLO · Loka Kadhaton — AAA Visual, Combat & Boss Overhaul Devlog

**Date:** 9 December 2026  
**Scope:** 24 `src/*.js` modules + `index.html` import map refresh (+1,515 / −571 lines)  
**Target:** WebGL (`temple-renderer`), Canvas 2D fallback (`gfx`, `lighting`, `court-canvas`), Online Hardcore server (`server/`), Reduced Motion & Low Quality modes.

---

## 1. Executive Summary

This release delivers a three-pillar AAA overhaul across **DIOBLO · Loka Kadhaton** with zero external runtime dependencies and full parity across WebGL, Canvas 2D, Reduced Motion, and Low Quality modes:

1. **Lighting & Atmosphere (6 modules):** Upgraded the WebGL temple shader to a 3-point lighting model (moonlit rim backlight, warm ground bounce, and hot-core incandescent firelight) with wall-base contact ambient occlusion (AO), biome/boss-court atmospheric fog, two-tier AO contact shadows, volumetric halos, layered parallax ground mist, diagonal light shafts, and cohesive Canvas 2D lightmap and stonework upgrades.
2. **Combat VFX, Fire & HUD Game Feel (9 modules):** Introduced O(1)-blitted baked blood decal sprites, velocity-stretched blood droplets, dual-layer bloom sparks, white-hot impact star flashes, trailing slash afterimages, richer GLSL flame shaders, an escalating 4-beat Pesilat martial-arts cadence, enhanced boss sorcery cues, cardiac-pulsing vital orbs with trailing golden damage ghosts, beveled Kraton HUD metalwork, and skill-ready cooldown gleams.
3. **Bigger & Meaner Boss Levels (9 modules):** Expanded campaign Guardian sanctuaries from `17×17` to grand `23×23` courts (~83% more playable floor area) with unique architectural silhouettes per Guardian, intensified Phase 2 and Phase 3 escalation (enraged cast scaling, shockwaves, pattern evolutions, faster tempo), upgraded engraved telegraph lanes with lock-in rims, sculpted a jeweled Kadhaton boss health bar with bilingual phase battle cries, and elevated the Guardian farewell sequence — all while preserving 100% of existing move IDs, windup/recovery contracts, and walkable dodge windows.

---

## 2. Engineering & Design Reasoning

### 2.1 Why 3-Point Lighting, Contact AO & Dual-Renderer Parity
- **Readability in Dark Fantasy:** Isometric dark-fantasy games risk losing actor silhouettes against dark stone floors. Adding a cool moonlit rim backlight separates heroes, guardians, and props from the background, while warm ground bounce and hot-core firelight anchor torchlit corridors in the Kraton palette.
- **Grounded Spatial Depth:** Adding vertical wall-base contact AO, cornice highlights, and two-tier penumbra + core actor shadows (`drawShadow` in Canvas 2D and matching AO shadows in WebGL) grounds characters onto isometric tiles without needing expensive shadow maps.
- **Atmospheric Separation:** Distance-based biome and boss-court fog (`atmo` uniform) paired with subtle parallax ground mist and diagonal volumetric light shafts creates foreground-to-background depth without obscuring combat telegraphs.
- **Zero-Compromise Canvas 2D Parity:** Every WebGL upgrade has a proportional Canvas 2D counterpart (cached color parsing, 5-stop quadratic lightmap falloff, subtle additive bloom, carved stone courses, and bevel highlights) so low-end or software-rendered browsers preserve the same visual mood and readability.

### 2.2 Why O(1) Baked Blood Decals, 4-Beat Pesilat Escalation & Cardiac Vital Orbs
- **Performance Under Heavy Combat (`fx.js`):** Procedural vector splatters drawn per frame become a fill-rate bottleneck in dense rooms. Baking 4 deterministic blood-decal sprite variants per radius (coagulated rim, wet catchlight, and satellite droplets) turns persistent battlefield carnage into O(1) offscreen blits while keeping memory tiny.
- **Hit-Confirm & Kinetic Weight (`combat-vfx.js`, `fire.js`, `sorcery.js`):** Brief white-hot 4-point star flashes, early-frame light boosts, shearing metallic slash sparks, and elastic pop-in damage numbers create unmistakable frame-1 impact feedback without adding hitstop lag that would desync online or dodge timings.
- **Pesilat Martial Rhythm (`pesilat-vfx.js`, `pesilat-hud.js`):** Pesilat's core loop rewards chaining 4 unarmed beats and parrying with *Cermin Batin*. Escalating visual payoff across beats 1→4 (inner shock rings on beats 3–4, resonant gold ground seal on beat 4, crystal guard glints, shattering parry shards) makes the rhythm legible purely through peripheral vision while staying strictly under 50 paths per pass and preserving static Reduced Motion geometry.
- **Tactile HUD Feedback (`vital-orbs.js`, `combat-hud.js`, `hud-metal.js`):** A trailing golden damage-ghost band communicates sudden chunk damage; a double-beat cardiac pulse below 25% HP warns players without modal clutter; and a diagonal specular gleam on cooldown completion lets players feel when a skill is ready without staring at numbers.

### 2.3 Why 23×23 Boss Sanctuaries, Phase 2/3 Escalation & Exact Telegraph Parity
- **Room to Maneuver Against Grand Bosses (`court-plan.js`, `boss-court.js`, `court-canvas.js`):** Upgrading campaign boss courts from `17×17` to `23×23` (`half: 11`, ~83% more floor area) and Practice arenas to `19×19` (`half: 9`) gives larger AoEs, multi-wave patterns, and sweeping rushes room to breathe while giving each of the 6 Guardians a recognizable architectural footprint (bastion alcoves, lotus mourning shrines, pelinggih wings, diamond dance stage, tidal sea-gates, eclipse rotunda).
- **Meaner Phases Without Unfair Cheap Shots (`boss-moves.js`, `boss-fight.js`, `boss-patterns.js`):** Phase 2 and Phase 3 now feel genuinely escalating through enraged damage/reach scaling, faster repositioning (`1.12×` / `1.24×`), and signature pattern evolutions (e.g., 8-spoke Wheel of Time, 5-boulder cross Rockfall, 6-petal Garden of Spirits, 5-pool Soul Vortex, outer tremor ring). Crucially, all 24 move IDs, windup/recovery frames, and walkable dodge windows remain intact so skill-based mastery stays deterministic and fair.
- **Exact Warning-to-Hitbox Parity (`boss-warning.js`):** Engraved guardian motifs, pulsing build-up fills, and an incandescent gold-white lock-in rim (`u > 0.82`) heighten tension while preserving exact first-fill `outline()` parity with `dangerAt()` — what the player sees on the floor is mathematically identical to the danger zone.

### 2.4 Architecture Constraints Honored
- **Zero External Runtime Dependencies:** All shaders, procedural sprites, metalwork bevels, and animations are pure browser ES modules, WebGL, and Canvas 2D.
- **Accessibility & Low-Spec Respect:** Every particle burst, camera shake, mist layer, and shader pulse checks `reducedMotion` and `lowQuality` flags cleanly.
- **Single Source of Truth Across Solo & Online:** Because `server/` imports shared `src/` modules, updating and deploying both the Node online service and the content-addressed static build keeps solo and online rulesets unified.

---

## 3. File-by-File Breakdown

### Pillar 1: Lighting, Atmosphere & Renderer (6 files)

| File | Summary of Changes |
|---|---|
| [`src/temple-renderer.js`](../src/temple-renderer.js) | Upgraded WebGL vertex/fragment shaders with 3-point lighting (moonlit rim backlight, warm ground bounce, hot-core firelight), wall-base contact AO and cornice highlights, distance-based biome/boss-court atmospheric fog (`atmo` uniform), two-tier crisp AO contact shadows, two-band Gaussian volumetric halos, phase/charge-reactive boss rim glow, stair & enraged-boss halos, and a dynamic combat/boss/low-HP cinematic vignette grade. |
| [`src/action-light.js`](../src/action-light.js) | Expanded 4-slot WebGL point-light collector with boss phase/enrage elemental auras, boss charge/attack bursts, champion auras, pulsing ground hazard lights, hero hurt bounce, safe hex parsing, and hot-core inner halos for high-energy spells and windups. |
| [`src/realm-weather.js`](../src/realm-weather.js) | Added layered parallax ground mist, subtle diagonal volumetric light shafts, biome-specific dust/spore/ember ambience across all floors (including temple, cavern, well, root, and Kadhaton via optional `opts`), and boss Phase 2+ reactive weather intensity. |
| [`src/dungeon-effects.js`](../src/dungeon-effects.js) | Added counter-rotating inner sacred rings on rare/relic `itemSeal`, spinning/pulsing inner rings and rising embers on `groundSpell`, and `burst`/`slam` spire support in `spellVolume` (preserving the `missile` triangle budget). |
| [`src/lighting.js`](../src/lighting.js) | Upgraded Canvas 2D lightmap with cached color parsing, smooth 5-stop quadratic radial falloff, subtle additive bloom pass for bright pools, and multi-harmonic warm-shift `torchColor`. |
| [`src/gfx.js`](../src/gfx.js) | Added floor slab bevel rim highlights, wall vertical ground-contact AO gradients and carved stone courses, grounded prop contact shadows, and two-layer penumbra + core `drawShadow` AO. |

### Pillar 2: Combat VFX, Fire & HUD Game Feel (9 files)

| File | Summary of Changes |
|---|---|
| [`src/fx.js`](../src/fx.js) | Baked 4 deterministic blood-decal sprite variants per radius (coagulated rim, wet catchlight, satellite droplets — O(1) blits); upgraded `blood` to velocity-stretched directional droplets + mist; upgraded `sparks` to dual-layer bloom + white-hot core trails; softened expanding `dust` motes; added elastic pop-in scale, white-hot crit flash, and horizontal spread on floating damage numbers. |
| [`src/combat-vfx.js`](../src/combat-vfx.js) | Added trailing ghost afterimage ribbons and shearing metallic tip sparks to `slash`; white-hot 4-point star flashes, secondary inner shockwaves, and 9-needle bursts to `impact`; radial ground fracture ticks and segmented rune ripples to heavy `ring` skills; twin counter-phase spirit filaments, forked shock branches, and discharge rings to `bolt`; upgraded `dart`, `gather`, `wake`/`rise`, 2D `fireFallback` inner flame tongues, and early-frame impact light boost in `addLights`. |
| [`src/fire.js`](../src/fire.js) | Upgraded `flamePixel` GLSL shader with hotter incandescent base cores, smoky ember-cooled tips, and 6 swirling twinkling embers; added multi-harmonic crackle to `torchPulse`, low-lying coal-bed trailing plumes to `fireFan`, and Pesilat finisher brazier flare to `flameResponse`. |
| [`src/pesilat-vfx.js`](../src/pesilat-vfx.js) | Escalated 4-beat `combo` cadence (inner impact shock rings on beats 3–4, resonant gold ground seal on beat 4, crisp diamond impact flash knot); added travelling specular crystal glints on `cermin_batin` guard panes and batched shattering mirror shards + shockwave on parry counter; leading kinetic wind-cut chevron on `langkah_kabut`; inner harmonic jade resonance ring on final `gong_langit` (strictly `< 50` paths/pass, static reduced-motion geometry preserved). |
| [`src/sorcery.js`](../src/sorcery.js) | Added pulsing counter-flipped windup aura and 4-point radial release shock echoes on `eclipse`/`wrath` finishers, richer `charge` wake spacing/lift, trailing blade/feather echoes on `wheel`/`wings`, and motion-blur ghost trails on boss projectiles. |
| [`src/vital-orbs.js`](../src/vital-orbs.js) | Added trailing golden HP damage-ghost band, dual-wave liquid meniscus with luminous caustic shimmer glow, 6 rising internal bubbles, rim-gleam heal/damage flashes, double-beat cardiac low-HP danger pulse (`< 25%` HP), and cardinal gemstone specular catchlights. |
| [`src/hud-metal.js`](../src/hud-metal.js) | Added recessed inner bevel shadows and upper gold specular chamfers on baked Kraton obsidian/brass plates, plus cabochon glints on jade medallions. |
| [`src/combat-hud.js`](../src/combat-hud.js) | Added cooldown-completion tracking with diagonal specular skill-ready gleam & border flash, glowing radial cooldown sweep hand, hover inner rim, and breathing full-charge highlight on `dashGauge`. |
| [`src/pesilat-hud.js`](../src/pesilat-hud.js) | Refined beveled rim highlights, corner accents, and beat-diamond specular glints while preserving identical paint at rest, strict bounds, and 5 distinct labels/traces. |

### Pillar 3: Bigger & Meaner Boss Levels (9 files)

| File | Summary of Changes |
|---|---|
| [`src/court-plan.js`](../src/court-plan.js) | Expanded campaign boss sanctuaries from `17×17` to `23×23` (`extent: 30`, `half: 11`, ~83% more floor area) and Practice courts from `17×17` to `19×19` (`half: 9`) with normalized iconic footprints per Guardian (bastion alcoves, lotus mourning shrines, pelinggih wings, diamond dance stage, tidal sea-gates, eclipse rotunda with sundial notches). Scaled `finishStone` dynamically to place 12 perimeter braziers + 8 sentinel shrines in campaign (8 + 4 in Practice), pushed stairs deeper (`+7`), and preserved 3-tile ceremonial causeways. |
| [`src/boss-court.js`](../src/boss-court.js) | Scaled `courtFor` ritual seal radius proportionally to court span (`Math.max(6.8, span * 0.39)`), expanded WebGL `surge` waves/eclipse fronts (`10.8`/`11.5`), and added dual-ring phase-reactive ritual seal glow (`outerRing` + `innerRing` + `phaseHeat`) in `courtFragment`. |
| [`src/court-canvas.js`](../src/court-canvas.js) | Scaled `local()` bounds dynamically to `half + 2` (with null-safe guard for non-boss practice arenas), added phase/windup-reactive outer & inner ceremonial seal rings in `seal()`, and upgraded `stand()` with taller twin-layered brazier flames and guardian statue rim-auras. |
| [`src/boss-moves.js`](../src/boss-moves.js) | Enlarged AoE footprints, charge distances/speeds, wave widths, projectile speeds, drain potency, and finisher reach across all 6 Guardians (Buto Ijo, Sundel Bolong, Bujang Ganong, Rangda, Nyi Roro Kidul, Batara Kala) while preserving all 24 move IDs, exact windup/recovery contracts, and walkable dodge windows. |
| [`src/boss-fight.js`](../src/boss-fight.js) | Intensified Phase 2 & Phase 3 escalation: dramatic phase-shift shockwave VFX (`rise` + expanding `ring` + `gather`), camera shake (`3.0`/`4.2`), and `bossCue('phase')` audio cue; enraged cast scaling (damage multiplier, faster/longer rushes, larger stomps/rings/waves, 8-spoke Phase 3 Wheel of Time, faster fan volleys), aggressive Phase 2/3 move scores, and faster enraged repositioning tempo (`1.12×` / `1.24×`). |
| [`src/boss-patterns.js`](../src/boss-patterns.js) | Expanded wall-visibility ray range from `10` to `14` tiles for the larger courts; added enraged pattern evolutions (Sundel Bolong departure curse blossom on Phase 2 Veil Step, 5-boulder cross Rockfall on Phase 2 Buto Ijo, 6-petal Garden of Spirits, 5-pool Phase 3 Soul Vortex for Nyi Roro Kidul, concentric outer tremor ring on Phase 3 Batara Kala Giant Stride); amplified impact shake and finisher inner-ring VFX. |
| [`src/boss-warning.js`](../src/boss-warning.js) | Upgraded telegraphs with guardian-specific inset engravings (chronos/cross ticks, cleave arcs, concentric impact fracture rings), pulsing build-up fill, incandescent gold-white lock-in rim (`u > 0.82`), finisher border weight, and double-ring caster countdown while preserving exact first-fill `outline()` parity with `dangerAt()`. |
| [`src/boss-presentation.js`](../src/boss-presentation.js) | Enlarged sculpted obsidian-and-gold Kadhaton boss bar (`-108..+108`) with phase-reactive border aura & Phase 3 crimson-violet fill, jeweled segmented phase dividers (lit vs shattered gems), bilingual phase-shift battle cries (`AMUK BANGKIT` / `WRATH AWAKENS`, `MURKA PUNCAK` / `FINAL RECKONING`), brief upper-edge phase-shift flash, finisher warning panel trim, and grander bordered Victory banner. |
| [`src/guardian-farewell.js`](../src/guardian-farewell.js) | Added ascending spirit light pillar at the guardian's fall site, counter-rotating inner fractured mandala ring alongside the shattering outer seal, and a radiant halo behind the floating campaign relic trophy. |

### Entry Point & Cache Busting (1 file)

| File | Summary of Changes |
|---|---|
| [`index.html`](../index.html) | Regenerated content hashes in the `<script type="importmap">` via `python3 tools/update-assets.py` (`npm run assets`) for all 24 modified `src/*.js` modules. |

---

## 4. Verification & QA Matrix

All automated, headless, online multiplayer, and real-browser Playwright verification suites passed with zero errors prior to release:

| Category | Command / Suite | Coverage & Result |
|---|---|---|
| **Asset Hashes** | `python3 tools/update-assets.py` (`npm run assets`) | **PASS** — `index.html` import map hashes refreshed cleanly for all 24 modified `src/*.js` files. |
| **Static Integrity** | `node tools/check.mjs` | **PASS** — 188/188 source files parsed, 0 stray chars, data contract & sprite registry valid. |
| **Expedition & Release Surfaces** | `test:expedition` (7 suites incl. `node tools/release-surfaces-test.mjs`) | **PASS** — 361 local paths & 116 module versions verified; zero broken links or manifest drift. |
| **Pesilat Suite** | `test:pesilat` (5 suites) | **PASS** — Selection, combat, 8 fresh campaigns, rhythm HUD, 15 VFX states / 450 draw passes. |
| **Nusantara Suite** | `test:nusantara` (5 suites) | **PASS** — Field guide, 12 encounters, 104 practice matchups, 6 boss relics, 36 wilds sounds. |
| **Guardians Suite** | `test:guardians` (15 suites) | **PASS** — 24 boss moves / 11,520 warning samples / 560 walkable escapes, 48 live victories + 6 idle defeats + 4 Six Guardians runs, 400 spacious floors, 800 hero poses, 24 fire envelopes. |
| **Upgrades & Generation** | `node tools/upgrade-test.mjs`, `node tools/verify_gen.mjs 400` | **PASS** — 400/400 valid floors generated in 146ms. |
| **Headless & Gameplay Bots** | `headless.mjs`, `clicks.mjs`, `autopilot.mjs 3`, `render_check.mjs` | **PASS** — All scenes & classes (600 frames depth 1), all hub/dungeon clicks landed, 3 autopilot runs (best depth 5, 11 kills), all 6 scenes rendered cleanly (game lit=293,942, 948 colours). |
| **Online Hardcore Server** | `test:online` (5 suites: `server/test.mjs`, `wire-test.mjs`, `wire-wait-test.mjs`, `quiet-test.mjs`, `online-transport-test.mjs`) | **PASS** — Authoritative server simulation, persistence, wire protocol, and transport checks green. |
| **Playwright Chrome Browser** | `test:browser` (10 suites against `python3 tools/serve.py 8931`) | **PASS** — `guardian-browser.cjs` (WebGL, Canvas 2D & Reduced Motion: 24 moves / 72 stages each, 0 save mutations, 0 asset failures), `guardian-run-browser.cjs`, `landscape-browser.cjs`, `pesilat-release.cjs`, `journey-browser.cjs`, `inventory-browser.cjs` (1280×720 & 568×320), `skill-surfaces-browser.cjs`, `hero-cast-art-browser.cjs`, `forest-cast-browser.cjs`, `class-cast-browser.cjs`. |

### Visual Inspection Summary (1280×720, WebGL & Canvas 2D)
- **Zero runtime/page errors**, zero UI clipping, and zero broken sprites across both WebGL and Canvas 2D.
- **Dungeon scenes** display hotter incandescent torchlight, grounded two-tier AO shadows, counter-rotating dual-ring item seals, beveled HUD metalwork, and luminous vital-orb meniscus shimmer.
- **Boss courts** are visibly larger and grander (`23×23` campaign courts) with carved bastion alcoves, glowing dual-ring ritual seals, richer atmospheric fog, engraved telegraph lanes, and the sculpted Kadhaton boss bar with jeweled phase dividers.
