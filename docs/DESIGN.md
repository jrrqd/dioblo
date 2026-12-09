# DIOBLO — Loka Kadhaton · Implementation Spec

This is the build-side companion to [`PROPOSAL.md`](PROPOSAL.md). The proposal
says *what* the game is; this file says *how it is built*, what each module
owns, and which traps were already paid for so they are not paid again.

The original implementation notes below document the first release. The current browser build supports four classes, eight appearances and two renderers. Current combat details are in the [HUD notes](COMBAT-HUD.md) and [Pesilat combat notes](PESILAT-COMBAT.md).

---

## 1. Shape of the thing

- The browser runs vanilla JavaScript ES modules directly from index.html. WebGL renders the courts and dungeons. Canvas 2D provides a fallback and draws the shared HUD.
- The game lays out the world and UI on a 480 × 270 logical grid. The display canvas scales the grid to the viewport. Gradients, text and painted sprites can draw at a higher backing resolution.
- The camera uses a 2:1 dimetric projection with a base tile measuring 20 × 10 logical pixels.
- Players can choose Indonesian or English text. The cinematic narration is in Indonesian.

### Module map

| File | Owns |
|---|---|
| `src/config.js` | Resolution, tile sizes, palette, combat/movement tuning, difficulty table |
| `src/art.js` | Sprite dispatch, painted art, procedural fallback sprites and footprint shadows |
| `src/iso.js` | `isoX`/`isoY`, `Camera` (project, unproject, pick, clamp), depth key |
| `src/gfx.js` | Pre-rendered biome tiles (24 floor + 8 wall variants per biome), wall faces, props, depth-sorted draw pass |
| `src/ui.js` | Pixel font rasteriser, panels, buttons, bars, vignette, `wrapText` |
| `src/input.js` | Keyboard/mouse state, edge-triggered `pressed()`, wheel accumulator |
| `src/save.js` | Versioned `localStorage`, `destroyCharacter`, `recordRun` |
| `src/audio.js` | Procedural Web Audio: slendro gamelan, genderang drums, sfx |
| `src/main.js` | Scene machine, fixed-timestep loop, error trap, boot modes |
| `src/lighting.js` | Half-resolution coloured light map, multiply compositing |
| `src/fx.js` | Particles, world-space blood decals, screen shake, floating numbers |
| `src/collision.js` | Circle-vs-tile, slide, `pushOut`, guaranteed-progress fallback |
| `src/pathing.js` | Budgeted A\*, no corner-cutting |
| `src/dungeon.js` | Seeded rooms-and-corridors generator, spawns, `validateFloor` |
| `src/items.js` | Affix rolling, pamor, sets, `charStats` |
| `src/classes.js` | Class definitions, `makeCharacter`, name pools |
| `src/skills.js` | Skill definitions and per-class trees |
| `src/entities/` | `player`, `enemy`, `projectile`, `pickup` |
| `src/scenes/` | `loading`, `title`, `classSelect`, `hub`, `game`, `credits` |
| `src/data/` | `items`, `lore`, `flavor`, `skills_text`, `monsters`, `biomes`, `blessings` |
| `src/diag.js`, `src/shot.js` | In-browser diagnostic runner and deterministic capture mode |

### Current hero artwork

Each of the eight appearances has four 25-pose sheets in assets/painted/heroes-cinematic/. The renderer warms the active hero’s travel, battle, evade and cast sheets. Instant skills start in their release pose. Dukun’s projectile and Pesilat’s delayed ground effects use the same release signal for the effect and its animation. Both renderers use the same facing and frame selection.

### Original procedural art pipeline

The reference project `mitallast/diablo-js` was studied for its **technique**. Its
sprites and tiles are extracted Blizzard Diablo 2 artwork, so they are not usable
and not copied — the art here is regenerated in our own code-drawn style. What was
adopted:

- **One sheet atlas per character.** `cols` is the frame count, `rows` is the
  state count (`idle`, `walk`, `attack`, `cast`, `hurt`, `dead`). `getSheet(id)`
  bakes it once, `getCell(id, state, frame)` slices it.
- **Eight frames per state, with per-state pacing** (`ANIM_TICKS`). An attack
  gets three ticks a frame so it snaps; an idle gets thirteen so it breathes.
