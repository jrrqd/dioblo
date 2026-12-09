# Primbon material

Generated with the built-in imagegen tool. Runtime asset: `assets/ui/primbon-daluang-v1.webp` (WebP quality 85). Original retained in Codex generated images. Layout and animated sprite sheets are unchanged; the book uses sepia ink compositing and feathered illustration edges.

## Generation prompt

Use case: stylized-concept. Asset type: production UI background texture for an ancient Javanese primbon manuscript. Flat orthographic scan of one blank old handmade daluang bark-paper sheet filling entire landscape 3:2 image. Authentic warm muted ochre tan, irregular visible long plant fibers, subtle mottled pulp, scattered tiny dark foxing spots, old moisture tide marks especially along edges, rubbed corners, soft creases and small abrasions, soot-darkened worn perimeter. Tactile centuries-old archive paper, considerably aged not clean. Central 75 percent remains light enough for dark readable text, with fine grain and sparse marks; darker irregular water damage concentrated at margins. No book object, no perspective, no shadow outside sheet, no gutter, no writing, no letters, no symbols, no illustrations, no border ornament, no watermark. Full bleed paper texture, subdued natural material photography, no glossy finish.

## Nusantara expansion · December 2026

The expansion uses four new transparent character sheets generated for Dioblo with OpenAI ImageGen. Each contains three creatures in four painted poses. The WebP files are in `assets/painted/nusantara-0.webp` through `nusantara-3.webp`. The source rectangles and display anchors live in `src/nusantara-art.js`. The portraits share their artwork with the combat actors.

`realms.webp` contains four original environment studies. `relics.webp` supplies their architecture and plants. Both were generated for the game using ImageGen. The illustration of each figure is a game interpretation. The regional bibliography and adaptation notes are in [the field guide](bestiary.md).

The gallery images in `assets/gallery` are browser captures of the field guide and practice arenas. The short preview cuts between four scripted sparring sessions. Its soundtrack was mixed separately from the game's synthesized music and creature calls.

## Enam Penjaga · December 2026

The new painted atlases use original ImageGen artwork. The motion and hero metadata tables describe frame bounds and foot anchors. Each of the 26 creatures has 16 base poses. The six guardians also have four dedicated poses for each of their four attacks, adding 96 ritual frames. Sorcery uses a separate 96-frame set. The three hero classes share the same eight-direction convention and use 225 paintings across travel, battle and evade sheets.

The six courts have individual panoramas, stone reliefs, braziers and guardian statues. Windups, releases and dashes affect the WebGL fire and its light. Canvas keeps the same encounter geometry and timing. The reward sheets contain 25 equipment cells and 16 treasure cells, including the six guardian relics. Older saves retain their original item identifiers.

The Enam Penjaga reel shows six in-engine move drills with simulated player input. Each clip uses the corresponding in-game music and effects captured on the simulation clock. The timed challenge uses full duels, so its attacks and phase progression differ from these drills.
