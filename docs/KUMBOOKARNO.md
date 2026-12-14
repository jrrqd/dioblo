# Kumbookarno, the sealed room

When a giant roars and masks chain the doors shut, watch his hands. Both fists on the ground mean a roll. Raised fists mean a quake.

| Tell | Response |
| --- | --- |
| Rage Roll / Gelinding Murka | Leave the lane sideways before the countdown ends. Retreating along it keeps you in danger. |
| Giant Quake / Hentak Raksasa | Run out of the circle. The rim includes the hero's contact radius. |
| Hands down after impact | Strike while he recovers. Damage increases by 25% during the opening. |
| Phase II | At half health he enrages on his next pursuit. The roll accelerates and his openings shorten. |

Three rubies on the health bar show how many heals remain. The first three hits that take him to 25% health or lower each spend one ruby and restore him to 75%, even on a lethal blow. His skin glows red and his rolls and quakes deal 25%, 50% and finally 75% more damage than their base values. The third bonus lasts until defeat. A heal preserves the current attack and its warning. After all three rubies go dark, finish him to break the seal.

Kumbookarno is an original, fictional wayang-inspired giant. He is separate from the six scheduled floor guardians. The encounter cannot replace a guardian duel or interrupt practice.

## Where he appears

Ordinary floors from depth 3 have a seeded 25% chance to reserve one eligible room. Small rooms, the entrance and the stairs are excluded. The roll is made per floor, so walking back through a doorway cannot reroll it. A player may miss the lair entirely. Unoccupied lairs exclude ordinary enemy spawns and environmental vents. A returning player can still encounter pursuers that followed them to the door.

The giant appears when a hero steps a tile into the lair. The barrier blocks walking, displacement and dashing out. Going back to the Kraton or descending cannot bypass the encounter. Defeat the giant to release the room. A single-player victory awards a named amulet even with a full bag, in which case it goes to the stash. Online rewards use the realm's shared loot and experience rules.

## Multiplayer and recovery

The server owns the lock, damage, progression and victory. A teammate outside may cross into the room to help. Floor descent is blocked while the fight is active. A disconnect leaves the ordinary online combat grace period in effect. A surviving hero can reconnect, and the seal persists. Online permadeath still applies.

An offline save resumes inside the sealed room with the giant's saved health and a fresh attack warning. Saving does not grant a victory. The solo character and online characters remain separate.

Refresh the browser before joining. An older open tab can show the previous giant artwork and a basic warning until refreshed. Existing pre-update online rooms start rolling for ambushes on a new floor.

## Testing

From the repository root, run the simulation checks with Node. The two Chrome checks require Playwright, desktop Chrome and a local static server at BASE_URL. The multiplayer browser check routes game requests to an isolated local service. It does not create characters on the public realm.

```sh
node tools/kumbookarno-test.mjs
node tools/giant-browser.cjs
node tools/giant-party-browser.cjs
```

Use the local scenario `?scene=game&class=satria&seed=2&depth=4&skills=3` for repeatable visual review. Move to the room centered on tiles 20, 34. The scenario is a temporary test character. Never use it for a save persistence test.
