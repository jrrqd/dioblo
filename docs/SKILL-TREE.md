# Hero skill trees

Open **Skill tree** or **Pohon Jurus** in the Kraton or a dungeon. Single-player pauses while you plan. **Online combat continues.** You can spend points at the entrance without losing its protection.

| Input | Open | Inspect | Learn | Close |
| --- | --- | --- | --- | --- |
| Touch or mouse | Select the class emblem under the HUD tools | Select a numbered tier | Select Learn | Select Close |
| Keyboard | T | Arrow keys | Enter to focus Learn, then Enter to confirm | Esc or T |
| Controller | Press the left stick (L3) | D-pad or left stick | A to focus Learn, then A to confirm | B or L3 |

Each hero earns a point at levels **2, 3, 5, 7, 10 and 14**. Existing heroes receive credit for levels already earned. Spend the six points across three paths, in order from I to III within each path. A higher tier replaces the previous effect. Choices stay with that hero until death, including across floor changes and reconnects. The Kitab still handles individual techniques and their ranks.

## What each path does

The first path adds a second strike to successful skills. Its damage scales with the hero's average attack before enemy defenses. Each target can be hit once per extra strike.

| Class | Path | Targeting | Targets I / II / III | Damage per target I / II / III |
| --- | --- | --- | --- | --- |
| Satria | Sunsteel | Sweeps nearby enemies | 1 / 2 / 4 | 45% / 70% / 105% |
| Pemburu | Thorn Volley | Fires forward along the hero's aim | 1 / 2 / 3 | 40% / 55% / 80% |
| Dukun | Wandering Souls | Jumps from one enemy to the next | 1 / 2 / 4 | 35% / 55% / 75% |
| Pesilat | Thunder Quake | Shakes the ground around the hero | 1 / 3 / 6 | 40% / 55% / 70% |

The middle path restores **2%, 4% or 7%** of maximum Health on a cast if a living enemy is visible within four tiles after the base skill resolves. Walls, intact obstacles and Kumbookarno's seal block both healing and the extra strikes.

The bottom path removes **0.25, 0.55 or 1 second** from all running skill cooldowns when a dash begins. Dash before casting and the newly cast skill still takes its full recovery time.

At tier III the class guardian appears when the effect triggers. Select any third tier for a preview before committing a point. For a close-range build, master both the attack and healing paths. For frequent spell use, trade one of those paths for faster recovery.

## Verification

- Run `node tools/skill-tree-test.mjs` to check all four classes, progression limits, targeting, timing, campaign saves, room restores and permanent death.
- With the static client running, set `BASE_URL` to its root URL and run `node tools/skill-tree-browser.cjs` using Playwright and Chrome. It starts a temporary local realm for online checks. Set `QA_OUT` to an existing directory for optional screenshots.
- The server validates the requested node against the hero's current level and build. Repeated requests for the same node cannot purchase the next tier. Spell unlocks, spending, damage and cooldowns stay on the server.
