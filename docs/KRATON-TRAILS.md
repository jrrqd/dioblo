# Kraton trails · 12 December 2026

[Play the campaign](https://radr.nxtdev.xyz/gameradr/dioblo/) · [Enter the online gate](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online)

## Fight while retreating

On a phone in landscape, move with the left thumb. Start a second drag on open ground in the right half. Two bronze marks by the hero show the direction of fire. Sweep your thumb to change direction, drag back to the centre to stop, or release it. The Attack button still works. With a controller, steer with the left stick, aim with the right and hold A to attack.

The blue negative number on a dimmed skill shows how much more Spirit you need, rounded up. A clock sweep means the skill is recovering. In the campaign, the skill panel uses the same equipment and legacy discounts as the cast. Online skills use costs and unlock levels supplied by the room.

Enemy projectiles and charges have ground warnings. Check the moving marks for direction and the shrinking time available to get out of range. Online warnings follow server windups targeting your hero. A wall that breaks line of sight can protect you.

## Choose a destination

Use the descent arch itself or speak with its keeper. Inside, open **Map** with M or D-pad right. Tap a symbol or a destination button. The left and right arrows cycle through available destinations. On controller, close with A or B.

![The map traces a Jenglot hunt past the spring, treasure and stairs](shots/kraton-hunt.png)

- **Stairs** returns to the main route. The compass shows which corridor to take next.
- **Spring** takes you within reach of an unused Tirta. Use it to recover 30% of maximum health and Spirit.
- **Treasure** tracks a real item, preferring the floor's chest. Collected drops disappear from the route choices.
- **Hunt** accepts a bounty in a regular campaign dungeon. A forked mark identifies the quarry. Defeat it for a single reward on that floor. Choosing a different route leaves the hunt active. Revisiting a skipped floor preserves its unclaimed reward.
- **Ally** replaces Hunt online. Open **Party** to follow a specific teammate. Their health appears on the map, and a red marker means at most one quarter remains. The map does not pause an online room.

Recent footsteps show where you came from. The chamber count and trail belong to the current floor. Wet stone, leaves, dust and combat marks affect the footprints. The Kraton and nine dungeon biomes share the updated masonry and lighting.

## Learn from a run

Legacy cards show current and projected totals. Repeated choices stack through the third selection. The Cakra report preserves the last hit, depth record, perfect dodges, chosen legacies and a tip about the enemy. **Practice duel** uses a separate temporary hero with the same appearance when the killer has a bestiary entry.

![A campaign defeat with a practice option and the hero's collected legacies](shots/cakra-report.png)

Open **Bestiary → Six Guardians** for a timed challenge. The browser stores the fastest completed run and its individual fights for each class. An unfinished attempt keeps the existing record.

## Watch an online party

![The hardcore report shows the final blow and offers a view of the surviving party](shots/online-fallen.png)

A confirmed death clears the saved online session. The result screen uses the final server snapshot. The killer appears only when the matching hit and enemy are available. **Watch party** follows a connected survivor. Use the arrows, D-pad left and right, or the on-screen buttons to switch. Open **Results** to return. If the watched player leaves or dies the camera selects another survivor. When nobody remains, the report returns. A new online hero starts at level 1. The offline character, storage and Cakra ledger remain separate.

## Validation

With Node, Playwright and Chrome installed, serve the repository root on loopback. Keep the service running in another terminal. The party and endurance checks start temporary multiplayer servers.

```sh
python3 -m http.server 8931 --bind 127.0.0.1
```

```sh
export BASE_URL=http://127.0.0.1:8931/
npm run verify
npm run test:online
npm run test:browser
npm run test:party
SWAP_GPU=1 node tools/online-play-browser.cjs
node tools/hub-touch-browser.cjs
SOAK_MINUTES=40 npm run test:endurance
```

A fixed WebGL scene compared the 12 December renderer with commit `d86c39a` using identical art. The test matched all 23 pixel hashes and vertex counts. The figures below measure specific GPU transfers in Chrome. They do not predict frame rates on a physical phone.

| Measurement | Previous | Updated |
| --- | ---: | ---: |
| Geometry uploads per exploration frame | 19 | 1 |
| Geometry bytes per frame with 48 settled marks | 426,000 | 25,680 |
| Geometry bytes in the active combat sample | 456,480 | 430,560 |
| Melee warning texture update in the 2× sample | 2,073,600 | 518,400 |

To repeat the comparison, use the same local server and a checkout containing the previous commit.

```sh
baseline=$(mktemp -d)
git show d86c39a:src/temple-renderer.js > "$baseline/temple-renderer.js"
git show d86c39a:src/floor-marks.js > "$baseline/floor-marks.js"
RENDER_BASE="$baseline/temple-renderer.js" MARKS_BASE="$baseline/floor-marks.js" node tools/temple-render-perf.cjs
```

The atlas checks exercise 200 local and 200 remote attack frames. The endurance fixture limits drawing to about ten frames per second and restores health to exercise a long session with one browser and seven synthetic peers. Use `tools/online-session-perf.cjs` separately for timing.
