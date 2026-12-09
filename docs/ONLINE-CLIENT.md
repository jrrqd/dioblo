# Online expedition client

The title's multiplayer entry joins the Nusantara room through the same-origin `api/multi/` endpoint. The server owns positions, collisions, combat results, loot distribution, death, and shared descent. The browser sends movement, aim and action intentions, and interpolates the snapshots it receives. Each visible player has a nameplate and a health line above their in-world hero.

The online scene renders the server's seed with the campaign's painted dungeon, hero and monster assets through WebGL or Canvas. It creates a temporary render-only character and keeps the authentication token in the separate online profile. Returning to title preserves the living hero's online session. Confirmed death clears that token and allows the next expedition to start with a fresh hero.

The HUD shows floor, level, XP to the next level, health, spirit and gold. Open the room heading to inspect the roster, kills and equipped items. Skills show their unlock level or their server cooldown in seconds. The map shows the route to the stairs. Opening the map stops this player's movement while the shared room continues. Leaving remains available on the map, during reconnects and after death.

All four classes can retreat or strafe with WASD while aiming basic attacks and directional skills at the mouse pointer. A moving dodge follows the movement keys.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag the left side |
| Attack | Hold J, Space or left mouse | Hold Serang / Attack |
| Skill | Z, X, C, V or B | Tap its painted icon |
| Dodge | Shift | Tap Elak / Dodge |
| Restore health or spirit | Q or 1 for health, 2 for spirit | Tap Obat / Heal or Roh / Spirit |
| Use stairs or drink at a spring | F | Tap Gunakan / Interact |
| Floor map | M or Tab | Tap Peta / Map |
| Exit the room | Escape from the world | Tap Keluar ruang / Leave room |

The client polls snapshots serially. Input requests have monotonically increasing sequence numbers. Retrying a timed-out action uses the same sequence number. Each new join retains a creation key through network retries. An immediate resume waits for a pending explicit leave request for the same token.

Run `node tools/online-play-browser.cjs` with Playwright on the module path and a local Dioblo frontend at `BASE_URL` (default `http://127.0.0.1:8931/`). The harness starts a real isolated HTTP room using temporary storage. Two independent browser contexts verify rendered peers across both backends, keyboard movement, a painted skill's cooldown, a touch attack, floor change, a death, leave/resume, map and XP display, and isolation of the single-player save.
