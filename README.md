<div align="center">

# DIOBLO
### Loka Kadhaton
**A dark-fantasy action RPG rooted in Javanese mythology.**

Descend beneath the Kraton. Uncover corrupted heirlooms. Face the spirits that should have stayed buried.

[Play the browser build](https://radr.nxtdev.xyz/gameradr/dioblo/) · [About the game](docs/ABOUT.md) · [Development notes](docs/DESIGN.md)

</div>

![DIOBLO — the Kraton at midnight](assets/cinematic/01-kraton.webp)
*Original cinematic artwork. In-game screenshots appear below.*

## Enter Loka Kadhaton

DIOBLO is a browser-based, isometric action RPG with procedurally generated dungeons, loot, character builds, and permadeath. Its world draws on Indonesian folklore: haunted corridors, sacred pusaka, ritual offerings, and spirits such as Pocong, Genderuwo, and Penanggalan.

The Kraton is your refuge between descents. Prepare your character, learn skills, seek blessings, and consult Gema's ancient-looking primbon before returning to the darkness.

## Three paths into the dark

| Class | Identity |
|---|---|
| **Satria** | A warrior who meets danger at close range. |
| **Pemburu** | A hunter built around ranged combat and movement. |
| **Dukun** | A practitioner of spirit arts and supernatural abilities. |

## Features

- **Procedural exploration:** connected rooms, three-tile-wide corridors, and multiple dungeon biomes.
- **Action combat:** attacks, dashes, skills, area effects, dynamic lighting, and impact animation.
- **Character progression:** equipment, loot, learned skills, and build choices.
- **A living bestiary:** fourteen folklore-inspired creatures, animated previews, and bilingual lore in a weathered primbon interface.
- **A cinematic opening:** five painted scenes, Indonesian narration, English/Indonesian subtitles, skip, and replay.
- **Indonesian-inspired HUD:** reactive health and spirit vessels with traditional ornamentation.
- **Accessibility options:** reduced motion, lightweight graphics, sound controls, and English/Indonesian UI.
- **Local saves:** progress is stored in the browser. Clearing site data removes those saves.

## Screenshot gallery

These screenshots document an earlier playable build; the current browser build includes the newer painted artwork, primbon UI, and wider dungeon corridors.

| Dungeon exploration | The Kraton hub |
|---|---|
| ![Dungeon combat screenshot](docs/shots/game1.png) | ![Kraton hub screenshot](docs/shots/hub_satria.png) |
| **Character selection** | **Spirit arts in the dungeon** |
| ![Character selection screenshot](docs/shots/classselect.png) | ![Dukun dungeon screenshot](docs/shots/game8.png) |

## Controls

| Action | Keyboard / mouse |
|---|---|
| Move | WASD |
| Attack | J, Space, or mouse |
| Dash | Shift |
| Skills | Z, X, C, V, B |
| Inventory | I |
| Map | M |
| Interact / recover dropped items | F |
| Menu / close | Esc |

Touch controls are available on supported devices; landscape orientation is recommended.

## Run locally

Requires Python 3 for the local server. Node.js is used for checks and test tools; the game itself uses browser ES modules and Canvas 2D.

```sh
git clone https://github.com/jrrqd/dioblo.git
cd dioblo
python3 tools/serve.py 8767
```

Open **http://localhost:8767**. No application build step is required.

```sh
node tools/check.mjs
node tools/verify_gen.mjs 400
node tools/spacious-dungeon-test.mjs
node tools/headless.mjs
node tools/localization-vfx-test.mjs
node tools/intro-test.mjs
```

## Project structure

```text
src/       Game systems, scenes, rendering, localization, and data
assets/    Runtime artwork, sprites, and narration
tools/    Validation, local server, and development utilities
docs/     Design notes, screenshots, and asset provenance
```

## Status and asset use

This is an actively developed **noncommercial prototype**, not a finished commercial release. Folklore is adapted for a fictional game world rather than presented as an authoritative cultural reference.

Narration was generated with **ElevenLabs**, using the **Pak Imam — Calm** voice and **Eleven v4**, under the Free plan for noncommercial testing. See [narration provenance and restrictions](docs/CINEMATIC-AUDIO.md). Source code is licensed under the [MIT license](LICENSE). The MIT license does not cover files under `assets/`; artwork and audio have separate restrictions described in [assets/LICENSE.md](assets/LICENSE.md).

See [cinematic art](docs/CINEMATIC-ART.md) and [primbon texture provenance](docs/PRIMBON-ART.md).
