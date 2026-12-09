# Dioblo 1.5 expedition update

9 December 2026 · GameRADR

## Exploring the dungeon

A bronze thread takes a walkable route to the stairs. The compass shows the corridor ahead. The expanded map uses the same orientation as movement, labels the entrance and stairs, and shows the current distance in tiles. The Peta button describes the first direction for assistive technology. Escape closes the map. Both maps reuse one reverse distance field per floor. The route updates when the player crosses a tile boundary.

![Isometric floor map with the highlighted route](../assets/gallery/expedition-chart.webp)

Existing shrine chambers now contain a **Tirta spring**. Approach the basin and press the contextual action to restore 30% of maximum Health and Spirit, capped at their maxima. On touch the same button is labelled “Teguk tirta” or “Drink from spring.” A full hero leaves the spring available. Re-entering a used floor keeps its basin dry. The spring occupies an unused reachable tile after population so existing seeds preserve enemy and treasure placement. Practice arenas have no springs. The full and dry paintings share a silhouette and foot anchor in both renderers. Water drops and a bronze chime sound when the player drinks.

![Pemburu beside a Tirta spring in a generated dungeon](shots/tirta-desktop.webp)

## Combat, rewards and the bag

- [Combat and guardian practice](PASS-COMBAT.md) covers swept projectiles, stone cover, trajectory artwork, warning and recovery cues, and a walkable practice marker for each of the 24 guardian attacks.
- [Equipment and dropped rewards](PASS-REWARDS.md) covers tier gates, base weapon speed, working set bonuses, a wearable third Ro-roh piece, class-fit chests, full-bag handling and ground labels.
- [Inventory, skills and settings](PASS-INTERFACE.md) covers complete comparisons, the equipped view, a painted class skillbook with live resource costs, touch targets, native keyboard focus and settings.

## Startup and campaign continuity

The opening and title request their own artwork. The chooser requests portraits and skill medallions. Entering the world or opening the field guide starts the world atlases. A cold desktop Chrome measurement before this change transferred 8,032,170 bytes from the painted asset directory before the intro gate was ready. The final desktop and landscape phone checks measured zero bytes from that directory at the same point. Cinematic artwork, scripts and narration still have a transfer cost. Timings vary with cache and connection.

The fixed-step clock stops while the page is hidden and discards the time spent away. Dungeon Health and Spirit are checkpointed on campaign saves, departures, hiding the page and page exit. Meditation restores full strength. Older characters start with the historical full-vitals behavior until their first new checkpoint. These checkpoints preserve character resources. They do not snapshot every creature and projectile on a floor.

Opening title or credits links keeps the existing save. A plain dungeon or hub link uses the existing hero; a parameterized demonstration uses an in-memory character. The chooser continues to confirm character replacement. Synthetic captures and training use isolated character data.

## Tests and release

Run from the repository root:

```sh
npm run assets
node tools/release-surfaces-test.mjs
npm run verify
```

The expedition checks trace 400 complete shortest stair routes and validate spring reachability against actual spawns. They cover healing caps, one use per floor, persistence, meditation, hidden-tab timing, reward distributions, projectiles and live combat. The real-browser pass checks the full opening, two renderers, the contextual spring control, bilingual map directions and save isolation. See the three linked reports for the combat, loot and interface checks.

With the dev server listening on port 8931 and Playwright and Chrome installed:

```sh
npm run test:browser
npm run test:gallery
```

The game has no runtime package dependencies. The release is exported from a Git commit:

```sh
python3 tools/export-runtime.py /tmp/dioblo-release --revision HEAD
```

The export directory must be empty. Its release.json identifies the commit and lists SHA-256 hashes of player files. Publish assets and modules first, then publish the entry page and release manifest. The export writes a content-addressed JavaScript copy beside each original module. Keep published hash-named modules when updating the site so open tabs can still load their original version. RADR caches those URLs for a year and revalidates the entry page on each visit. Keep the previous build in a private backup. The RADR Git repository lives outside the public web root. Demo films are hosted in the [GitHub media release](https://github.com/jrrqd/dioblo/releases/tag/dioblo-1.5-media).

## Hunter spell artwork

The Pemburu's five active medallions and eagle emblem have new paintings. Select Pemburu in the [class gallery](../about.html#heroes) to see the five spells in slot order. All four classes share a single artwork lookup across the character chooser, the Kitab trainer, combat HUD, touch controls, inventory and gallery. The browser regression covers 20 spells across seven presentations. The [combat art notes](COMBAT-HUD.md) show the new atlas and companion poses.

## In-dungeon spell art and physical contact

All four primary attacks and twenty active skills were exercised in both world renderers. Satria’s blade arcs and guard follow the fighter. Dukun’s chains terminate on the enemies they hit. Pemburu’s woven snare fills its actual radius, and Pesilat’s mirror follows the guard. See the [Satria and Dukun effects](PASS-INTERFACE.md) and [Pemburu and Pesilat effects](PASS-FOREST-CASTS.md).

Walking, ordinary dashes and knockback use the same swept collision. Living enemies, macaque companions, hub NPCs and solid scenery stop the character at their feet. Dropped gear, gold and consumables are walkable. The Kraton gate opening remains clear between its two posts. The stair compass and the monster pursuit routes account for standing props. See the [movement checks and skill exceptions](PASS-COMBAT.md).

![Four classes casting their six combat moves in WebGL](shots/four-class-casts.webp)