- **Multi-variant ground tiles.** 24 floor variants and 8 wall variants per
  biome, selected by a deterministic hash of the tile coordinates, so the same
  floor always looks the same but no two tiles repeat.
- **Shadows derived from the sprite itself.** `getShadow(id)` reads the baked
  alpha footprint and produces a silhouette, the idea behind `diablo-js`'s
  `shadowmaker` tool. A blob shadow was the fallback when pixel access is
  unavailable.
- **Depth-sorted layered rendering** over tiles, walls, stations, props, actors.

At 480x270 the sprites stay 20x28, so motion had to be **bold** rather than
subtle: 2 px walk strides, 3 px attack lunges. Rotation and arbitrary scaling
of pixel sprites stay banned; death is a sink and a fade.

---

## 2. The pixel font

This is the single most load-bearing piece of UI code and it went through
three rewrites. The rules that finally made it work:

1. **Rasterise the real serif face at 4×, downscale with smoothing, threshold
   to 1 bit.** Any font becomes a crisp pixel font this way; a browser's own
   small text never will.
2. **Take the raster box from the font metrics, not from the ink of the string
   being drawn.** `fontBoundingBoxAscent`/`Descent` are constant for a face, so
   every label of a given size lands on the same baseline. Ink metrics are per
   string, so `"HP"` (no descenders) and `"Kiai"` (tall ascenders) would sit at
   different heights and the layout would jitter.
3. **No sideways morphological pass.** An earlier version dilated lit pixels
   one step left and right to rescue thin strokes. At 9 px that merged
   neighbouring letters: `"Mulai"` rendered as a solid bar. The only repair
   that survives is **hole filling** — a blank pixel with lit pixels directly
   above *and* below it becomes lit. That closes a broken stem without
   widening the glyph.
4. **Threshold at alpha 45, not 96.** A 1 px stem in the 4× raster covers only a
   quarter of a pixel once downscaled, so its alpha lands near 64. A high
   threshold deletes every thin stroke and 8 px labels become unreadable.
5. **Paint the drop shadow *under* the glyphs.** Painted on top, a +1/+1 black
   shadow at 60 % alpha ate the bottom of every small label.
6. **Never draw below eight pixels.** Dumping the rasterised glyphs as ASCII
   shows why seven was one pixel too low: the bottom row of every capital
   falls under the ink threshold, so `B` rendered as `###/####/##.#/##.#` with
   no baseline bar and `Z` lost its foot. Eight is the smallest size where the
   capitals keep their feet. `MIN_FONT_SIZE` is the floor for the whole game.
7. **The bold cut at eight pixels has no waist.** `B` rasterises as
   `####/##.##/##.##/##.##/##.##/####`, which is a `D` with a bar. The skill
   hotkeys are drawn at **ten** pixels for exactly this reason, and the nine
   pixel floor for HUD digits comes from the same dump: at eight the round
   bowls of `0`, `3`, `4` and `5` close up and `0/43` reads as one blob.

`textWidth`/`textHeight` measure the rasterised bitmap, so layout code can
measure exactly what it will draw. A label that has to fit inside a fixed box
should be **measured before it is drawn**, and shortened if it overflows — the
class cards do this with the skill list, because five skill names measured 145
pixels in a 140 pixel card.

---

## 3. Lighting

`src/lighting.js` keeps a half-resolution light map:

1. `begin(ambient)` fills it with the biome's ambient colour and switches the
   composite op to `lighter`.
2. Torch pools, the player's aura, and champion/boss auras are added as radial
   gradients.
3. `apply(ctx)` draws the map over the scene with `multiply`.

The consequence that matters: **the ambient colour is a multiplier, so its
value is the darkest the dungeon can ever be.** At `#3a3328` the floor sat at
23 % brightness and most of the frame read as solid black. The shipped ambient
is `rgb(82, 75, 59)` at depth 1, dimming by up to 30 % by depth 40, with a
player light radius of 126 and a vignette of 0.40.

Anything drawn *behind* the world has to be painted bright on purpose, because
the ambient multiply will crush it. The hub's courtyard floor is `#4a4234`
pre-multiply for exactly this reason.

---

