# Pesilat combat

Pesilat fights unarmed and wears ordinary clothing and jewellery. The four-beat rhythm is an original fantasy game mechanic. Both appearances have identical combat statistics.

## The four beats

Hold the normal attack button or tap once for each beat. A successful hit advances the chain. A miss leaves the current beat available until the 1.12-second combo window expires. Landing the fourth beat hits a full circle and returns 5 Spirit, once per sweep regardless of how many enemies it hits. Each of the first three beats has a different forward arc.

| Beat | Recovery to next input | Base reach in tiles | Damage multiplier |
| --- | ---: | ---: | ---: |
| 1 | 0.26 s | 1.50 | 0.68 |
| 2 | 0.24 s | 1.60 | 0.76 |
| 3 | 0.31 s | 1.70 | 0.96 |
| 4 | 0.47 s | 1.95 | 1.52 |

The HUD displays landed beats in four sockets. After the third hit, the enlarged fourth socket and its text mark the finisher as ready. The fourth hit shows all four sockets for 0.32 seconds. The game interface exposes the same state as a localized accessibility meter. Changes do not interrupt the boss's screen-reader announcements.

## Skills

| Skill | Unlock level | Spirit | Base cooldown | Role |
| --- | ---: | ---: | ---: | --- |
| Gema Telapak / Palm Echo | 1 | 7 | 2.35 s | Marks visible ground and bursts after 0.32 s. Moving the hero or the target leaves the mark in place. |
| Langkah Kabut / Mist Step | 4 | 8 | 5.6 s | Crosses up to 3.6 tiles, strikes each enemy once and grants 10 frames of protection. A wall stops the rush. |
| Cermin Batin / Inner Mirror | 9 | 9 | 7 s | Blocks one hit within 0.68 s. A successful guard releases a counterwave, returns 4 Spirit and readies the fourth beat. |
| Pusar Bayu / Wind Vortex | 14 | 13 | 9 s | Draws nearby ordinary enemies inward. The centre bursts 0.38 s later. Guardians, charging enemies and committed attack warnings retain their positions. |
| Gong Langit / Sky Gong | 20 | 22 | 24 s | Leaves three pulses at the original position, 0.38 s apart. The pulses reach 2.4, 3.2 and 4.0 tiles and increase in strength. |

Each active rank after the first adds 17% to its damage multiplier and reduces its cooldown by 8% of the base cooldown. Spirit regeneration and potion controls are shared with the other classes. A new Pesilat knows the first active skill and starts with a shirt, trousers and the standard supplies. Personal drops use a precomputed pool of wearable gear. Weapon and offhand stats do not affect unarmed damage.

## Testing and tuning

- The first guardian pass cleared all encounters. Pesilat beat the final campaign guardian in 45.3 seconds with starter clothing. Pemburu took 58.2 seconds in the same test. Reducing innate damage growth from 0.38 to 0.21 per level gave Pesilat a time of 54.1 seconds while preserving early combo timing.
- At normal attack speed the four hits registered on simulation frames 5, 21, 37 and 59. Tests also covered whiffs, combo expiry, a hidden enemy competing for aim, walls, staggered pulses, guard success and expiry, and floor changes cancelling pending effects.
- The complete class roster cleared 80 ordinary practice duels, 12 mixed packs and 48 campaign and practice guardian fights. All four classes completed the six-guardian challenge. The Pesilat run took 1 minute 8.3 seconds after tuning. Six idle characters lost as expected. These are deterministic input simulations, not human difficulty ratings.
- Three additional generated campaign runs reached floor five with Pesilat. The movement bot prioritizes stairs and does not deliberately fight guardians.
- The HUD uses distinct words and filled or outlined shapes for every state. BrowserOS checked touch controls, the canvas meter and the DOM meter on a local test character with reduced motion. No visible button overlapped the meter at 320×180, 480×270, 568×320, 667×375, 844×390 or 1280×720.
- The sound hooks are driven by confirmed ability stages. Standard hits omit the generic impact sample for these moves to leave room for the dedicated audio cues. Critical hits keep the shared critical cue.

Run the dedicated checks with `node tools/pesilat-combat-test.mjs`, `node tools/pesilat-hud-test.mjs` and `node tools/pesilat-sound-test.mjs`. Run `node tools/boss-playtest.mjs` and `node tools/creature-playtest.mjs` for comparative combat runs. Use `node tools/autopilot.mjs 3 pesilat` to exercise generated campaign floors.

## Fresh campaign check

Eight unboosted characters played through floors one, two and three. Each started at level one with 99 health, 58 Spirit, no attribute points spent and only Palm Echo learned. Four dungeon seeds were each played with two input policies. One followed the stairs and fought nearby threats. The other sought at least eight kills per floor when possible. Neither policy equipped found items. Both selected the reach upgrade after floor two. The test reloaded the save after arriving on floor four.

| Result across eight runs | Observed |
| --- | ---: |
| Floor four reached | 8 / 8 |
| Level at arrival | 5–7 |
| Enemies defeated per run | 29–51 |
| Wearable items collected per run | 4–8 |
| Incoming hits across all runs | 186 |
| Palm Echo casts across all runs | 207 |
| Health or Spirit potions used | 0 |

These runs used route planning, held attack and reliable aim. A player who misses attacks, does not collect experience shards or takes several enemy attacks at once will have fewer resources. Level-ups accounted for full health and Spirit refills during these runs. To separate combat income from those refills, a second test ran for 30 seconds with 7 starting Spirit, no kills, no potions and no level-ups. At full contact, the player could cast Palm Echo 13 times. Swinging at empty air allowed three casts.

The first equipment review found named pieces with a floor requirement of 12 in the initial loot pool. Personal drops for Pesilat now respect that requirement while leaving the other classes' drop tables unchanged. The comparison reuses 720 generated samples covering depths 1–60. Run the campaign checks with `node tools/pesilat-campaign-test.mjs`.
