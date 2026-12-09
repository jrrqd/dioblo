# Dioblo 1.5 • Pesilat release review

This log records the earlier Pesilat release on 9 December 2026. Times are UTC. The subsequent cinematic hero update expands the collection to 800 poses and adds a combat HUD with bronze instruments. [Cinematic heroes and HUD](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/cinematic-heroes-hud.mp4) · [Pesilat duel recording](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/pesilat-duels.mp4)

## 02:39 • Baseline and scope

Preserve campaign saves, the six-guardian challenge, the landscape gate and existing share cards. Add a fourth class and two selectable appearances per class. Keep attributes identical between appearances. Split ownership across selection, combat, effects and integration. Test the campaign, isolated practice, and repeated rotations before release.

## 02:42 • Portraits and animation direction

Added separate portrait sources for the three female returning heroes and a paired Pesilat painting. Retained the original male portraits. The Pesilat wears black, gold and a teal batik sash. Commissioned travel, battle and evade sheets for five new appearances. Six skill medallions show the palm, mist step, mirror, whirlwind, gong and lotus.

## 02:44 • Mobile controls and safe saves

Removed the second Peta button from the bottom action pad. The top-left navigation button remains available while the map is open. Verified a single button opens and closes the map, and verified the portrait gate suspends a charging boss, timers, held input and intro audio. Added recognition of mobile tablets with a fine primary pointer. Direct gallery links and synthetic captures preserve the active campaign and its storage.

## 02:49 • Identity, rendering and feedback

Registered 375 new poses across fifteen sheets. There are now 600 painted hero poses across eight class/appearance combinations. Hero travel, attacks, evasion, hit reaction and spell casting use the selected identity in the hub and dungeon. Practice and each of the six consecutive guardian rounds carry the same selection. All five Pesilat skills have new icons, sounds and effects. The rhythm readout uses numbers, shapes, text and an accessible meter.

## 02:52 • Mobile packaging and review

Reduced the fifteen new sprite sheets to approximately 3.4 MiB combined after removing near-transparent export noise and sizing the images for in-game use. Only the selected hero loads motion sheets. Created two woodcut-inspired four-hero galleries for an art review. Preserved the earlier portraits in the review archive. Extended the landing page with an opt-in real-game duel film and a 1200 × 630 social preview JPEG.

## 02:56 • Playtest and tuning

The regression suite passed. Eight new, unboosted Pesilat campaigns reached floor four in simulation. Personal loot now respects item level and the class cannot equip a weapon or offhand from shared storage. Local browser checks covered all eight hub and campaign appearances, legacy saves, a six-guardian handover, full-colour WebGL, Canvas fallback and reduced motion. See PESILAT-COMBAT.md, PESILAT-SELECTION.md and PESILAT-SOUND.md for test scope and limitations.

## 02:58 • Player-directed art revision

The player asked for cinematic, Blizzard-inspired original fantasy art and familiar Indonesian facial references. The replacement composition gives each class a dedicated paired painting. Costume shapes, class palettes and in-game identity remain consistent. These are generated fictional depictions. No affiliation, participation or endorsement is claimed.

## 03:03 • RADR deployment and verification

The final four paired cinematic paintings replace the woodcuts in the game. Each painting is 960 × 960. Together they occupy approximately 716 KiB. The about page provides a full-size art viewer with gender controls, class navigation and keyboard focus restoration. A 16.83-second gameplay film shows both Pesilat appearances. Its public encode is approximately 3.5 MiB and loads on demand.

The release was deployed with a server-side backup and a checksum comparison. A separate context-checked portal patch updated only Dioblo's cover and description plus the shared script cache key. The other portal titles and their artwork were preserved.

## 03:05 • Public acceptance

- All 36 public page and asset comparisons matched local SHA-256 checksums. Both TelegramBot and WhatsApp user agents received static metadata and the same 1200 × 630 JPEG. Existing messaging-app caches can retain an earlier preview.
- Public Chrome tested all 24 guardian moves and 72 stages per presentation mode, with WebGL, Canvas, and reduced motion. Sixteen bilingual challenge layouts passed. Eight hub and dungeon appearances, six round transitions, legacy-save migration and isolated captures passed.
- Mobile emulation confirmed one Peta control, repeated rotations during boss combat, an unsupported native lock, suspended intro, a tablet with a fine pointer, and an unobstructed narrow desktop.
- The production art viewer passed all eight crops, class changes, appearance toggles and keyboard focus restoration at 1280 × 720, 667 × 375 and 390 × 844.
- Physical iOS, Android and controller hardware were not exercised. Native rotation and messaging-app preview caching are controlled by the host application.

## 03:07 • Final review

The GameRADR carousel launched the deployed game in its actual iframe. A touch-browser check rotated that embedded player to portrait and back, then opened and closed Peta with the single top-left control. The studio archive was extracted to a clean temporary directory and its asset, character selection, campaign, combat, HUD, audio and animation tests passed there.

The extracted final archive also passed the complete guardian suite, including 400 generated floors. A final read-only comparison reported no differences in deployable game files, and both RADR rollback backups were confirmed.