## 4. The dungeon

Seeded rooms-and-corridors, Diablo-style:

- A deterministic `mulberry32` PRNG keyed by the floor seed. The same seed
  always produces the same floor.
- Rooms are placed with rejection sampling, connected by L-shaped corridors,
  then corridors are widened slightly so the floor is not all one-tile paths.
- Tiles are `VOID = 0`, `FLOOR = 1`, `WALL = 2`.
- `validateFloor()` checks connectivity from the entrance, that the stairs are
  reachable, and that spawns are on floor tiles.

### The two pathing traps

**Corner-cutting.** A\* allowed diagonal moves that the collision code could
not execute, so monsters and the autopilot wedged in doorways. A diagonal now
requires both orthogonal neighbours to be free.

**Blocked-move counting.** A slide-along-one-axis fallback can succeed
*without moving* when that axis is already at its target, so a "blocked"
counter resets forever and the walk hangs — which soft-locks a cutscene. Count
*progress*, not blocked attempts, and always guarantee termination.

---

## 5. Collision

Circle-vs-tile, not a 4-corner box. A 4-corner box wedges the player
permanently against wall corners.

`moveWithSlide` tries the full move; if blocked, tries X only, then Y only. If
neither moves the actor, it falls back to a tile-granularity step toward the
target, so there is always a way out.

`pushOut` (16 directions × 3 distances) resolves an actor that has ended up
inside geometry — used after teleports and when spawning.

---

## 6. Hard permadeath

Death deletes the character entirely: level, XP, stat and skill points,
equipped and carried gear, gold, blessings, and depth progress.

Two things survive, and they are the game's central decision:

- **Lumbung** (the granary) keeps **items only, no gold**. What you carry down
  is a gamble.
- **Cakra** (the honour ledger) records the legacy of a run — deepest floor,
  kills, bosses, gold, time — and grants **no power**.

One life only, but a *Mudah* assist exists for onboarding.

---

## 7. Scenes

### Loading
The first scene, and it does **real work**: it bakes every character sheet and
every footprint shadow and pre-renders all the biome floor and wall tiles,
two jobs per frame. The progress bar is therefore honest, and the first playable
frame does not stutter while the caches fill.

While it waits, it shows the logo, the current job in Indonesian, a rotating
Indonesian tip, rising embers, and two animated figures crossing the floor —
Satria and the PoCong. Both walkers loop inside the frame; an earlier formula
parked the second one at x=489 on a 480 pixel canvas, so half the time the
loading screen looked like it had a single sprite.

The scene holds for at least 0.9 s even when the work finishes first, so the
transition never flashes.

### Title
A diorama of the Kraton courtyard at night: layered stone, a horizon of temple
roofs, ten torches that breathe out of phase, and two things that have no
business being there (Kuntilanak and Penanggalan silhouettes). The menu sits
on top like a card laid over the scene. Settings open **in place** as an
overlay rather than as a separate scene.

### Class selection
Three character sheets. Each card carries the epithet, the tagline (wrapped to
the card width — drawn as one line it ran across all three cards), the base
stats, the weapon line, and the starting skill names. The name field sits on
its own row between the cards and the button row so nothing readable is ever
painted on top of a card.

### Kraton hub
The courtyard with five stations — **Kiai** (potions, blessing, sell),
**Lumbung** (stash, equip), **Kitab** (skills, respec), **Pintu Jelajah**
(descent, depth choice), **Gema** (codex, Cakra records) — plus a free
**Meditasi** shrine.

*A station must sit clear of the south wall.* The wall face is 26 px tall and
the tile diagonally behind a station at y = 18.5 covered all but the head of
the figure.

#### Panel buttons: layout owns them, the draw pass paints them

Each station opens a **panel**, and the panels are the only part of the game
the mouse drives. Every one of them used to be broken in the same way.

`layoutPanel()` rebuilt `this.buttons` from scratch every frame and registered
only the structural buttons: *Tutup*, the Kiai shop rows, *Akhiri Latihan*.
The buttons the player can actually see — **TURUN**, the L1..L6 floor buttons,
the three blessings, the stash and bag slots, the skill rows — were registered
inside the **draw** functions, which run *after* the hit test. The hit test
only ever saw the structural list.

