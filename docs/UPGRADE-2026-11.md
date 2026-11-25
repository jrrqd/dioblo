# DIOBLO upgrade - 2026-11-23

## Implemented

- Desktop hold-to-attack and mouse attack; independent multitouch movement/action pointers; cancellation and blur release.
- DOM inventory with all 20 items, comparison, equip, dropping items, paused combat and touch scrolling. Full bags no longer destroy pickups.
- Functional HP/Roh potions, first active skill available for new characters, skippable device-aware tutorial.
- Three run choices at completed floors 2, 5, 8: two class-specific options plus shared healing. Stacks persist with character; no fourth choice. Older saves default to no upgrades.
- Enemy windup area/line telegraphs, damage source tracking, immediate permadeath persistence, run summary and same-class restart.
- High-resolution Canvas backing (960x540), native readable text, DOM settings, reduced motion and lower-quality backing/particle budget.
- Original painted art for all 23 actors: three heroes, fourteen monsters, six NPCs. Five environment material sets, six props, fifteen skill icons and three emblems. Transparent actor atlas slicing with fixed pivots and cached display-size frames.
- Wall transparency around the player, contact shadows, existing dynamic torch lighting, skill cooldown feedback, 48px touch buttons.
- Asynchronous nine-pack asset loading with progress, timeout, retry and procedural fallback. Assets are local and require no runtime network service.

## Validation completed

- Static checks: 52 source files parse; data contracts and sprite registry pass.
- Headless smoke tests: all scenes, floors 1-5 and all three classes pass.
- Hub and skill-row click regression tests pass.
- Seeded dungeon validation: 400 floors pass.
- Autopilot: three attempts pass; deepest floor reached 8.
- New upgrade tests: full bag recovery, dropping, choice/save/cap behavior, potion use, held attacks, pointer ownership, immediate death and preserved stash.
- BrowserOS live checks: all three classes simulated for 120 update/render frames each without errors; all nine asset packs loaded; 20 inventory rows; upgrade selection; death summary; no trapped runtime error.
- Synthetic browser multitouch: movement and attack together; cancelling attack retains movement; blur releases both. All ten touch action targets measured 48x48 CSS pixels.
- Browser timing sample, floor 1 seed 42 with 23 enemies, 180 synchronous update/render steps after warmup: median 5.4ms, p95 21.3ms. This is a CPU submission sample, not a guaranteed FPS measurement or mobile benchmark.

## Remaining work from the full plan

Three new hero atlases provide eight compass directions with idle, two walking steps, attack anticipation/impact, cast, hurt and fallen poses. Satria uses explicit measured source rectangles and per-frame pivots because generated rows are uneven. Pemburu and Dukun use per-state measured anchors. These are keyframe animations, not fully interpolated motion. Dedicated dash cycles, extra skill-specific animation, high-detail portrait assets and full frame-by-frame polish remain. Monsters use four directional views and attack keyframes with procedural hurt/death effects.

Physical-phone testing, 10-minute human playtests for each class, deep-floor performance targets and a baseline performance comparison remain unverified. Further tuning should follow those tests. Deployed to https://radr.nxtdev.xyz/gameradr/dioblo/ on 2026-11-23 as release 20261123-painted-v2.

## Run locally

From the dioblo directory:

```sh
python3 tools/serve.py 8767
npm run check
npm run headless
npm run clicks
npm run test:upgrade
npm run verify:gen
npm run autopilot
```

Open http://localhost:8767/. Inspect all hero direction/state poses at http://localhost:8767/preview-art.html. Diagnostic URLs support `?scene=game&class=satria&skills=1&seed=42` and `?scene=classSelect`. Diagnostic scene boot creates a test character; use a separate browser origin/profile to avoid replacing a real local character.

## Assets

All assets were generated using built-in ImageGen. No third-party art downloads or extracted commercial game assets were used. Exact prompts and provenance are in `assets/painted/*.md`; runtime slicing lives in `src/painted.js`. Master PNGs are preserved unchanged.

## VPS deployment

Live: https://radr.nxtdev.xyz/gameradr/dioblo/
Character preview: https://radr.nxtdev.xyz/gameradr/dioblo/preview-art.html
Release: `20261123-painted-v2`. 54 runtime files verified by SHA-256 before atomic directory exchange. No Nginx changes required. Original pre-upgrade backup: `/home/ubuntu/deployments/dioblo/previous-20261123-painted-v1` on the VPS. The first painted release is separately preserved in `previous-20261123-painted-v2`.

Public testing exposed the original 15-second PNG loader timeout: the initial 21.6 MB of PNG assets took about 35 seconds over the tested connection. Runtime assets now use WebP (5.75 MB total, approximately 73% smaller), preserving original PNG masters locally. cwebp settings: quality 85, alpha quality 85, fast alpha filter, method 1. The loader timeout is now 60 seconds. All nine optimized packs returned HTTP 200 and loaded in approximately 11.5 seconds during a fresh HTTPS staging check.

Deployment package excludes tools, local configuration, source art masters and unrelated games. The Game Radr catalog cover remains available at docs/shots/title.png. Local gameradr/dioblo runtime mirror was synchronized.

Final production verification: release manifest returned HTTP 200 with `20261123-painted-v2`; all nine WebP packs returned HTTP 200; loader reached 9/9 ready; title rendered with no trapped runtime error. Fresh production assets finished in about 10.6 seconds on the tested connection.

