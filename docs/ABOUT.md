# About DIOBLO — Loka Kadhaton

> Beneath the Kraton, sacred heirlooms guard the boundary between humans and spirits. Something has poisoned their power.

![The corrupted pusaka](../assets/cinematic/02-pusaka.webp)
*Artwork from the game's cinematic introduction.*

## A familiar genre, a different haunted world

DIOBLO brings the immediacy of an isometric action RPG into a world inspired by Javanese and wider Indonesian folklore. Its identity comes from the contrast between warm torchlight and cold stone, human ritual and supernatural danger, sacred heirlooms and corruption.

You choose a Satria, Pemburu, Dukun, or Pesilat, prepare in the Kraton, and descend into generated dungeon floors. Combat, equipment, and learned skills shape each attempt. Death ends a run; the Kraton records its legacy through Cakra.

## Heroes in motion

All four classes have male and female appearances. Each has its own painted travel, battle, casting and evasion poses. Watch how Dukun releases a spirit projectile or follow the four sockets on Pesilat’s rhythm meter. [Cinematic heroes and combat HUD](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/cinematic-heroes-hud.mp4) · [Two Pesilat duels](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/pesilat-duels.mp4)

## Explore, prepare, descend

![The Kraton in the November 2026 build](shots/current/hub_satria.webp)

The hub offers a pause between dangerous expeditions. Consult its inhabitants, manage your equipment, learn skills, and read the stories of the creatures you encounter. Gema presents those stories as a primbon: a weathered book with animated creature studies and English/Indonesian text.

![Dungeon exploration in the November 2026 build](shots/current/game1.webp)

Dungeon rooms connect through branching, three-tile-wide corridors. Treasure rooms offer wearable equipment and favor empty slots. A Tirta spring in a shrine room can restore 30% of maximum health and Spirit once on that floor. Open the bag to inspect equipment, active sets and the costs of the five class skills. [Equipment and ground loot](PASS-REWARDS.md) · [Expedition inventory and skillbook](PASS-INTERFACE.md)

In a named guardian drill, jade footprints guide the hero out of a marked attack when there is time to reach safety. The boss panel shows when the hero has cleared the threat and how long the guardian remains open to a counterattack. [Guardian footwork and ranged combat](PASS-COMBAT.md)

## A painted opening

![A lone hero at the threshold](../assets/cinematic/04-pahlawan.webp)

A 35-second introduction establishes the corrupted pusaka and a lone hero answering its call through five original paintings. Indonesian narration accompanies either English or Indonesian subtitles. The sequence can be skipped or replayed from the title screen.

The opening language tablet and character selection share an aged bronze finish and a kayon crest. On the chooser, the crest marks the active portrait.

![Opening language tablet](shots/kraton-language-gate.jpg)

![Four playable classes with Pesilat selected](shots/kraton-class-chooser.jpg)

## Built for the browser

DIOBLO renders the Kraton and its dungeons in WebGL with a Canvas 2D fallback. Both renderers use the same hero artwork and combat HUD. JavaScript ES modules drive procedural generation and browser saves. It combines painted assets with code-driven animation, lighting, and effects. Reduced-motion and lightweight-graphics settings help adapt the experience to different players and devices.

## Play and contribute

[Open the current browser build](https://radr.nxtdev.xyz/gameradr/dioblo/). For local setup, controls, verification commands, and asset restrictions, read the [README](../README.md).

When reporting a bug, include the browser/device, floor depth, selected class, steps to reproduce, and a screenshot if possible. Avoid including private browser data or credentials.

DIOBLO is a noncommercial prototype. The environment screenshots show the November 2026 build. The linked recordings show the Pesilat release and the cinematic hero update.
