# DIOBLO — Phase 2 Visual Performance & QA Report

Date: 2026-12-31 · Branch: `feature/phase2-visuals`

> **Hardware Caveat:** Measurements below are from local Node.js headless micro-benchmarks and automated verification suites on the development host. Physical 60/90/120 FPS targets on Android devices must be validated on real hardware via Android System Trace (`android/README.md`).

## 1. Measured Micro-Benchmarks (`node tools/phase2-visual-test.mjs`)

- **Wardrobe Bounded Pose Composition (80 unique pose keys):** `2.9 ms` total (`~36 us/pose`, bounded to 48 cached entries/hero).
- **Visual Event Adapter Dispatch (1,000 events across all 10 gameplay event types):** `0.45 us/event`.
- **Release Surfaces & Module Hashes:** `439` local paths and `152` module versions verified via `tools/release-surfaces-test.mjs`.
- **Forest Edge Parity:** `3,423` banyans across `200` forest floors verified via `tools/forest-edge-test.mjs`.
- **Kumbookarno Parity:** `172 / 720` seeded lairs + solo/online lock & rage escalation verified via `tools/kumbookarno-test.mjs`.

## 2. Mobile Performance Safeguards Implemented

- **Bounded Wardrobe Pose Cache (`src/wardrobe.js`):** Capped at `MAX_POSE_CACHE = 48` composed pose canvases per hero with FIFO eviction, preventing unbounded GPU/RAM growth across long sessions and 8-direction weapon swaps.
- **Zero Per-Frame Pixel Processing:** All 5 Legendary Pusaka weapons/shields composite into cached offscreen canvases in `src/held-gear.js` only when pose/gear changes; zero GPU readbacks and zero extra draw calls per garment.
- **Cached Bespoke SVG Emblems (`src/legendary-art.js`):** Each blessing/legendary medallion is generated once and cached in `svgCache` (`Map`), eliminating DOM/canvas redraw churn when browsing Uji Pusaka cards.
- **Adaptive Particle Budgets (`src/visual-events.js`, `src/biome-air.js`, `src/kum-art.js`):**
  - `lowQuality`: disables firefly/ember dust motes in `biome-air.js`, disables Kumbookarno volcanic fissure/halo overlays, and halves material impact particle counts (`0.5x`).
  - `reducedMotion`: freezes firefly/ember drift, disables screen shake on synergy/fury events, disables Kumbookarno rising sparks, and reduces material impact counts (`0.35x`).
  - Mobile touch layout: halves atmospheric mote count (`8` vs `16` desktop).
- **Audio Spam Prevention (`src/audio-polish.js`):** Per-cue cooldown map (`60ms–400ms`) prevents oscillator pile-ups during AoE procs.

## 2. Known Limitations & Remaining Art Backlog

1. **Live Multi-Viewport Chrome Screenshots (`1920x1080`, `1366x768`, `844x390`, `667x320`):** Launching local HTTP servers (`127.0.0.1`) and Chrome Playwright inside the restricted terminal sandbox is blocked by `EPERM`. Run `npm run test:browser` + `node tools/trial-browser.cjs` + `node tools/wardrobe-browser.cjs` with `QA_OUT` set on an unsandboxed host to capture full-frame PNG comparisons.
2. **Painted High-Res Inventory Plates for 3 New Legendaries:** `Tombak Guntur`, `Busur Alas Purwo`, and `Tongkat Nyai Roro Kidul` now have bespoke in-world 8-direction silhouettes (`held-gear.js`) and octagonal bronze UI emblems (`legendary-art.js`); high-res WebP portrait plates for the Primbon/loot-inspection modal remain in the art backlog.
3. **WebGL Shader Pass for Kumbookarno Molten Fissures:** Canvas 2D renders full 3-stage Kumbookarno rage escalation (crimson undertones -> heat embers -> molten fissures & volcanic ground halo) with crisp telegraph readability; mirroring the fissure overlay in the WebGL billboard shader is tracked for the next visual pass.
