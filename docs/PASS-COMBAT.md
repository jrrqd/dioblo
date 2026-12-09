# Guardian footwork and ranged combat

Updated 9 December 2026. The capture below follows one Pemburu in Buto Ijo’s Terjang Rimba drill. The hunter walks to the jade tracks, clears the marked lane and gets the existing 25% damage opening when the guardian finishes charging.

![Three consecutive states of the same guardian drill. The hunter starts in the warning, walks sideways to clear it, and ends beside the recovering guardian.](shots/guardian-footwork.jpg)

## Guardian decisions

- **Report the player’s actual exposure.** The bilingual boss panel reads the same locked zones and visibility polygon used by damage. Its arrows point inward when the current attack covers the hero and outward when the hero clears it. The charge continues to report the unspent part of the lane as the guardian moves. This cue only describes that guardian’s current attack.
- **Keep time visible during counterattacks.** A shrinking recovery bar accompanies the existing tenths-of-a-second readout and damage bonus. Windups fill the bar, rushes advance it with actual distance travelled, and recovery drains it. None of these cues change attack timing.
- **Teach a movement response during a named drill.** Jade footprints mark one reachable exit while the player stands in danger. The drill searches 16 walking directions, tests the caster’s wall-clipped shape with clearance around the destination, and sweeps the hero’s shoulder width through the terrain. An exit must be reachable at the character’s normal walking speed before impact. Reaching safety, running out of time or ending the cast removes the tracks. Campaign encounters and the six-guardian timed run retain the unaided fight. The tracks stay static under reduced motion.

## Projectile decisions

- **Give contact order to the flight path.** Player and enemy shots sweep their travelled segment against bodies and stop at the first obstructing tile edge. A final partial frame still travels its remaining lifetime. A target’s circle can extend around cover, so contacts also check the short line back to its center.
- **Make upgrades obey the same geometry.** Piercing hits arrive from near to far regardless of spawn order. A bouncing missile selects a living target it can reach through open terrain and uses the remaining part of its tick. The hit set prevents a stacked formation from receiving the same projectile repeatedly. Homing uses elapsed time for the original 60 Hz turn strength. The second dart in an echo volley stays hidden and stationary until its own release.
- **Keep weapons recognizable in both renderers.** Pemburu darts have bamboo shafts, fletching and colored leaf points. Spirit bolts have a luminous central facet; fire volleys have swept, pointed embers. Their wakes follow the actual travelled path through turns. With five trail points, the full-detail WebGL mesh now submits 8–10 triangles per missile. The previous mesh submitted 75. The basic silhouettes remain visible at low quality and under reduced motion.

## Verification

| Coverage | Evidence |
| --- | --- |
| Projectile travel | `node tools/projectile-path-test.mjs` covers starting overlaps, a tangent and a miss, final-frame travel, walls and corners, protected targets, near-to-far hits, a ricochet, a delayed echo, and finite render geometry for all three forms. Cases run at 15, 60 and 120 Hz and with a one-second step. |
| Guardian geometry | `node tools/boss-fight-test.mjs` passed 24 moves, 11,520 comparison samples between drawn warnings and collision, and 560 walkable escapes. |
| Practice guidance | `node tools/boss-presentation-test.mjs` walks a real Pemburu from inside each of the 24 patterns to the indicated destination and verifies zero damage after release. The test covers both languages, the moving charge and its recovery countdown. |
| Ordinary encounters | `node tools/creature-tactics-test.mjs`, `node tools/encounter-test.mjs` and `node tools/creature-playtest.mjs` passed. The control-driven playtest cleared 80 creature duels and 12 mixed formations. |
| Campaign and duel flow | `node tools/boss-playtest.mjs` and `node tools/headless.mjs` passed. |
| Real browser | `node tools/guardian-browser.cjs` renders three stages of every move in desktop WebGL, forced Canvas and reduced-motion WebGL. A separate live walk-through on desktop and landscape-phone Chrome registered the Indonesian in-path, clear and recovery states in order, with zero hits. The screenshot above comes from that simulation. |

Automated duels establish reachability and rendering behavior. Their completion times do not measure a human player’s difficulty.

## Dungeon body contact

Heroes and living monsters have circular footprints. Movement sweeps the full displacement against tile faces, corners and nearby bodies, then slides along the first contact. Committed ground charges stop along their advertised line. Knockback uses the same sweep, and Lunging Kaki hits each opponent once per cast. Bosses occupy a wider footprint than ordinary monsters.

Pillars, chests, urns, rubble, banner poles, standing torches and Tirta basins have footprints at their visible bases. Loose drops, bones, defeated monsters and descent circles remain passable. The Pesilat's Langkah Kabut retains its described ability to pass through a formation and reforms in the last clear space. Guardian drills check the full route around the boss before showing an escape marker.

The targeted checks run with `node tools/actor-collision-test.mjs`. Additional simulations covered 576 generated creature routes, 24 guardian drill exits, 48 active guardian victories and eight fresh three-floor Pesilat campaigns. The campaign bot uses the same scenery footprints for its waypoints so its route follows accessible ground.