The result: the gate could be seen and could not be clicked. Neither could
anything else in any panel. The hover highlight was computed against the
wrong list, so it was wrong too.

The fix is structural, not a patch: **layout owns the geometry and registers
every button; the draw pass only paints what the layout computed.** Each
panel stores its computed geometry on `this._lay` (button rectangles, floor
rows, item columns, skill rows), and the painter reads the same numbers. The
button that is painted is the button that is hit-tested, by construction —
layout and paint cannot drift apart because there is only one set of numbers.

Two more things fell out of the same rewrite:

- The **depth** is read at click time, not captured at paint time, so the
  floor the player picks is the floor they get.
- Every panel's close button now lives in its own **title bar**, on the same
  row as the panel title. The Kiai one used to sit across the greeting text,
  and the other four floated outside their panels in the corner of the screen.

### Game
Combat, skills, loot, XP, HUD, minimap, floor descent, death.

#### The skill row is a row of buttons

The dungeon HUD draws five skill slots, each a boxed hotkey letter with a
rank badge. They are **buttons**: hovering one lights its border up, and
clicking one casts that skill.

They were not always buttons. The dungeon scene had no mouse input at all —
skills were cast only from the keyboard — so five slots that looked exactly
like buttons did nothing at all when they were clicked. The player had no way
to tell that from a broken HUD.

The fix follows the same rule as the hub panels: **one source of truth for the
geometry**. `skillSlotRect(i)` is the only place the slot rectangle exists,
and both the painter and the hit test read it. The click goes through
`Player.useSkill(index)`, which is the same path the hotkey takes, so a mouse
player and a keyboard player get exactly the same skill.

Two refusals are spoken out loud rather than swallowed, because a slot that
does nothing when clicked reads as a broken button rather than as a skill the
character has not learned yet:

- *"Belum dipelajari: Sabet Ganda"* — the skill is at rank 0.
- *"Rohmu tidak cukup."* — not enough mana.

The big map and the inventory swallow clicks aimed at the skill row, so
opening a panel never casts a skill by accident.

The minimap and the big map paint the **tile grid**, not the room rectangles.
Painting only the rooms omitted the corridors, so the map read as a handful
of unrelated blocks.

### Credits
A slow upward column under a fixed header. The roll starts *filled*: the
scroll offset is initialised so the first line sits at the top of the content
area. Starting at zero put the entire column below the bottom edge, and the
screen opened on a black frame.

---

## 8. Performance

The rule here is the same as everywhere else in this project: **measure, do not
guess**. `tools/perf.mjs` drives the real game in real headless Chrome on a
synthetic clock and reports the cost of a frame, the distribution of frame
times, the number of canvas operations, and the allocation churn.

Three things it taught us, none of which were visible by reading the code:

**1. The periodic hitch is Chrome's canvas command buffer, not garbage
collection.** The dungeon showed a ~9 ms hitch on every sixth frame. The
indices of the slow frames were perfectly periodic (1, 8, 14, 20, 27, ...),
which rules out a collector. The period then scaled with the number of canvas
operations: the title scene flushed every 56 frames, the class select every 27,
the hub every 5.8, the dungeon every 6.2 — roughly 5,000 operations per flush
in every scene. Drawing nothing at all produced 0 % slow frames, which
confirmed the cost was in the draw and not in the harness.

**2. So the lever is the number of canvas operations per frame.** The biggest
offender was the minimap: `paintMap` repainted every tile of the floor grid
every frame, 755 `fillRect` calls, to redraw a picture that never changes. It
is now baked once per floor into an offscreen canvas and blitted. The dungeon
went from 823 `drawImage` + 787 `fillRect` per frame to 604 + 42.

**3. Off-screen tiles were being drawn.** The visible range is a generous
square in tile space, but the viewport is a diamond, so a large share of the
tiles in the range could not touch the screen. Each is now culled against the
exact footprint of the tile: a floor is a diamond 32 wide and 16 tall centred
on the projection, and a wall adds a 26 pixel face above it.

