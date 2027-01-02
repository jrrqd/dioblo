# DIOBLO · Loka Kadhaton

An isometric dark-fantasy action RPG set beneath a Javanese Kraton. Choose a Satria, Pemburu, Dukun or Pesilat, collect heirlooms and face the spirits guarding the lower courts.

[Play on RADR](https://radr.nxtdev.xyz/gameradr/dioblo/) · [Choose a character](https://radr.nxtdev.xyz/gameradr/dioblo/?scene=classSelect) · [About the game](docs/ABOUT.md) · [Roadmap dan pembagian kerja](docs/ROADMAP.md)

## U16 · Desktop and mobile web update

The [RADR web game](https://radr.nxtdev.xyz/gameradr/dioblo/) now uses the same potion artwork on desktop and mobile. The Kraton stations, inventory, skill tree, map, multiplayer party panel and Relic Trial results share a bronze and dark stone design. Equipped gear follows the hero across eight directions for all four classes.

- [Before and after on desktop](docs/u16/desktop.png) · [Mobile](docs/u16/mobile.png) · [Small phones](docs/u16/small.png)
- [UI audit, performance measurements and remaining device checks](docs/UI-HUD-AUDIT.md)
- For the full interactive comparison, open `docs/u16/index.html` in a local checkout. The gallery is excluded from the web game.

This release updates the web client only. The multiplayer service and the Android download below retain their existing versions.

## Relic Trial · Single-player prototype

Choose **Uji Pusaka / Relic Trial** on the title screen. Draft three blessings, break the seals by hunting marked enemies or clearing groups, choose shelter or wrath and face Buto Ijo. Your campaign hero stays separate. [Playtest guide and results](docs/UJI-PUSAKA.md).

## Kumbookarno and hero skill trees · 14 December 2026

From floor 3, an ordinary room may turn into a [sealed arena](docs/KUMBOOKARNO.md). When Kumbookarno crouches, dodge across his rolling path. When he raises both fists, get outside the circle. Strike during his recovery to deal 25% more damage. Each ruby heals him from 25% to 75% health and adds 25 percentage points to his damage bonus, up to +75%. In multiplayer, allies can enter to help.

Open **Pohon Jurus / Skill tree** with the HUD, **T** or **L3**. Each class has [three paths and six points](docs/SKILL-TREE.md). Finish a branch to call its class spirit. Online characters earn their points through play.

## Android · Single-player

[Download the Android preview APK](https://github.com/jrrqd/dioblo/releases/download/android-1.5.0-solo.2/dioblo-preview.apk) · [Checksum](https://github.com/jrrqd/dioblo/releases/download/android-1.5.0-solo.2/dioblo-preview.apk.sha256) · [Install and build instructions](android/README.md)

Install the small single-player APK, then tap Download on first launch for 67.7 MB of artwork and audio from RADR. Play offline in landscape after setup. This test build includes all four heroes, skill trees, the 27-entry Bestiary and Kumbookarno’s three healing rubies. Saves stay on the device. Firebase Analytics is off by default. You can opt in or out under Settings → Privacy. For multiplayer, use [the web game](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online).

## Kraton trails · 12 December 2026

Move and aim independently on touch screens and controllers. Open the map to hunt a marked enemy, find a healing spring or track a teammate. After a defeat, practise against the creature that ended your campaign or watch the survivors in an online room. [Controls, screenshots and performance checks](docs/KRATON-TRAILS.md)

## Online hardcore (beta)

Enter the public dungeon with up to eight heroes per room. See who is online, earn skills through combat and keep a surviving hero between visits. Death is permanent. The single-player campaign has its own save. [Join online hardcore](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online) · [Player and server guide](docs/ONLINE-MULTIPLAYER.md)

## Expedition update · 9 December 2026

**Break through.** Look for amber cracks in interior walls. Stray arrows and spells can shatter a partition or smash a pillar, urn, banner or loose stone. Close-range strikes work too. The first projectile stops on impact. Walk or fire through the breach once it opens. In multiplayer the whole party shares the damage, including players who rejoin the floor. Chests, structural walls, guardian arenas and practice rooms are protected.

**Watch the floor seals.** Ember vents, toxic spores and spirit lightning strike once every six seconds in both modes. The red ring fills over the last two seconds. Move outside the circle or time a dash as it closes. A direct hit costs about 14% of maximum health before defenses. The Kraton, practice and guardian floors are safe from these traps.

Follow the bronze route through the dungeon, find a Tirta spring, inspect equipment and spell costs in the bag, and practise dodging guardian attacks. The revised combat and reward rules, browser checks and deployment procedure are in the [expedition release notes](docs/EXPEDITION-RELEASE.md), and the lighting, combat VFX, HUD and boss-court overhaul is documented in the [AAA overhaul devlog](docs/DEVLOG-2026-12-09-AAA-OVERHAUL.md).

The current build uses the selected appearance for walking, combat and casting across eight heroes. Each hero has a separate five-stage spell animation. The bronze control medallions, carved stone skill panel and life and spirit orbs share the materials used throughout the Kraton.

![Selection portraits alongside the in-game walking, attack and casting poses](docs/shots/cinematic-motion-roster.jpg)

## Gameplay videos

- [Cinematic heroes and combat HUD · MP4](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/cinematic-heroes-hud.mp4) shows the four playable classes in motion and the new combat instruments.
- [Pesilat duels · MP4](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/pesilat-duels.mp4) follows both Pesilat appearances through fights against Buto Ijo and Rangda. The fourth hit in a successful chain restores Spirit.

## Bermain dalam bahasa Indonesia

Keempat kelas memiliki pilihan karakter pria dan wanita dengan kemampuan yang sama. Pesilat bertarung tanpa senjata. Sambungkan empat pukulan untuk memulihkan Roh, atau gunakan Cermin Batin untuk menangkis dan menyiapkan pukulan terakhir. Pegang perangkat layar sentuh dalam posisi mendatar. Tombol **Peta** ada di kiri atas.

Geser sisi kanan layar untuk membidik sambil menyerang. Di **Peta**, pilih **Buruan** untuk menerima misi atau **Tirta** untuk mencari mata air. Saat bermain daring, buka **Grup** lalu pilih **Lacak** untuk mengikuti rekan. Setelah gugur, pilih **Tonton grup** untuk menyaksikan rekan yang masih hidup.

Di **Primbon Roh → 6 Penjaga**, pilih satu kelas dan hadapi Buto Ijo, Sundel Bolong, Rangda, Bujang Ganong, Nyi Roro Kidul, lalu Batara Kala. Darah, Roh, dan obat pulih setelah setiap kemenangan. Sekali gugur, tantangan berakhir. Peramban menyimpan waktu terbaik setiap kelas beserta waktu tiap duel dalam satu tantangan yang tuntas. Pilih **Rekor lama** pada layar hasil untuk membandingkan catatan sebelumnya. Jika penyimpanan diblokir, rekor hanya berlaku selama sesi ini. Untuk melatih satu pola, buka catatan penjaga dan pilih **Pilih jurus → Latih jurus ini**. [Mainkan tantangan Enam Penjaga](https://radr.nxtdev.xyz/gameradr/dioblo/?rush=1)

Pelita bertambah terang setiap kali kamu mengalahkan musuh. Pada takaran kelima, pelita memulihkan 25% Roh maksimum dan mulai mengisi lagi. Tekan Shift atau ketuk Dash untuk melesat ke arah gerak terakhir, termasuk saat berdiri diam.

[Catatan iterasi](docs/PESILAT-ITERATIONS.md) · [Desain dan pengujian Pesilat](docs/PESILAT-COMBAT.md)

![DIOBLO — the Kraton at midnight](assets/cinematic/01-kraton.webp)
*Original cinematic artwork. In-game screenshots appear below.*

## Enter Loka Kadhaton

DIOBLO is a browser-based, isometric action RPG with procedurally generated dungeons, loot, character builds, and permadeath. Its world draws on Indonesian folklore: haunted corridors, sacred pusaka, ritual offerings, and spirits such as Pocong, Genderuwo, and Penanggalan.

Eight playable appearances share 800 painted poses across travel, battle, casting and evasion. A delayed spell’s casting pose follows its actual release. WebGL and Canvas use the same poses. The combat HUD shows health, Spirit, skill recovery and Pesilat’s four-beat rhythm. [Combat HUD details](docs/COMBAT-HUD.md)

The Kraton is your refuge between descents. Prepare your character, learn skills, seek blessings, and consult Gema's ancient-looking primbon before returning to the darkness.

## Four paths into the dark

| Class | Identity |
|---|---|
| **Satria** | A warrior who meets danger at close range. |
| **Pemburu** | A hunter built around ranged combat and movement. |
| **Dukun** | A practitioner of spirit arts and supernatural abilities. |
| **Pesilat** | An unarmed martial artist who chains four beats, guards, and calls a sky gong. |

## Features

- **Procedural exploration:** connected rooms, three-tile-wide corridors, and multiple dungeon biomes.
- **Action combat:** attacks, dashes, skills, area effects, dynamic lighting, and impact animation.
- **Character progression:** equipment, loot, learned skills, and build choices.
- **A living bestiary:** 27 entries including [Kumbookarno](https://radr.nxtdev.xyz/gameradr/dioblo/?primbon=kumbookarno), animated previews, and bilingual lore in a weathered primbon interface.
- **A cinematic opening:** a lone pahlawan answers the pusaka across five painted scenes, with Indonesian narration, English/Indonesian subtitles, skip, and replay.
- **Indonesian-inspired HUD:** reactive health and spirit vessels with traditional ornamentation.
- **Accessibility options:** reduced motion, lightweight graphics, sound controls, and English/Indonesian UI.
- **Single-player saves:** campaign progress lives in the browser. Online progress lives on RADR and your browser stores the credential to resume it.

## Screenshot gallery

Open [Primbon Roh](https://radr.nxtdev.xyz/gameradr/dioblo/?primbon=kuntilanak) from the title menu or visit Gema in the Kraton. Choose a class and select **Latih tanding** to practise any of the 26 fights. Practice uses temporary equipment and adjusted health and damage. It never awards loot or changes campaign progress.

| Buto Ijo · Belah Gunung | Sundel Bolong · Kebun Kamboja |
|---|---|
| ![Buto Ijo](assets/gallery/buto_ijo-fault.webp) | ![Sundel Bolong](assets/gallery/sundel_bolong-blossom.webp) |
| **Rangda · Mata Murka** | **Bujang Ganong · Tari Surya** |
| ![Rangda](assets/gallery/rangda-wrath.webp) | ![Bujang Ganong](assets/gallery/bujang_ganong-firewheel.webp) |
| **Nyi Roro Kidul · Takhta Samudra** | **Batara Kala · Gerhana Abadi** |
| ![Nyi Roro Kidul](assets/gallery/nyai_roro_kidul-breakers.webp) | ![Batara Kala](assets/gallery/batara_kala-eclipse.webp) |

The campaign adds Makam Jeruk Purut on floors 2–3, Hutan Larangan on 4–5, Kawah Bara on 8–9 and Pura Senja on 15. Defeat Buto Ijo on 5 or Rangda on 15 for a named relic. All six bosses have their own rewards. A full bag sends the relic to the stash.

[Read the folklore and adaptation notes](docs/bestiary.md). Run `npm run test:nusantara` to check the field guide, encounters, practice, rewards and audio.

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

On landscape touch screens, drag left to move and drag on open ground on the right to aim and attack. On a standard gamepad, move with the left stick, aim with the right and hold A to attack. Open the map with D-pad right, choose a route with left or right, and close it with A or B.

## Run locally

Requires Python 3 for the local server. Node.js runs the checks and development tools. The game uses browser ES modules, WebGL and a Canvas 2D fallback.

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
node tools/hero-motion-test.mjs
node tools/hero-cast-test.mjs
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


## Guardian development checks

Run `npm run assets` after changing a JavaScript module or the interface stylesheet. This refreshes the import map in `index.html`. Run `npm run verify` to exercise combat, progression, rendering and save isolation. The browser checks require Playwright and Chrome. With `python3 tools/serve.py 8931` running, use `npm run test:browser` for the 24 attacks and responsive challenge. Set `QA_OUT` to a temporary directory to retain frames. To capture six scripted move demonstrations, run `node tools/guardian-reel.cjs` with FFmpeg available. See [audio capture](tools/reel-audio.md) for the simulation clock.

For a continuous six-duel gameplay check, run `node tools/guardian-marathon.cjs` with the local server, Chrome, Playwright and FFmpeg available. The automated Satria uses movement, attacks, a skill and potions. It never changes boss health directly. The result page shows in-game battle time, while the video includes transitions and victory animations.

On touch screens the illustrated skill buttons show the class's five techniques. The blue outer ring indicates recovery. The challenge waits for the current combat art for up to five simulation seconds and starts fetching the next guardian at half health. The compact portrait atlas in `assets/ui/six-guardians.webp` can be regenerated with `node tools/guardian-thumbnails.cjs`.
