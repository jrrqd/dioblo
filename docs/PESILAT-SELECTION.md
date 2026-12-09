# Choosing a hero

Select Satria, Pemburu, Dukun or Pesilat. Both gender options use the same class attributes and skills. Changing either option chooses a suitable suggested name until the player enters a custom name. The name editor accepts Enter to commit and Escape to cancel. Starting over requires an explicit second confirmation. Back is selected when the prompt opens.

## Selection controls

| Input | Class and options | Start or return |
| --- | --- | --- |
| Touch or mouse | Choose a portrait, gender or name field directly | Choose Descend or Back |
| Keyboard | Left and Right change the current option. Up, Down and Tab move between rows | Enter confirms. Escape returns |
| Standard controller | D-pad or left stick moves through the rows. LB and RB cycle classes, Y changes gender, X generates a name | A confirms, B returns, Start opens the new-run prompt |

A saved character without a gender opens with the male presentation. Browsing the gallery leaves that character and the saved campaign unchanged.

## Iteration log

1. Replaced the three-card layout with four vertical paintings, a separate stats column and a fixed action row. Each class has an engraved mark and a distinct accent. Neither overlays its portrait's face.
2. Added gender selection, per-gender suggested names and a native name editor. Pointer, keyboard and controller share one scene state. Directional navigation cannot simultaneously approve a replacement.
3. Refined the landscape layout at 844 × 390 and 568 × 320. The action and gender controls measure 55 and 45 CSS pixels tall respectively. Emphasized the chosen portrait with a slight lift, tinted light at its base and subtle moving sparks. Reduced-motion and low-quality settings disable the movement.
4. Cached the settled scene at the current canvas backing resolution. Selection, text, language, focus, hover, asset completion, render settings and resize invalidate it. Once settled, normal frames draw one cached bitmap and fifteen tiny sparks. Disposal releases the backing canvas.
5. Reviewed both woodcut galleries at 1384 × 725 and in phone-sized BrowserOS frames. All eight faces are visible and their sample hashes differ. Checked Indonesian and English, edited and cancelled names, backed out of a replacement and rotated two selected female Pesilat characters to portrait and back without losing state.

## Verification

Run `node tools/pesilat-selection-test.mjs` and `node tools/headless.mjs` from the game directory. The selection test exercises all eight characters in normal and boosted modes, controller navigation, replacement safety, unversioned saves and cache invalidation.

Open a local `?shot=1&scene=classSelect&frames=70` capture. In the browser console run `await (await import('./tools/pesilat-selection-browser.mjs')).verifyHeroChooser({language:'en'})`. It uses real browser pointer and keyboard events and confirms the saved campaign remains unchanged. It leaves female Pesilat selected for visual inspection.

These checks used a desktop browser, mobile-sized viewports and a simulated standard controller. A physical phone keyboard, controller and GPU frame times were not measured.

## Current portrait gallery

Four paired paintings provide eight class portraits. Each square WebP places the male hero on the left and the female hero on the right. The renderer isolates each half and anchors vertical crops near the eyes. A lighter overlay keeps the unselected heroes legible on small screens. Confirming a character starts loading the selected movement animation during the transition to the Kraton.

![Four male class portraits](shots/epic-heroes-selection.jpg)

![Four female class portraits](shots/epic-heroines-selection.jpg)

## Earlier woodcut review

![Earlier woodcut gallery of the four male heroes](shots/codex-warriors-selection.jpg)

![Earlier woodcut gallery of the four female heroes](shots/codex-heroines-selection.jpg)
