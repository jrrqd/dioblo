# DIOBLO — Phase 2 Visual Integration Contract

Branch: `feature/phase2-visuals` · Base: `origin/main` (`5b5242a`)
Coordinates cleanly with `docs/PHASE2-GAMEPLAY-CONTRACT.md` (`feature/phase2-gameplay`).

## 1. Visual Event Adapter (`src/visual-events.js`)

`attachVisualEventAdapter(game)` subscribes to `game.onGameplayEvent` (wired in `src/scenes/game.js`) without mutating any gameplay formula, HP, damage, loot probability, or multiplayer state.

Consumed gameplay events:
- `legendary.naga_serpent` -> molten amber/core flame wake + `leg_naga` audio cue
- `legendary.guntur_chain` & `combat.chain_lightning` -> cyan-white lightning discharge ring + `leg_guntur` audio cue
- `legendary.purwo_split` -> emerald split impact burst + `leg_purwo` audio cue
- `legendary.kidul_wave` -> translucent teal tidal crest wake + jade ripple ring + `leg_kidul` audio cue
- `legendary.garuda_reflect` -> golden Aegis ring + metallic spark burst + `leg_garuda` audio cue
- `synergy.trigger` -> dual-element synergy shockwave ring + `synergy` audio cue
- `combat.stagger` -> material-specific impact (`stone` for elites, `bone` for regulars) + recoil flash
- `enemy.elite_fury` -> crimson aura ring + rising flare + `elite_fury` cue
- `trial.legendary_granted` -> golden relic rise pillar + `leg_discovery` gamelan chime
- `trial.blessing_picked` -> golden rise aura + `blessing_pick` bronze chime

### RC1 coverage

The integrated adapter also handles every `blessing.*` trigger, chain lightning, objective claims and both outcomes in [the gameplay contract](PHASE2-GAMEPLAY-CONTRACT.md). The adapter owns generic bursts and uses the SFX mixer. Gameplay retains target-specific bolts, projectiles and damage. Event listeners must avoid dispatching a second damage effect. Passive stat bonuses use card descriptions and existing stat or hit feedback.

Run `node tools/rc-browser.cjs` with a local `BASE_URL`. The test discovers emitted literal event types and checks Web Audio connections and VFX requests. This supplements the original ten mocked fixtures. Perceptual quality, cue audibility under load and overlay visibility still require playtesting.

## 2. Five Legendary Pusaka Art Keys (`src/held-gear.js`)

`held-gear.js` accepts **either** `item.trialRelic` or `item.legendary` so both Phase 1 trial relics and Phase 2 legendary drops render with bespoke silhouettes in 8 directions and in the rotatable wardrobe:
- `keris_naga_sasra` / `naga` (golden 7-luk serpentine blade, ember veins, Naga hilt)
- `tombak_guntur` / `guntur` (bronze-gold winged spear, arcing blue-white shaft filaments)
- `busur_alas_purwo` / `purwo` (twisting banyan-root bow, emerald spirit knots & drawn arrow)
- `tongkat_nyai_roro_kidul` / `kidul` (oceanic gold-wave staff, luminous jade-turquoise pearl orb)
- `tameng_garuda` / `garuda` (layered golden Garuda wings, ivory feather highlights, solar boss)

Pesilat remains strictly unarmed (`loadout()` returns `[]` for `cls === 'pesilat'`).

## 3. Bespoke Blessing & UI Emblems (`src/legendary-art.js`)

- `applyEmblem(node, id)` / `emblemDataUri(id)` provides cached, handcrafted octagonal bronze-framed SVG medallions for 52+ blessing, route, event, and legendary IDs.
- Uji Pusaka cards (`src/trial-view.js`, `interface.css`) use `data-rarity="biru|kuning|merah"` for weathered bronze/gold/crimson framing and responsive mobile landscape layouts (`667x320` to `1920x1080`).

## 4. Material-Specific VFX & Procedural Audio

- `emitMaterialImpact(game, x, y, material, opts)` supports `flesh`, `bone`, `metal`, `wood`, `stone`, and `water`.
- `playLayeredCue(game, cueId, worldX)` (`src/audio-polish.js`) synthesizes throttled, spatially panned Web Audio cues with zero external audio files.
