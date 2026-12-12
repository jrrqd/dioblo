# Online expedition client

The title's multiplayer entry joins the Nusantara room through the same-origin `api/multi/` endpoint. The server owns positions, collisions, combat results, loot distribution, death, and shared descent. The browser sends movement, aim and action intentions, and interpolates the snapshots it receives. Each visible player has a nameplate and a health line above their in-world hero.

The online scene renders the server's seed with the campaign's painted dungeon, hero and monster assets through WebGL or Canvas. It creates a temporary render-only character and keeps the authentication token in the separate online profile. Returning to title preserves the living hero's online session. Confirmed death clears that token and allows the next expedition to start with a fresh hero.

The campaign and online HUD share the painted skill bar, health, Spirit and compass. **Party** lists the room, teammates, health, kills and equipment. Select **Track** to route to a connected survivor. Open the map to switch between the stairs, spring, treasure and party. The shared room keeps running while the map is open.

After a confirmed death, the [hardcore report](KRATON-TRAILS.md#watch-an-online-party) offers a spectator camera when a teammate is still alive. The result remains fixed even as the party continues.

All four classes can retreat or strafe with WASD while aiming basic attacks and directional skills at the mouse pointer. A moving dodge follows the movement keys.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Drag the left side |
| Attack | Hold J, Space or left mouse | Hold Serang / Attack or drag on the right |
| Skill | Z, X, C, V or B | Tap its painted icon |
| Dodge | Shift | Tap Elak / Dodge |
| Restore health or spirit | Q or 1 for health, 2 for spirit | Tap Obat / Heal or Roh / Spirit |
| Use stairs or drink at a spring | F | Tap Gunakan / Interact |
| Party | I | Tap Grup / Party |
| Floor map | M or Tab | Tap Peta / Map |
| Exit the room | Escape from the world | Tap Keluar ruang / Leave room |

During movement or combat, each input request also retrieves a world frame. The sender targets 105 ms between request starts. Idle heroes request state roughly every 110 ms and send an input only when intent changes. Stationary turns accumulate against the last submitted heading and are coalesced at 160 ms intervals. A separate state request recovers from stalled input replies. Old servers that return only a sequence acknowledgement continue to work with polling.

The join frame is complete. Subsequent frames carry partial player, enemy and loot records relative to a numbered, immutable baseline. The client retains unchanged rows, applies removals by entity ID and requests a full frame if it cannot reconstruct a valid baseline. It ignores out-of-order frames and keeps the most recent 100 events locally. Retried actions retain their sequence and aim. New movement can replace obsolete steering. Session resume waits for a pending leave operation for the same token.

Run `node tools/online-play-browser.cjs` with Playwright on the module path and a local Dioblo frontend at `BASE_URL` (default `http://127.0.0.1:8931/`). The harness starts a real isolated HTTP room using temporary storage. Two independent browser contexts verify rendered peers across both backends, keyboard movement, a painted skill's cooldown, a touch attack, floor change, a death, leave/resume, map and XP display, and isolation of the single-player save.

Run `npm run test:party` to include retreat and strafe checks across four classes and three input methods. Use `SWAP_GPU=1 node tools/online-play-browser.cjs` to exchange the two clients’ rendering backends.

## Transport benchmark

Run `node tools/online-transport-benchmark.mjs` from the game checkout. Set `RTT_MS=80 ROOM_PLAYERS=8` for the larger room. To compare a previous client with the same server and fixture, supply its module path in `CLIENT_MODULE`. Each trial counts requests and uncompressed JSON request/response bodies across three 2.5-second phases. One client idles, walks, then attacks and casts; the other heroes populate the shared room. HTTP headers, TLS and proxy compression are excluded.

| Injected RTT and room | Client | Requests | JSON bytes | Distinct server ticks per second |
| --- | --- | ---: | ---: | ---: |
| 40 ms, two heroes | Previous | 106 | 362,119 | 6.9* |
| 40 ms, two heroes | Combined requests and deltas | 72 | 45,258 | 9.5 |
| 80 ms, eight heroes | Previous | 83 | 462,940 | 5.3 |
| 80 ms, eight heroes | Combined requests and deltas | 72 | 53,522 | 9.2 |

*The first two-hero baseline measured snapshot callbacks rather than unique tick IDs. Each callback came from a serial full-state request.

`node tools/online-transport-test.mjs` covers stalled idle requests, lost acknowledgements, exact action retries, row reconstruction, stale baselines, stationary aim and waking an idle sender.

### Quiet rooms and action feedback

Clients can request a held state read after the previous frame reports no changes. The server holds it for up to 750 ms only while everyone in the room is warded, inactive or dead. A join, departure, aim update or first movement changes the room signature and wakes the read on the next 20 Hz simulation step. Active combat rooms continue to sample at the regular update cadence. Each hero can hold at most one read and one action response. Disconnecting the HTTP request releases its waiter.

An explicitly initiated attack, cast or interaction can request that its POST response follow the next simulation step, capped at 65 ms. This lets the server include the resolved combat event in the first response. The delay concerns confirmed outcomes; local input handling still happens immediately. An ability on cooldown or a missed interaction may produce no event. New clients also request sparse deltas, which omit unchanged collection fields. Clients using the previous wire format continue receiving its original fields.

In the eight-hero, 80 ms fixture above, the immediately preceding release used 53,436 JSON bytes and 72 requests across all three 2.5-second phases. The quiet-room and action update used 42,764 bytes and 54 requests. Movement and combat delivered 24 and 23 distinct ticks respectively on both versions.

| Two-hero fixture, 80 ms simulated RTT | Previous release | Quiet reads and resolved action replies |
| --- | ---: | ---: |
| Requests during three warm, quiet seconds | 28 | 3 |
| JSON body bytes during those three seconds | 8,145 | 1,126 |
| Time for one idle observer to see a new player | 81 ms | 65 ms |
| Median command-to-authoritative-attack-event, nine attacks | 190 ms | 116 ms |

Run `RTT_MS=80 node tools/online-transport-benchmark.mjs --feedback` for the two-hero trial. `node server/wire-wait-test.mjs` separately verifies that a real held request wakes on a new arrival, the initiating POST includes its attack, and the previous wire format is preserved. Measurements use local HTTP with controlled latency. Join discovery is a single sample and attack timing excludes display refresh, hardware, packet loss and real-world routing.
