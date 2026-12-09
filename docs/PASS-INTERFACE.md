# Expedition inventory, skillbook and settings

9 December 2026 · Dioblo 1.5

Open the bag during a dungeon run to inspect carried loot, worn equipment and all five class skills. The game pauses while the bag is open. Its header keeps the coin count, compartment selectors and Close button visible while the contents scroll.

![Inventory, hunter skillbook and sound settings in a 568 × 320 landscape viewport](shots/expedition-menus.webp)

## Equipment decisions

- Carried items show their painted icon, rarity, slot, level, currently worn counterpart and the signed changes produced by equipping them. The comparison uses the running character's stat calculation. It includes changes to attributes such as elemental damage, projectile count, resistance, cooldown, movement speed and discovery. Movement speed is expressed relative to the class's starting speed. A neutral result has its own label.
- The Equipped compartment shows the result of removing a piece. Move to bag uses the existing 20-item limit. A full bag disables the action and its handler rechecks capacity before transferring anything. A successful swap or removal refreshes the player and persists equipment and bag contents together. Item names identify individual actions to assistive technology.
- The equipped view shows active set names, piece counts and the earned effects in the selected language. A class-specific restriction is visible on gear the player cannot use.
- One scrollable region keeps the bag latch reachable on short landscape screens. The two-column layout retains exact item comparisons and actions. Amber, blue and warm red edge treatments echo item rarity, with the rarity name also written on the card.

## Skillbook decisions

- The five inspectors use the same painted medallion positions as the mobile hotbar. Selecting an inspector displays the skill description in the current language and keeps combat paused. Its binding follows touch, keyboard or standard controller input.
- The book displays the actual rank, or the Kitab learning requirement. An unlearned skill previews its first rank. The cost and cooldown use the same method as a real cast so equipment effects, rank and run legacies feed both displays.
- Learning and spending points stay at Kitab. Inspecting a skill cannot spend Spirit, buy a rank or release an attack. The selected skill remains available when the player revisits the compartment.

## Controls and presentation decisions

- The bag and settings share the Kraton's existing bronze material and painted hardware. No new runtime texture is required for their panels.
- Settings groups audio controls alongside display and language choices. Native sliders support keyboard steps and announce percentages. Toggles show their state in text, color and the accessible pressed property. Changing a preference preserves focus.
- Inventory, settings, inheritance and death dialogs contain keyboard Tab navigation. Escape closes the bag or settings. The game receives no combat keystrokes while a dialog control has focus. Closing a dialog returns focus to its opening control when it remains visible. The grimoire keeps its specialized keyboard index.
- The spring uses the existing interaction button. A recoverable item takes priority if both affordances are in range. The button shows the current keyboard or controller shortcut and a shorter caption on touch. The map button exposes a localized route description while the map is open.
- The modal begins hidden and the artwork notice stays hidden during the idle loading phase. This lets the startup screen render without an empty inventory triggering a world texture request.

## Verification

The regression below runs a synthetic character in Chromium and leaves the campaign save untouched. It checks desktop at 1280 × 720 and touch emulation at 568 × 320.

```sh
BASE_URL=http://127.0.0.1:8931/ node tools/inventory-browser.cjs
```

The browser run verifies keyboard focus entry, wrapping and return, a scrollable bag with a stationary header, class restrictions, gear comparisons, the two-piece active set, capacity-limited transfers, the skillbook's rank and cooldown, actual Kawanan Kera summoning, language changes, saved slider values and the pickup/spring priority. It also checks that the map clears its route description on close. The related Node regressions cover all six boss relics, recoverable drops, audio controls and Pesilat combat.

The phone measurements use browser emulation. Assistive labels and focus behavior were inspected programmatically; a physical screen reader and physical phone were not used for this pass.

Four integration browser suites also passed on the local release server:

| Suite | Observed result |
| --- | --- |
| `landscape-browser.cjs` | Portrait overlay held through Escape, boss simulation and audio paused, repeat rotations resumed play, and one Peta button opened and closed the map on touch. |
| `guardian-run-browser.cjs` | The Six Guardians book fit 16 layout combinations. Touch launch, return to the book and campaign storage isolation passed. |
| `pesilat-release.cjs` | Eight hero appearances rendered in the hub and dungeon. Six guardian handovers, legacy migration, gallery access and isolated captures passed. |
| `portrait-gallery-browser.cjs` | Eight portrait controls and keyboard focus return passed at 1280 × 720, 667 × 375 and 390 × 844. |

## Spell artwork consistency

The class chooser, Kitab trainer, combat HUD, touch controls, spellbook and public portrait gallery use the same skill-to-art mapping. `tools/skill-surfaces-browser.cjs` passed 140 browser checks across the four classes, including the fifth Pemburu skill, Kawanan Kera. The checks compare the rendered image and atlas coordinates for each skill.

## Satria and Dukun combat artwork

Each class has a transparent four-frame strip for its primary and each of its five active spells. The Satria's warm metal, wind and blood effects follow the blade sweep, dash distance and live ward. Dukun fire spreads within the attack cone. Spirit knots appear on the actual chained or rooted enemies, and the mud pool, homing spirit and Penanggalan carry their artwork as they move or expire.

The class sheets are rebuilt with `python3 tools/pack-hero-casts.py` from the game's painted sorcery masters. The game loads the current class's sheet on dungeon entry. Canvas and WebGL project the same world coordinates and composite the same animation frames. Reduced motion uses one still frame and omits the traveling secondary marks. The focused browser test is `tools/hero-cast-art-browser.cjs`.

## Kraton attendants

Approaching within the existing 1.9-tile interaction range reveals the nearest attendant’s name above their head. Leaving range clears the label and the named interaction prompt. Clicking a visible attendant still opens their station.

The six attendants use staggered 16-frame idle loops built from the original NPC paintings. Feet stay planted while breathing, head movement and gestures animate the figure and its props. Reduced motion holds the resting pose. Both renderers sample the same frames. Run `tools/lobby-idles-browser.cjs` with the game server and Playwright to check both paths.

Each station has its own character painting. Kiai carries a staff, Lumbung carries a woven rice basket and lantern, Kitab reads a palm-leaf manuscript, and the gate guard bears a spear and shield. Gema holds a wayang puppet while Meditasi sits cross-legged with prayer beads. The small resting atlas and animated frames use the same six paintings.

![Six Kraton attendants in station order](../assets/painted/kraton-attendants.webp)

The attendants now perform separate 24-frame actions. Kiai bows over his staff and lifts his beads, Lumbung hoists her rice pannier, Kitab turns a manuscript leaf across its binding, the gate guard plants his spear and braces his shield, Gema articulates the wayang around her grip, and Meditasi counts prayer beads. Each cycle has its own tempo. The standing figures share an eye-to-ground reference, and the seated ascetic retains adult proportions. Both renderers use the same capped depth adjustment (up to 12% in either direction) around the camera centre.

![Six attendant actions shown at a common preview tempo](shots/kraton-role-actions.webp)

Attendants acknowledge the hero on entering the 1.9-tile interaction range. Kitab lowers the book and lifts her gaze; Gema aims her puppet toward the hero. Kiai bows, Lumbung raises the lantern, the gate guard braces, and Meditasi raises clasped hands. Moving across an attendant changes the greeting direction. Beyond 2.15 tiles each eases back into their own idle. Reduced motion uses steady greeting and resting poses.
