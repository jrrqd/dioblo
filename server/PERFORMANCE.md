# Multiplayer simulation and snapshot benchmark

Run `node server/bench.mjs` for full snapshots and `node server/bench.mjs --wire` for acknowledged deltas. Each mode runs five trials and reports the median per metric. Each trial starts six copies of the same depth-24 floor at seed 717. Eight heroes move and fight 90 monsters at 20 simulation ticks per second. Each hero receives 10 snapshots per simulated second, for 720 ticks and 2,880 snapshots per trial.

| Server and protocol | Simulation per tick | Snapshot creation and JSON encoding per poll | Uncompressed JSON per poll |
| --- | ---: | ---: | ---: |
| Before optimization, full snapshots | 167.76 µs | 117.10 µs | 35,510 bytes |
| With local collision queries and acknowledged deltas | 78.87 µs | 40.56 µs | 4,137 bytes |

Measured on the development host with Node v24.18.0. CPU timings vary with host load. Byte counts include periodic full initialization and combat events. The benchmark measures application JSON before HTTP framing or gzip. To reproduce the historical timing, run the same benchmark file alongside the server files from commit `257b307`. Today's full-snapshot mode uses the updated simulation.

## Decisions

- A CPU profile identified repeated full-room collision searches inside movement. Three-tile bins now retain nearby scenery and live actors. The same swept solver resolves physical contact. Characters crossing cell boundaries update their membership during the tick, including camper returns and knockback.
- One immutable room frame serves multiple peers. Acknowledged frames transmit changed fields, new rows and removed IDs. Wire positions and facing components round to three decimals. The simulation and durable save keep their original precision.
- Twenty-four recent frames cover ordinary jitter. If the client falls behind, restarts, or changes floors, the server sends the full frame. Each frame has its own cursor so joining and ward changes can be represented between ticks. Rooms discard this temporary history when their last participant is parked.
- A sync request may ride with authenticated input. Ordinary input still returns its sequence acknowledgement, and existing snapshot requests retain their full JSON layout.

`node server/wire-test.mjs` reconstructs 40 consecutive frames and compares every entity with a fresh snapshot. `node server/test.mjs` also covers legacy and combined HTTP requests, stale cursors, ward release at a collision-cell boundary, camper return, durable death, and return after a long absence.