## Bugfix release — 20261123-bugfix-v3

- Meditation now restores HP/mana using equipment-aware stats and displays a completion dialog with a working close button.
- Kiai blessing descriptions retain their full text, wrap, and scroll within a clipped viewport; scroll buttons also work without a mouse wheel. Hidden offer buttons cannot receive clicks outside the viewport.
- Gema has clipped scroll content and a content-derived maximum, with up/down controls. DOM panels contain wrapping and overscroll.
- Player-discarded items never magnetize, follow the player, or get reclaimed by the Kera companion. Nearby items can be recovered deliberately with F or the contextual “Ambil barang” button; full inventory preserves the dropped item.
- Validation: static checks, headless smoke, hub click suite, upgrade suite, and `tools/bugfix-test.mjs` (scroll bounds at 1/1.3/1.6 font scales, meditation recovery, manual loot recovery/full bag). BrowserOS visual checks: Kiai, scrolled Gema, meditation completion; contextual recovery button verified.
- Atomic VPS release with checksum validation and previous release backup at `/home/ubuntu/deployments/dioblo/previous-20261123-bugfix-v3`.

## Ceremonial liquid HUD — 20261123-hud-v4

- Replaced pie-style dungeon resource circles with glass vessels filled from below, shaded liquid, animated meniscus, bubbles, and glass reflections.
- Movement tilts the surface; damage/resource use excites ripples; restoration highlights the fill. Low HP adds a soft pulse. Reduced-motion mode disables waves, moving smoke, flashes, and fill interpolation.
- HP frame features a keris, kerambit, and kawung-inspired bronze ring. MP features an incense bowl, palm-leaf offerings, and incense smoke. Readouts sit on a dark plaque outside the busiest highlights.
- Compact hub bars also gain metallic edging and shaded fill. All artwork is Canvas-native, with no additional asset download.
- Verified in BrowserOS at partial HP/MP; static checks, headless scenes, existing bugfix/upgrade regression, and `tools/vital-orbs-test.mjs` passed.

## Navigation seals — 20261123-nav-v5

Original SVG icons for the leather bag, folded map, Kraton gateway, and kawung-centered settings wheel now sit in matching bronze/jade medallions. Labels, accessible names, keyboard shortcut tooltips, focus outlines, and 48px-minimum touch widths remain available. Tutorial placement clears the taller navigation. Icons are embedded vectors with no remote asset dependency. Static checks and headless smoke passed; browser verified all four actions, loaded icons, and 52×57 desktop button bounds.

## Pending review — 2026-11-24: grim UI, languages, bestiary, combat VFX

- Navigation uses dark iron, worn bronze, scratched leather and scorched parchment instead of bright rounded gold seals.
- Language selection: Bahasa Indonesia / English in title settings and in-game settings, persisted in the existing save. Display localization covers navigation, HUD, tutorials, inventory, primary menus, blessings, skill descriptions, ambient text and all 14 codex entries. Folklore character and skill names remain native. No save identifiers are translated.
- Gema now has a scrollable list of all 14 monsters, full lore and a large live sprite preview with idle/walk/attack controls. Uses the existing gameplay atlases (directional views and attack keyframes, with the existing procedural walk bob). Reduced motion holds the preview still. Cakra remains below the bestiary.
- New bounded world-space effects: melee sweeps, area rings, fire-cone tongues, impact bursts and chained lightning links. Dynamic colored light pools follow effects and persistent zones. Telegraphs and damage numbers draw above effects. Gameplay hit tests and damage are unchanged. Reduced motion removes flashing light pools and burst detail; low quality limits active effects.
- Validation: static check, headless gameplay scenes, prior click/upgrade/bugfix suites, and localization-vfx-test. Browser verified saved English survives reload, four navigation icons survive language switching, 14-entry Gema selection, animated attack frames, stable reduced-motion preview and no horizontal bestiary overflow.
- Local preview: http://localhost:8767/. Production unchanged pending approval under the 24 Nov Fleet SOP.

### Release approved and deployed — 2026-11-24
Rizki approved deployment in chat. Published `20261124-ui-v6` atomically; all 59 runtime files passed checksum verification. Previous live version is backed up at `/home/ubuntu/deployments/dioblo/previous-20261124-ui-v6`. Public release manifest returns HTTP 200 with the new release ID.

## Pending review — title max-stat option

Title settings now offers a saved “All classes · max stats” switch, translated into Indonesian/English. Enabling immediately boosts an existing character and applies to future characters of all three classes, including death-screen restarts. Preset: level cap 60, each attribute 60 (no natural attribute cap existed), all primary/active/passive skill ranks 5, full HP and Spirit. Gear, inventory, gold and run progress are preserved. Turning off affects future characters; existing boosts are retained, as explained below the switch. Class-selection stat previews reflect the preset. Regression tests cover the actual toggle hit target, persistence, all classes, recovery and disabling; smoke and upgrade tests pass. Production has not been changed.

### Max-stat release approved and deployed — 2026-11-24
Rizki approved deployment in chat. Published `20261124-maxstats-v7` atomically after verifying 60 runtime checksums. Backup: `/home/ubuntu/deployments/dioblo/previous-20261124-maxstats-v7`. The targeted max-stat regression passed before upload. Public HTTPS verification checks the manifest, index and six affected JavaScript modules against release checksums.
