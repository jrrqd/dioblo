# DIOBLO — Phase 2 Gameplay Balancing & Verification Report

Date: 2026-12-31 · Branch: `feature/phase2-gameplay` · Base: `origin/main` (`5b5242a`)

> **Measurement Disclaimer:** All numbers below come from deterministic headless simulations (`tools/phase2-balance-sim.mjs`) and automated regression suites. Automated bots navigate directly to objectives without reading cards or exploring, so bot run duration (~50–68s) does **not** measure human session duration (target 10–15 min) or human retention. Human playtesting (Roadmap `S4`) is still required to validate fun, pacing, and replayability.

## 1. 100-Seed Procedural & Economy Audit (`node tools/phase2-balance-sim.mjs`)

- **Dungeon Generation Integrity:** `100 / 100` seeds passed `validateFloor()` with zero connectivity or spawn defects.
- **Blessing Variety Across 100 Seeds:** `46` distinct blessings offered across all 9 categories:
  - `class`: 100 · `offensive`: 40 · `defensive`: 39 · `elemental`: 33 · `resource`: 29 · `mobility`: 25 · `cursed`: 12 · `summoning`: 12 · `legendary`: 10
- **Stage 1 Procedural Objective Distribution (100 seeds):**
  - `hunt`: 28 · `treasure_ward`: 27 · `elite_duel`: 26 · `shrine_purge`: 19
- **500-Drop Rarity Curve (floors 1–5):**
  - `putih`: 225 (45.0%) · `biru`: 216 (43.2%) · `kuning`: 46 (9.2%) · `merah`: 13 (2.6%)

## 2. 12-Build Archetype Simulation (4 Classes × 3 Builds × 3 Routes)

| Class | Build Archetype | Route | Max Depth | Kills | Gold | Active Synergies | Sim Time | Outcome |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Satria | `pyro_vanguard` | `safe` | 5 | 33 | 990 | 0 | 68s | VICTORY |
| Satria | `iron_retaliator` | `wild` | 5 | 29 | 324 | 1 | 54s | VICTORY |
| Satria | `berserker_exec` | `gauntlet` | 5 | 19 | 370 | 1 | 57s | VICTORY |
| Pemburu | `venom_volley` | `safe` | 5 | 33 | 292 | 1 | 56s | VICTORY |
| Pemburu | `beastmaster` | `wild` | 5 | 41 | 743 | 1 | 55s | VICTORY |
| Pemburu | `storm_ricochet` | `gauntlet` | 5 | 37 | 1088 | 1 | 49s | VICTORY |
| Dukun | `tempest_weaver` | `safe` | 5 | 32 | 339 | 0 | 54s | VICTORY |
| Dukun | `soul_necromancer` | `wild` | 5 | 51 | 771 | 0 | 57s | VICTORY |
| Dukun | `cursed_leech` | `gauntlet` | 4 | 20 | 275 | 0 | 37s | DEFEAT |
| Pesilat | `thunder_cadence` | `safe` | 5 | 24 | 650 | 1 | 65s | VICTORY |
| Pesilat | `shadow_dancer` | `wild` | 5 | 28 | 780 | 1 | 66s | VICTORY |
| Pesilat | `iron_counter` | `gauntlet` | 5 | 19 | 382 | 0 | 55s | VICTORY |

**Aggregate:** `11 / 12` bot victories · Avg kills `30.5` · Avg gold `583.7` · Avg bot sim time `56.1s`.
Notably, `dukun / cursed_leech` on the high-risk `gauntlet` route died on Floor 4 (Forbidden Forest +25% damage taken + Bloodlust Curse risk), confirming that high-risk paths carry genuine failure tension.

## 3. Known Limitations & Remaining Work

1. **Human Pacing & Session Length (`S4`):** Current Uji Pusaka uses 3 playable stages (depths 1 -> 2/4 -> 5) to remain 100% compatible with existing automated tests. Extending human runs to 10–15 minutes may require enabling a 5-stage expedition selector in UI once `S4` human playtest timings are measured.
2. **UI Selection Screen for Lv.15/Lv.25 Campaign Milestones:** `src/progression.js` implements the full Lv.60 data model, stat application, and safe v1 save migration (`chooseSpecialization`, `chooseMutation`, `ensureProgression`), while the dedicated Kraton/HUD picker UI should be coordinated with the Neon UI team using `docs/PHASE2-GAMEPLAY-CONTRACT.md`.
3. **Custom Visual Sprites for 3 New Legendaries:** `Keris Naga Sasra` and `Tameng Garuda` already have bespoke painted art in `src/held-gear.js`; `Tombak Guntur`, `Busur Alas Purwo`, and `Tongkat Nyai Roro Kidul` render cleanly via their base weapon poses + rarity accents and emit dedicated `legendary.*` events for Neon's custom VFX pass.
4. **Loopback Socket Online Tests in Sandbox:** `server/wire-test.mjs`, `server/quiet-test.mjs`, and `tools/online-transport-test.mjs` passed cleanly; `server/test.mjs` and `server/wire-wait-test.mjs` bind loopback TCP sockets (`127.0.0.1`) and should be run outside sandboxed environments during final integration.

## 4. Recommended Human Playtest Checklist (`S4`)

- [ ] Test all 4 classes (Satria, Pemburu, Dukun, Pesilat) across at least 2 distinct builds each on desktop browser and mobile landscape / Android WebView.
- [ ] Verify whether players understand the Stage 1 objective card (`hunt` / `elite_duel` / `shrine_purge` / `treasure_ward`) and route risk-reward (`safe` vs `wild` vs `gauntlet`) without verbal coaching.
- [ ] Verify independent strafe-and-aim feel on Pemburu and Dukun with mouse, twin-stick touch, and gamepad.
- [ ] Verify `Keris Naga Sasra` 3rd-hit serpent, `Tombak Guntur` chain lightning, `Busur Alas Purwo` arrow split, `Tongkat Nyai Roro Kidul` tidal wave, and `Tameng Garuda` projectile reflection feel readable and exciting without overpowering normal loot.
- [ ] Verify mid-stage reload resumes cleanly at stage start without duplicating gold, potions, or objective rewards.
- [ ] Record real human time-to-first-choice, total run duration, death causes, and voluntary replay rate.
