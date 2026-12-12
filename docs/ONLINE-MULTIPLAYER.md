# Online hardcore

Open [Nusantara Gate](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online) to see the current player count. Choose a class, appearance and name, then enter the public dungeon. Each room supports eight heroes. The gate groups arrivals into populated rooms with available slots and opens another room when needed. A browser on the gate or the [game landing page](https://radr.nxtdev.xyz/gameradr/dioblo/about.html) can see the count without occupying a slot.

## Playing together

- Heroes begin at level 1 with one usable class ability. Further abilities open at levels 4, 9, 14 and 20. Defeating enemies earns experience for nearby party members.
- The entrance protects newly arrived heroes while the game loads. Moving or taking an action ends that protection. Reconnecting keeps your current state.
- Hero names and health bars appear over the party. Move with WASD, attack with J, dodge with Shift, and cast with Z, X, C, V or B. Landscape touch controls are available.
- Walk over drops to collect them. Each drop can be claimed once. The server equips suitable upgrades and converts spare gear to gold.
- Death ends that hero permanently. Leaving or losing the connection leaves the hero vulnerable for up to 30 seconds. Leave from a safe spot.
- Return using the same browser profile and the same site to resume a surviving hero. Clearing site storage removes the browser’s recovery credential. Online progress is separate from the solo campaign and its settings.

Select **Party → Track** to follow another player on the compass. The party list and map do not pause combat. After a defeat, **Watch party** follows a survivor. The camera returns to the results if nobody remains. [See the online controls and results](KRATON-TRAILS.md#watch-an-online-party).

## Running the realm

The Node process owns movement, combat, skill eligibility, loot, and death. Clients send input and render shared snapshots. Repeated input packets carry a sequence number so that a retried attack cannot apply twice. Keeping game decisions on the server follows the approach described in the [Steamworks multiplayer guidance](https://partner.steamgames.com/doc/features/anticheat).

From the repository root, run `npm run serve:online` and open [the local gate](http://127.0.0.1:8081/?mode=online) in two separate browser profiles. Set `PORT` to choose another loopback port and `DATA_DIR` to choose a save directory. The default development store is under the operating system’s temporary directory.

Run `npm run test:online` for the simulation, persistence and HTTP tests. With Playwright and Chrome installed, run `BASE_URL=http://127.0.0.1:8081/ node tools/online-party-browser.cjs` for a two-player smoke test.

The [server benchmark](../server/PERFORMANCE.md) describes the collision and snapshot measurements.

To measure a full room in Chrome, run `PARTY_ACTIVE=1 RTT_MS=80 BASE_URL=http://127.0.0.1:8081/ node tools/online-session-perf.cjs`. The fixture creates seven moving heroes and one browser observer in an isolated server. It reports request rate, response bytes, observed snapshot updates and frame timing over ten seconds. The gzip figures estimate compressed body sizes and exclude TLS and HTTP headers.

On RADR, push the tested commit to the release mirror and run `bash deploy/radr/install-online.sh <commit>` on the host before publishing the static build. The installer enables the systemd service at boot and configures the same-origin nginx route. Node listens on loopback port 3074. The private save lives in `/var/lib/dioblo-online`, outside the website and application releases. Preserve that directory across upgrades and back it up with normal host backups.

Check `systemctl is-active dioblo-online`, `systemctl is-enabled dioblo-online` and the [public presence endpoint](https://radr.nxtdev.xyz/gameradr/dioblo/api/multi/presence). Use `journalctl -u dioblo-online` for service errors. The landing page distinguishes zero players from an unavailable service.