| Scene | Before | After |
|---|---|---|
| Dungeon frame | 2.57 ms | **1.80 ms** |
| Dungeon p95 | 9.5 ms | **7.1 ms** |
| Dungeon canvas ops | 1610 | **646** |
| Dungeon allocation | 16.9 KB/frame | **12.9 KB/frame** |
| Hub frame | 2.20 ms | **1.86 ms** |
| Title frame | 1.12 ms | **0.77 ms** |
| Class select frame | 1.18 ms | **0.80 ms** |

The title and class select gained most from baking the **vignette**: it was a
full-screen radial gradient rebuilt and re-evaluated across 129,600 pixels every
frame, for an overlay that never changes. It is now one sprite blitted with
`globalAlpha`, which is the same blend the gradient produced.

Other changes: the draw list is pooled, so the frame no longer allocates ~1,400
short-lived objects (the dungeon now allocates 24 % less per frame);
`Camera.project` writes into a caller-provided slot instead of returning a new
object; entity draws and blood decals reuse their own slots; decals are baked
into sprites rather than drawn as two path fills each; and the entity arrays
are compacted in place instead of through `filter()`.

**Every one of these was verified to be invisible.** The captures are
byte-reproducible (see below), so the culled build and the un-culled build can
be compared pixel for pixel: the dungeon, the hub, the class select, the
loading screen and the credits are **byte-identical**.

### The reproducible-floor bug

Verifying that required captures that can be compared, and they could not be:
the same seed produced a different dungeon every time. `dungeon.js` imported
`randInt` and `choice` from `config.js`, and those call `Math.random` — so the
"seeded" generator was seeded only in part. Every room, corridor, monster and
item used unseeded randomness. The generator now uses the seeded `mulberry32`
stream throughout, and the same seed produces a byte-identical dungeon.

---

## 9. Verification

The rule this project follows: **never ship a harness that passes while
checking nothing.**

| Command | What it proves |
|---|---|
| `npm run check` | Every file parses; no stray non-Latin characters; data contracts hold; every sprite id in the manifest exists |
| `npm run verify:gen` | 400 generated floors are valid (connectivity, spawn placement, stairs reachable) |
| `npm run headless` | The real game code boots against a DOM stub and survives every scene and class, with a continuous NaN guard |
| `npm run clicks` | The mouse actually works: every hub panel button and the dungeon skill row are hovered, hit-tested and pressed, and the world is asserted to have changed |
| `npm run autopilot` | A bot with A\* pathing descends, fights, loots and dies; the run is coherent end to end |
| `npm run diagnose` | Real headless Chrome: Web Audio, a real canvas, a real DOM, 1260 frames, 8 scene passes, zero errors |
| `npm run render` | Every scene actually **draws something** — lit-pixel count, distinct colours and ink spread per scene |
| `npm run shots` | Deterministic screenshots of every screen into `docs/shots/`, pixel-exact |
| `npm run perf` | Frame cost, frame-time distribution, canvas operation counts and allocation churn per scene, in real headless Chrome |

### The painted-but-not-clickable trap

The harness drove every scene, every class, three hundred floors and a real
dungeon run. It never pressed a button, because nothing else in the game is
driven by the mouse. So a button could be **painted** and still be dead, and
no test would notice.

That is exactly what happened. See *Panel buttons* in §7 for the bug and the
fix.

`npm run clicks` closes the gap. It drives the real game code against the
same DOM stub, moves the mouse onto a button, asserts the scene agrees that
the button is under the cursor, presses, and asserts the world changed:

```
  ok: TURUN on Pintu Jelajah is clickable and descends
  ok: the floor buttons are clickable and the picked floor is the one entered
  ok: every floor button is hit-testable
  ok: the Kiai shop is clickable
  ok: the blessing buttons are clickable
  ok: the Kitab skill rows are clickable
  ok: the Lumbung stash slots are clickable
  ok: the dungeon HUD skill slots are clickable and cast the skill
  ok: an unlearned skill refuses and says so
  ok: the big map swallows clicks aimed at the skill row
```

The test was checked against a build with the old registration put back: it
fails there, so it is a real test and not a rubber stamp.

One detail worth recording: the button list is rebuilt every frame, so a test
cannot compare button *objects* across frames — the objects are new each
time. The stable identity is the **index**, which is what both the painter and
the hit test use.

### Clicking in a real browser

`npm run clicks` proves the mouse works against the game code in Node. The
deployment is a different question, because there the click travels through
the browser's own event path: `PointerEvent` -> `canvas.getBoundingClientRect()`
-> the canvas-space coordinate -> the hit test.

The capture mode can carry a **real click**: `?click=182,197` dispatches a
genuine `PointerEvent` on the canvas at that canvas coordinate, on the frame
`?click=182,197@30` names. `?hover=196,236` parks the pointer there without
pressing, so a hover state can be photographed. The shot report then says
which scene the game ended up in, and how much mana the player has left, so
the claim is checkable against the deployed URL:

```
  ?shot=1&scene=hub&panel=pintujelajah&click=182,197&frames=240
    -> scene: "game"      the click landed on TURUN and the descent started
    -> scene: "hub"       the same URL with no click, as a control
    -> scene: "hub"       the same URL clicking empty space at 20,20
```

The third case matters: it shows the result is the button's doing and not the
page's. A click that lands on a button and a click that lands on nothing must
not look the same.

The same trick proves the skill row works in the deployed build. A skill
costs mana, so the mana figure in the report is the witness:

```
  ?shot=1&scene=game&class=satria&depth=1&seed=4242&skills=2&click=196,236
    -> mana=36.4      the click cast the skill: 40 - 6 cost + 2.4 regenerated
    -> mana=40        the same URL with no click, as a control
```

### The capture trap

Headless Chrome throttles `requestAnimationFrame` to roughly **one frame per
second**. Screenshotting the live loop produced pictures of a game that had
barely started — a credit roll that had scrolled three pixels, a dungeon that
had simulated a single frame.

`?shot=1&frames=N` drives the game on a **synthetic clock** for N fixed steps
and renders once. Captures are reproducible, and they show a game that has
actually been played for a while.

The second half of the trap is that **a page screenshot is not a canvas
screenshot**. Chrome stretches the layout viewport to the capture size and
resamples the 480x270 canvas, which turns clean one-bit text into vertical
streaks. The game was never broken; only the capture was. `tools/shots.mjs`
takes the pixels straight off the canvas with `canvas.toDataURL`, so the PNG is
exactly what the renderer produced.

This matters because the pixel font is the thing most likely to be judged as
"broken" when it is not. The two traps produced the same symptom — a screen
full of unreadable text — and had completely different causes. Reviewing a
capture at 1:1 is the only way to tell them apart.

### Captures have to be reproducible to be worth anything

A capture that changes every run cannot be compared to anything. The dungeon
captures therefore pass an explicit `seed`, and the floor generator was fixed
to honour it: `dungeon.js` had been importing `randInt` and `choice` from
`config.js`, and those call `Math.random`, so the "seeded" generator was
seeded only in part and the same seed produced a different floor every time.

With the generator fixed, a build and its predecessor can be compared pixel for
pixel. That is how the off-screen culling was proven invisible: the culled and
unculled builds produce **byte-identical** captures of the dungeon, the hub,
the class select, the loading screen and the credits.

`tools/perf.mjs` drives Chrome over the DevTools Protocol rather than using
`--virtual-time-budget`, because under virtual time `performance.now()` returns
VIRTUAL time, which does not advance during synchronous JavaScript — every
frame measured 0 ms. The operation counts were real; the timings were
fiction.

`App.resize()` repaints immediately, because setting the canvas size clears
it — otherwise a window resize (or a capture taken after the layout settled)
showed a black frame.

### The corruption trap

Long single-shot writes of prose arrive with stray Korean, Chinese, Cyrillic
and Thai characters spliced into the Indonesian. `tools/check.mjs` scans every
file for characters outside the allowed set and fails on any hit.

Latin-word splices (`"potong"` inside `"dipotong"`) are not caught by that
scan and have to be read by eye.

---

## 10. Known limits

- The art is **drawn in code**, not painted. It keeps 23 characters visually
  consistent and ships with zero binary assets, but it is not hand-pixeled
  sprite art.
- The Empu blacksmith station (re-rolling and socketing) is deferred to the
  "Full" prep tier by decision D3.
- Audio needs a user gesture before it will start, per browser policy.
- The game is a single-player local build. There is no account system and no
  server.
