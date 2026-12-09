# DIOBLO — Loka Kadhaton · Design Proposal

> A Diablo-style action-RPG roguelite set in the sealed heart of Javanese myth.
> Original design proposal, 24 October 2026. For the current four classes, combat HUD and gameplay videos, see the [project README](../README.md).

---

## 0. TL;DR

A browser action-RPG where you play a **Satria** (melee), **Pemburu** (ranged), or **Dukun** (magic) descending
endlessly into **Loka Kadhaton** — the corrupted inner sanctum beneath the Kraton where the royal heirlooms
(*pusaka*) are kept. You prepare in the Kraton courtyard, then descend, killing hantu for loot and levels,
forever. The look, feel, and moment-to-moment design follow the proven Diablo recipe exactly (isometric 2.5D,
pooled torchlight, gore, cursed loot, endless descent) — reinterpreted through Indonesian folklore and material
culture. The game is **100% in Indonesian**.

**The single strongest thing about this concept:** Indonesian myth is already a *dungeon-crawler's bestiary*.
Kuntilanak (childbirth ghost who lures men), Penanggalan (a flying head trailing entrails), Pocong (a corpse
wrapped in a shroud that hops), Genderuwo (a hairy shapeshifting brute), Nyai Roro Kidul (Queen of the Southern
Sea). These are not reskins of Diablo monsters — they were *already* dungeon monsters, in oral form, for
centuries. I am sourcing directly, not inventing.

---

## 1. Game identity

| | |
|---|---|
| **Title** | **DIOBLO — Loka Kadhaton** |
| **Tagline** | *"Turunlah ke pusat dunia yang tersegel."* (Descend into the sealed heart of the world.) |
| **Genre** | Action-RPG / roguelite (Diablo lineage), isometric 2.5D |
| **Language** | Indonesian — UI, lore, items, skills, all in-game text |
| **Platform** | Web (desktop keyboard/mouse + touch), deployable to Vercel |
| **Session** | 5–20 min per run; runs are endless and resumable |
| **Title pun** | "DIO" + "BLO" — *di* + *ablo*; **Loka** = realm/world, **Kadhaton** = the innermost sacred layer of the Kraton where the *pusaka* are stored |

### 1.1 Why "Kadhaton" is the right dungeon name

In the Yogyakarta Kraton, space is arranged as concentric layers, and the innermost one — **Pelataran Kedhaton** —
is where the royal heirlooms (*pusaka*) are kept. Javanese cosmology (Triloka) divides the cosmos into **Kahyangan**
(gods, above), **Marcapada** (humans, middle), and **Alamul Lelembut** (spirits, below) — all three interlocking.

So the dungeon is literally: *the deepest, most sacred place under the world, where the things that hold the
universe together are kept — and they have gone wrong.* The pusaka are corrupted; the hantu have flooded in;
the descent goes down through the layers toward **Batara Kala**, the god of death who eats the world.

Every zone name comes from that descent. No arbitrary fantasy vocabulary needed.

---

## 2. The Diablo recipe — what we copy, and how it maps

You said *"a proven method, no need for reinvention."* Agreed. Here is the exact Diablo 1/2 feature list we
replicate, and the Indonesian translation of each. This is the spec, not a vibe.

| Diablo mechanic | How we do it | Indonesian skin |
|---|---|---|
| **Isometric 2.5D** | 2:1 dimetric projection, billboard sprites, depth-sorted, raised wall faces | — |
| **Pooled torchlight** | Dynamic coloured light map: torches warm orange, cold blue, poison green | Obor, obor |
| **Darkness & light radius** | Player carries a small aura; the map is dark beyond it | Cahya / nur |
| **Gore** | Blood decals that persist on floors, blood splatter on hit, dismemberment on elite death | Darah |
| **Muddy stone & bone floors** | 3–4 tile biome sets with blood/rubble overlays | Lantai batu, tulang |
| **Loot piles** | Items drop to the floor with a rarity-coloured glow; compare tooltip on hover | Tumpukan loot |
| **Magic item affixes** | Base type + prefix + suffix, rolled by item level | **Pusaka** |
| **Rarity colours** | Putih / Biru / Kuning / Merah (white/blue/yellow/red) | — |
| **Unique monsters** | Named champions with modifiers (Extra-fast, Immune, Aura…) |_pending_ |
| **Corpse piles & blood** | Dead enemies stay on the floor as corpses | Mayat, tumpukan jenazah |
| **Town hub** | Safe screen with NPCs, shop, stash, skill reset | **Kraton / halaman kraton** |
| **Town portal / descent gate** | Choose your entry depth | **Pintu Jelajah** |
| **Potions & belt** | Belt row of 4 quick slots, hotkeys 1–4 | Sabuk / Prepare |
| **Experience orbs** | Shards that fly to you on pickup | _Serpihan jiwa_ |
| **Level-up + skill tree** | Stat points + skill points, 3 trees | Kitab |
| **Endless descent** | Floors keep coming, difficulty scales | Turun tanpa akhir |
| **Screen shake + hit flash** | On impact | — |
| **Inventory overlay panel** | Diablo-style bottom panel, tabs | Lumbung |

**What we deliberately do NOT reinvent:** no twin-stick shooter mechanics, no open-world, no skill-tree redesign,
no "modern" UI. Diablo 1's panel layout, its belt, its colored item text, its light radius — all of it is the
proven method and it works.

---

## 3. Screens

### 3.1 Title screen
- Animated background: a slow parallax of the Kraton courtyard at night, torches flickering, a **genderang**
  drumbeat fading in, mist across the floor.
- Logo: **DIOBLO** in a blood-etched gold serif; **LOKA KADHATON** beneath in smaller letter-spaced caps.
- Menu: **Mulai**, **Pilih Kelas**, **Kredit**, **Kontrol**, **Pengaturan**
- Idle flourishes: a **Kuntilanak** silhouette drifts across the background; a slow **Penanggalan** head floats
  in the far darkness, its entrails trailing.
- All transitions are fades through black with a low ritual drum hit (not a slide).

### 3.2 Menu screen — the Kraton (this is the "prepare" phase)
A full-screen isometric courtyard of the Kraton at night. The player character stands in the centre and walks
between NPC stations. **This is not a menu screen with buttons — it is a place.** That is the Diablo town
experience, and it is the whole point of "prepare before entering".

| Station | NPC | Function |
|---|---|---|
| **Pandai Besi** | **Empu** (kris smith) | Identify items, socket gems, re-roll affixes, upgrade. The real *empu* is a smith who folds blade-steel dozens of times and reads occult texts — perfect in-world enchanter. |
| **Kiai** | **Kiai** priest | Buy potions & scrolls, sell junk, choose a **Berkat** (run blessing) |
| **Lumbung** | Storage | Stash, equip, compare, salvage items into **Kembang** (materials) |
| **Kitab** | Scroll shelf | Spend skill points, respec |
| **Pintu Jelajah** | Gatekeeper | Open the descent. Choose entry depth. |
| **GEMA** | **Padra** elder | Lore, bestiary, run history, leaderboard |

Also here: the **Meditasi** shrine (free full Roh/mana restore), so preparation is genuinely worth it.

### 3.3 Class selection screen
Three panels on a dark stone backdrop, each with a live animated character (idle animation, signature weapon),
name, title, a lore paragraph, a stat readout, and a skill list preview.

- **SATRIA** — "Penjaga Ambang" (Keeper of the Threshold)
- **PEMBURU** — "Buruwan Rimba" (Forest Hunter)
- **DUKUN** — "Pengikat Roh" (Binder of Spirits)

Also on this screen: name entry, a small **Stat Preview** strip (Daya / Vitalitas / Fokus), and a
**"T forkl" difficulty** note. A "Acak" (random) button rolls a class for the impatient.

### 3.4 Credit screen
Scrolling gothic credits on a black field with a slow drifting constellation of hantu silhouettes.
Sections: **DIOBLO**, **Karya**, **Aset & Lisensi**, **Inspirasi Mitologi** (with the real folklore sources —
this is a respectful nod, not a disclaimer), **Musik**, **Kredit Teknis**.

**Important:** the folklore section will cite actual traditions (Kuntilanak, Pocong, Genderuwo, Nyai Roro Kidul)
and name the regions they come from. Indonesian folklore is living cultural heritage, and the *empu* / *kris* /
*sumpit* elements are UNESCO-listed traditions. Treating them as sacred-object lore rather than generic spooky
props is both respectful and makes the world feel researched.

### 3.5 In-game screens
Character panel (I), Inventory (part of it), Skill tree (K), Map (Tab), Level-up, Pause, Death, Floor-transition.

---

## 4. The three classes

All three are **fully playable**, with a distinct primary attack, 5 skills, a passive, and a class-exclusive
mechanic. Balance target: they are genuinely different, not reskins.

---

### 4.1 ⚔️ SATRIA — Melee

**Fiction.** A warrior of the Kraton court, trained in **pencak silat**. Wields the **keris** — the asymmetric,
winding Indonesian dagger (UNESCO intangible heritage, 2008) — and a **tombak**. Fights in the *jurus* stance.
The keris is not just a weapon: it is a spiritual object, and a Satria's blade carries a *pamor* (metal pattern)
that grants its power. **This becomes the item system for the melee class.**

| Stat | Value |
|---|---|
| HP | 120 (highest) |
| Roh (mana) | 40 |
| Armor | 24 (highest) |
| Damage | 12–16 |
| Move speed | 1.00× |
| Melee reach | 1 tile |

**Primary — `Sabet`:** 3-hit crescent arc combo. Each successive hit widens the arc and adds a step forward.
The 4th hit is a full spin (360°, hits everything).

**Skills**
| # | Skill | Lv | Effect |
|---|---|---|---|
| 1 | **Sabet Ganda** | 1 | Second, wider arc. Costs Roh. |
| 2 | **Lunging Kaki** | 4 | Dash-strike forward, damage along path, 8f i-frames. |
| 3 | **Tahan Diri** | 9 | 4s: +armor, reflect 25% of damage taken. |
| 4 | **Sabuk Angin** | 14 | Whirlwind, hits all around, pulls enemies inward. |
| 5 | **Kris Sembah** | 20 | Sacrifice current HP for 8s of +60% damage & +25% attack speed. |

**Passive — `Benteng Karung`:** +8% dodge chance; below 30% HP, +20% move speed (Diablo's "panic" state).

**Class mechanic — `Pamor`:** a Keris's *pamor* (the layered metal pattern forged by the empu) is a rolled affix
that grants a passive effect — *pamor wos wutah* (life), *pamor kebes* (lightning), *pamor larat* (leech), etc.
A Satria can therefore build a genuine passive stacking build off one weapon. This is a Diablo-style "one item
defines your run" and it is culturally *correct* — the pamor is real kris lore.

**Visual:** layered *beskap* shoulder wraps, batik *dodot* skirt, **blangkon** headwrap, gold-plated **sumping**
waist guard. Indigo + crimson + gold leaf.

---

### 4.2 🏹 PEMBURU — Ranged

**Fiction.** A hunter of the deep Sumatran and Central Javanese forest. Uses the **sumpit** (blowpipe — the
Javanese name was *tulupan*; the Dayak call theirs *sumpitan* and shoot poisoned darts accurate to ~25 m) with
**darah** poison, plus the **panah** (bow — Javanese archery is UNESCO-listed). Travels with a **kera**
(monkey) companion.

| Stat | Value |
|---|---|
| HP | 85 (lowest) |
| Roh | 70 |
| Armor | 12 (lowest) |
| Damage | 9–13 per dart, fast fire rate |
| Move speed | 1.15× (fastest) |
| Range | 7 tiles |

**Primary — `Tembak`:** rapid dart fire. Hold to keep shooting. Each dart applies **racun** (poison) stacks.

**Skills**
| # | Skill | Lv | Effect |
|---|---|---|---|
| 1 | **Biji Ular** | 1 | Charged dart: heavy poison DoT + slow. |
| 2 | **Lompat Pohon** | 4 | Leap backward; leaves a decoy that draws enemy aggro for 3s. |
| 3 | **Jaring Laba-laba** | 9 | Ground trap: snares all enemies in radius for 3s. |
| 4 | **Panah Angin** | 15 | Piercing charged arrow, hits a line, heavy knockback. |
| 5 | **Kawanan Kera** | 22 | Summon 2 Kera companions that throw darts and **auto-collect loot**. |

**Passive — `Mata Elang`:** +18% crit chance; crits apply extra poison stacks.

**Class mechanic — `Kera`:** the monkey companion. At Lv22 he joins you permanently, picks up gold and items
automatically (solving the tedium of looting without losing the ARPG feel), and throws small darts at your
target. He is also the game's mascot — a good art investment with real mechanical payoff.

**Visual:** moss-green hooded cloak, woven rattan and bamboo gear, bamboo dart quiver, a monkey on the shoulder.

---

### 4.3 🔮 DUKUN — Magic

**Fiction.** A **dukun** / **pawang** — a binder of spirits, healer and curse-weaver. Carries **pusaka**
(talismanic heirlooms) and **jimat** (amulets), and speaks **mantra** to bend *jiwa* (soul energy).

| Stat | Value |
|---|---|
| HP | 75 (lowest) |
| Roh | 150 (highest) |
| Armor | 10 (lowest) |
| Damage | 16–24 per spell |
| Move speed | 0.95× (slowest) |
| Attack type | Homing soul bolts |

**Primary — `Panggil`:** homing bolt of soul energy. Costs Roh. Projectiles seek.

**Skills**
| # | Skill | Lv | Effect |
|---|---|---|---|
| 1 | **Kembang Api** | 1 | Cone of fire, burns over time. |
| 2 | **Teluk** | 6 | Mud pool AoE: slows enemies, deals DoT. |
| 3 | **Rantai Roh** | 12 | Chain lightning: arcs between up to 5 enemies. |
| 4 | **Jangkar** | 18 | Roots enemies in place and drags them toward you. |
| 5 | **Panggil Penanggalan** | 26 | Summon a Penanggalan that orbits you and attacks your target. |

**Passive — `Jimat Aktif`:** your equipped **jimat** (amulet) determines your secondary element — fire, cold,
lightning, or poison — and grants a flat effect while worn.

**Class mechanic — `Roh`:** mana with real scarcity. Roh regenerates slowly, and only **Meditasi** at the Kraton
restores it fully for free. This makes the hub preparation phase mechanically meaningful for the Dukun
specifically: a Dukun who did not meditate descends with half a spellbook.

**Visual:** grey-green layered robes, copper and bone charms, an **udeng** headcloth, a ring of small bells, and a
floating jimat talisman orbiting the hand.

---

## 5. Dungeon generation — the endless procedural core

### 5.1 Floor generation algorithm
Per floor, in order:
1. **Place rooms** — randomized rectangular rooms, rejected on overlap (Diablo-like: open rooms + corridors, *not*
   a grid maze).
2. **Connect** — build an MST over room centres, then add ~15% extra corridor edges so the map has loops
   (a pure tree makes backtracking feel bad).
3. **Corridors** — L-shaped, 1–3 tiles wide, carved between rooms.
4. **Assign roles** — entrance room, **boss room** (max graph distance from entrance), **treasure room**
   (dead-end, behind a shrine gate), **shrine room** (heal fountain / buff), and optional side rooms.
5. **Decorate** — floor/wall tiles from the biome set, torches on walls at regular intervals, pillars, rubble
   heaps, bone piles, corpses, urns, hanging roots, blood decals.
6. **Populate** — monsters drawn from a depth-weighted table; elites; loot piles; prop chests.
7. **Validate** — assert the entrance reaches every room, no spawn is inside a wall, the boss room is reachable.

### 5.2 Depth bands (biomes)
| Depth | Zone | Feel |
|---|---|---|
| 1–5 | **Reruntuhan Kuil** — Temple Ruins | Open stone halls, broken pillars, warm torchlight. Teaching zone. |
| 6–12 | **Goa Nangka** — Jackfruit Cave | Roots and stone, dripping, cold blue light. |
| 13–20 | **Sumur Abadi** — The Eternal Well | Waterlogged stone, green poison light. |
| 21–30 | **Akar Prahara** — Roots of Deluge | Dense root tangles, red light, tight corridors. |
| 30+ | **Kadhaton Murni** — Pure Kadhaton | Gold and bone, everything else at once. Endless escalation. |

Biome changes every 5 floors so the descent has visible rhythm. Tile sets and palettes per band.

### 5.3 Endless scaling
- Room count and monster count scale with depth (diminishing returns past ~15 floors to protect perf).
- Monster **HP/damage multipliers** scale linearly; **item level** scales linearly.
- Every 5th floor: **champion floor** — a named unique monster + a mini-boss.
- Every 10th floor: **Lord floor** — a multi-phase boss with adds.
- Floors never end. The player descends until they die or quit.

### 5.4 Dash-depth (the classic roguelike hook)
At the **Pintu Jelajah** you may enter at floor 1, or skip ahead to any previously-reached depth. Skipping floors
raises the loot tier but multiplies monster difficulty. This is the "risk/reward" decision that makes the prep
phase interesting, and it comes straight from established roguelike practice.

---

## 6. Loot & the Pusaka system

### 6.1 Item types
**Weapon** — Keris, Tombak, Cakra, Sumpit, Panah, **Senapan** (later)
**Offhand** — Tameng (shield), Jimat (amulet), Cincin (ring), Kalung
**Armor** — Baju (chest), Celana, Sepatu, Topi
**Consumable** — Obat (HP), Bai (Roh), Penawar (antidote), Tikar (buff), Jurus (scroll of a skill)
**Misc** — Kembang (materials), Koin (gold)

### 6.2 Rarity
| Tier | Name | Affixes | Colour |
|---|---|---|---|
| 0 | **Putih** | 0 | white |
| 1 | **Biru** | 2 | blue |
| 2 | **Kuning** | 4 | yellow |
| 3 | **Merah** | 6 + unique effect | red |
| — | **Warisan** (set) | 2–3 pieces, set bonus | green |

### 6.3 Affix rolling
Base type + N affixes, rolled from a pool filtered by **item level = floor depth**. Prefix + suffix naming
produces names like **"Keris Cakar Naga"**, **"Cincin Kutukan Ratu Kidul"**, **"Tombak Baja Ambes"**.

Affix categories: Daya (damage), Kecepatan, Ketahanan, Armor, Kebal Sihir, Kritis, Nyawa, Roh, Radius, PengXJ.

**Keris special:** kris carry a **pamor** affix with named real patterns (*pamor wos wutah*, *pamor kebes*,
*pamor larat*, *pamor wukir*…) each granting a passive. Gated to Satria, but usable by anyone.

### 6.4 Loot feel (Diablo rules)
- Items drop on the floor as a **pile with a rarity glow**; hover shows a **compare tooltip** (current vs. new,
  green/red deltas).
- Gold drops as coins that fly to you.
- The Kera companion auto-collects (Pemburu), otherwise you walk over them.
- Monsters sometimes drop **chests** (peti) with better rolls.

---

## 7. Progression

- **XP** from kills, scaled by monster tier. Shards fly to you.
- **Level up:** +max HP, +max Roh, +1 **point** to a stat, +1 **skill point**.
- **Stats:** **Daya** (Strength, → damage & armour), **Vitalitas** (→ HP), **Fokus** (→ Roh & crit).
- **Level cap 60**, then **Karma** points for small permanent bonuses (Diablo's paragon board).
- **Skills:** 5 per class, 5 ranks each, unlocked at levels 1/4/9/14/20. Respec at the Kitab.
- **Blessings (Berkat):** at the Kiai, choose 1 of 3 random run-only blessings before descending. This is the
  roguelite spice that makes each run feel different — e.g. *"Darah flowed faster: +30% HP"*, *"Bayangan
  doubled: +1 projectile"*, *"Pelars: enemies drop 40% more gold"*.

---

## 8. Bestiary (all source-verified Indonesian folklore)

Nothing here is invented. Each entry is drawn from a real regional tradition.

| Depth | Monster | Behaviour | Folklore basis |
|---|---|---|---|
| 1+ | **Tuyul** | Tiny, fast, blinks, steals gold off the floor | Invisible baby ghost that steals children |
| 1+ | **Pocong** | Slow hopper, shroud-wrapped, high HP, no ranged | Corpse in a tied white shroud; moves by hopping |
| 2+ | **Jenglot** | Tiny, drains HP on hit, hard to see | Tiny being that feeds on blood |
| 3+ | **Genderuwo** | Brute, huge, shapeshifts, hurls stones, high HP | Hairy forest spirit, muscular, ape-like |
| 4+ | **Penanggalan** | Floats, erratic flight, grabs and drains | Flying head trailing entrails |
| 6+ | **Mamat** | Caster, drinks blood, curse damage | Underworld witch who drinks blood |
| 8+ | **Sintren** | Fast, trance-dances, summons lesser spirits | Enchanted trance dancer with magical power |
| 10+ | **Susuk** | Haunter, drains, applies curse DoT | Curse-hair witch |
| 12+ | **Wewe Gombel** | Heavy, sits on your chest and immobilises | Hides kidnapped children; sits on victims |
| 14+ | **Keong Emas** | Rare guardian of a treasure chamber | The Golden Beetle guarding the sun's treasure |
| Boss | **Sundel Bolong** | Multi-phase; the hole in its back | Kuntilanak variant with a hole in her back |
| Boss | **Bujang Ganong** | Shadow-puppet caster, summons | Powerful Javanese shadow-puppet figure |
| Boss | **Nyai Roro Kidul** | Endgame: serpent-mermaid form, soul drain | Queen of the Southern Sea |
| Boss | **Batara Kala** | Final: devours the world; time and death | God of death/time in Javanese myth |

**Champions (uniques):** named elites with modifiers, e.g. *"Pocong Peni Arang"* (Poison), *"Genderuwo Si
Keras"*, *"Penanggalan Mata Tunggal"* (Extra-fast). Modifiers: **Cepat**, **Tahan**, **Kebas Sihir**, **Kebal
Racun**, **Aura Api**.

---

## 9. Death & persistence — **DECIDED: Option B, hard roguelike**

**Death deletes the character entirely.** No respawn, no second chance, no carried power. The run is over.

**What dies with the character:**
level · XP · stat points · skill points · all equipped gear · all carried items · **gold** · blessings ·
dash-depth progress · the run counter.

**What survives: the Lumbung granary.** The Kraton's stash is *the Kraton's*, not yours — items banked there
outlive the character that banked them. It holds **items only; no gold.**

This is the rule that makes the hub matter under hard permadeath, and it produces the central decision of the
game: **what do you take into the dark?** Bank your good gear and descend with a token loadout (safe but poor),
or carry everything and risk losing it all (rich but fragile). The stash is the risk bank, not a reward bank.

**Cakra — the honour ledger.** Because a hard-permadeath game must still leave a mark, the Kraton keeps a
per-character **Cakra** (seal) recording your legacy: deepest floor reached, kills by class, bosses felled,
total gold earned, time survived. It grants **no power whatsoever** — it is a scoreboard, not a meta-tree. You
die and you are forgotten, but the record of how far you got remains on the wall.

**Difficulty assist.** Hard permadeath plus a deep game is a wall for new players, so a **Mudah** assist exists
as an unlock: an extra life at the temple per run (*bukan immortality — one resurrection, and the run is marked
as unclean on the Cakra*). Restrained on purpose: it opens the game to newcomers without turning it into
roguelite.

**Onboarding.** Because death erases everything, the first run must teach the loop. The Kraton hub is safe and
has no fail state, the first two floors are tuned gently, and the **Kiai warns you** before you open the
Pintu Jelajah: *"Kembalilah, atau jangan kembali sama sekali."*

---

## 10. Tech stack & architecture

### 10.1 Stack — matches this machine's proven house pattern
- **Vanilla JavaScript, ES modules, Canvas 2D. Zero runtime dependencies. No build step.**
  Matches `jackys-quest` and `ichivania` in this workspace: open `index.html`, it runs. No npm, no bundler,
  no framework, no network dependency.
- **Internal resolution 480×270**, integer-scaled, `image-rendering: pixelated`. Fits 16:9, leaves room for the
  Diablo-style HUD bar, and is cheap enough for Canvas 2D at 60fps.
- **Isometric projection:** 2:1 dimetric — `sx = (tx-ty)·16`, `sy = (tx+ty)·8`, sprite billboards with a
  48px wall face. Diablo 1's exact scheme.
- **Lighting:** half-res offscreen light-map canvas, radial gradients composited with `lighter`, then multiplied
  over the scene. Diablo 2 style coloured light.
- **Rendering budget:** tile chunks cached to offscreen canvases; only visible chunks redrawn; entities culled
  to the viewport; depth-sorted once per frame.
- **Save:** `localStorage`, versioned schema, one key.
- **Audio:** procedural Web Audio (no asset files) — a **gamelan**-flavoured ambient drone, boss **genderang**
  drums, and synthesized SFX. The house pattern already does this well.

### 10.2 File layout
```
dioblo/
├── index.html              the whole shell · one canvas · one module import
├── vercel.json             static deploy config (no build step)
├── src/
│   ├── main.js              boot · fixed-timestep loop · scene machine · fade transitions
│   ├── config.js            constants · palette · combat tuning · depth tables
│   ├── input.js             keyboard · mouse · touch
│   ├── save.js              versioned localStorage persistence · destroyCharacter · recordRun
│   ├── audio.js             procedural gamelan ambient + genderang drums + SFX
│   ├── art.js               parametric pixel rigs · per-character sheet atlases · silhouette shadows
│   ├── gfx.js               iso draw primitives · 24 floor + 8 wall variants per biome · depth sort
│   ├── iso.js               projection · camera · tile picking · clamp
│   ├── lighting.js          half-res light map · flicker · radius falloff · multiply pass
│   ├── ui.js                pixel-font rasteriser · panel · button · tooltip · bar · wrapText
│   ├── scenes/loading.js    boot scene: real baking work, honest progress bar, Indonesian tips
│   ├── fx.js                particles · blood decals · screen shake · floating numbers
│   ├── collision.js         circle-vs-tile · slide · pushOut · guaranteed-progress fallback
│   ├── items.js             affix tables · generation · pamor · sets · charStats
│   ├── skills.js            skill definitions + ranks per class
│   ├── classes.js           class definitions · stats · progression · name pools
│   ├── dungeon.js           floor generator · validator
│   ├── pathing.js           A* with a node budget and no corner-cutting
│   ├── diag.js              in-browser diagnostic runner (?diag=1)
│   ├── shot.js              deterministic capture mode (?shot=1&frames=N&seed=S&click=x,y)
│   ├── perf.js              in-browser profiler (?perf=1&scene=game&variant=baseline)
│   ├── entities/
│   │   ├── player.js
│   │   ├── enemy.js         AI archetypes · champion and boss modifiers
│   │   ├── projectile.js
│   │   └── pickup.js
│   ├── data/
│   │   ├── monsters.js      bestiary · AI profiles
│   │   ├── items.js         base types · affix pools · pamor patterns · sets · consumables
│   │   ├── biomes.js        depth bands · tile sets · spawn tables · boss rotation
│   │   ├── blessings.js     run blessings as declarative stat modifiers
│   │   ├── lore.js          codex entries · class and NPC blurbs · ambient lines
│   │   ├── flavor.js        affix and blessing flavour text · death lines
│   │   └── skills_text.js   skill names and descriptions
│   └── scenes/
│       ├── loading.js       first scene: bakes every sheet and tile behind a progress bar
│       ├── title.js         Kraton diorama · menu · in-place settings overlay
│       ├── classSelect.js   three character sheets · name field
│       ├── hub.js           the Kraton — the prepare phase
│       ├── game.js          the dungeon · combat · HUD · minimap
│       └── credits.js       fixed header · scrolling roll · SUMBER MITOLOGI
├── tools/
│   ├── check.mjs            parses EVERY source file · lints stray characters · data contracts
│   ├── headless.mjs         drives the real game on a synthetic clock · asserts no throw, no NaN
│   ├── clicks.mjs           drives the mouse: hovers and presses every hub panel button
│   ├── dom-stub.mjs         the minimal DOM + Canvas stub both harnesses share
│   ├── verify_gen.mjs       generates 400 floors · asserts connectivity + valid spawns
│   ├── autopilot.mjs        bot that actually plays the dungeon · proves completability
│   ├── render_check.mjs     boots every scene in real Chrome · asserts it actually DRAWS
│   ├── diagnose.sh          runs the game in real headless Chrome · real DOM + Web Audio
│   ├── shots.mjs            pixel-exact screenshots: canvas.toDataURL, not page captures
│   ├── liveclick.mjs        real PointerEvent against the deployed page · with two controls
│   ├── perf.mjs             frame cost · frame-time distribution · canvas op counts · allocation churn
│   └── serve.py             dev server
└── docs/
    ├── PROPOSAL.md          ← this document
    ├── DESIGN.md            implementation spec
    └── shots/               captured screenshots, local and live
```

> **Art is drawn in code, not shipped as images.** `src/art.js` holds parametric
> pixel rigs for all 23 characters plus props, so the whole game is text and
> numbers with no binary assets and no manifest.

### 10.3 The verification harness — the part that decides whether this ships
The sibling project's audit found its check harness "passed" while syntax-checking **zero files**. We do not
repeat that. Concretely:

| Tool | Asserts |
|---|---|
| `check.mjs` | Every `.js` file in `src/` parses. Fails loudly otherwise. Also lints for stray non-Latin characters spliced into the Indonesian prose, and checks the data contracts and the sprite registry. |
| `headless.mjs` | Boots the real app on a synthetic clock, runs every scene and all three classes, asserts zero exceptions and no NaN in entity state. |
| `clicks.mjs` | Drives the mouse for real. Hovers every hub panel button and the dungeon HUD skill row, asserts the scene agrees it is under the cursor, presses it, and asserts the world changed. A button can be painted and still be dead, and the harness that never clicked could not see it — the dungeon skill slots were exactly that. |
| `verify_gen.mjs` | Generates 400 floors. Asserts: entrance reaches every room; boss room reachable; no monster or item spawned inside a wall; generator always terminates. |
| `autopilot.mjs` | A bot navigates the collision grid with A*, fights, loots, and descends. Asserts the game is completable and never soft-locks. |
| `render_check.mjs` | Boots every scene in real headless Chrome and measures the ink on the canvas. Asserts a scene actually **draws something** — "did not crash" and "looks right" are different claims. |
| `diagnose.sh` | Runs the game in real headless Chrome: Web Audio, a real canvas, a real DOM. |
| `shots.mjs` | Captures every scene at 480x270 straight off the canvas via `canvas.toDataURL`. A fixed seed makes the captures byte-reproducible, so two builds can be compared pixel for pixel. It also captures the hub panels, with a seeded blessing roll so the Kiai panel is the same every run. |
| `liveclick.mjs` | Dispatches a **real** `PointerEvent` on the deployed page and reads back which scene the game ended up in and how much mana the player has left. `?click=x,y` on the capture URL turns the live deployment into a click test, with a no-click control and an empty-space control. It covers the hub gate AND the dungeon skill row. |
| `perf.mjs` | Drives the real game in real headless Chrome over the DevTools Protocol and reports frame cost, frame-time distribution, canvas operation counts and allocation churn per scene. |

> **A button can be painted and still be dead.** The gate panel's TURUN
> button was drawn every frame and registered only after the hit test had
> already run, so it could not be clicked. The whole harness drove the game
> with the keyboard; nothing ever pressed a button, so nothing noticed.
> `clicks.mjs` exists for that reason, and it is checked against a build with
> the old registration restored, where it fails.

> **A scene can run perfectly and still be visually empty.** The credit roll
> did exactly that — no error, clean exit, black screen. That is why
> `render_check.mjs` exists and why screenshots are taken in a deterministic
> capture mode (`?shot=1&frames=N`) rather than off the live
> `requestAnimationFrame` loop, which headless Chrome throttles to about one
> frame per second.

### 10.4 Art pipeline

#### 10.4.1 The `diablo-js` reference

The reference project `github.com/mitallast/diablo-js` was studied for its *technique*, not its assets. Its sprites
and tiles are **extracted Blizzard Diablo 2 artwork**, so copying them would be both a licence problem and a
quality problem — they do not belong in a Javanese myth setting. What was adopted is the pipeline:

| `diablo-js` technique | How DIOBLO does it |
|---|---|
| One `map.png` atlas per monster, sliced into steps x angles | One sheet per character: `cols = frames`, `rows = states` (idle, walk, attack, cast, hurt, dead) |
| 8 animation steps per state | 8 frames per state, with per-state pacing (`ANIM_TICKS`) so attacks snap and idles breathe |
| Multi-variant ground tiles (`dirt/<biome>-<variant>.png`, ~55 per biome) | 24 floor variants + 8 wall variants per biome, chosen by a deterministic hash of the tile coordinates |
| A `shadowmaker` tool that derives a shadow from the sprite's own tiles | `getShadow(id)` reads the baked alpha footprint and builds a silhouette shadow; `drawFootShadow` places it |
| Depth-sorted layered rendering | Depth-sorted draw pass over tiles, walls, stations, props and actors |

The sprites are **regenerated in our own code-drawn style**, so the look and feel carries over without the art.

#### 10.4.2 House non-negotiables

Learned the hard way in earlier projects:
- **Measure every sprite after resizing; assert measured == declared.** A single LANCZOS pass lands short on
  alpha art — converge over 2–3 passes instead of trusting the requested size.
- **Per-asset facing data** (`faces: left|right|front`), never hard-code the flip at the call site.
- **No early returns in render paths** that bypass sibling options (flip, flash, squash).
- Secondary motion = **integer row-band shear**, never rotation or resample.
- **Rotation and arbitrary scaling of pixel sprites are banned.** Death is a sink and a fade, never a squash.

### 10.5 Deliverable
Static build → **Vercel** (per your standing preference), with `vercel.json` and `vercel --prod`.

---

## 11. Milestones

Each milestone ends with the harness green. No milestone ends with "it looks fine".

| # | Milestone | Ships |
|---|---|---|
| **M0** | **Skeleton + harness** | Empty project, scene machine, title screen, `check.mjs` + `headless.mjs` green |
| **M1** | **Isometric engine** | Projection, tile rendering, camera, depth sort, collision, lighting, wall faces |
| **M2** | **Player + Satria** | Movement, `Sabet` combo, damage, death. One playable class end-to-end |
| **M3** | **Dungeon generator** | Procedural floors, room roles, spawns, validator green over 500 floors |
| **M4** | **Loot + inventory** | Affix rolling, floor piles, compare tooltips, equip, Diablo panel UI |
| **M5** | **All three classes** | Pemburu + Dukun, full skill sets, class selection screen, class-exclusive mechanics |
| **M6** | **The Kraton hub** | The prepare phase: 5 NPC stations, Berkat, stash, skills, Pintu Jelajah |
| **M7** | **Progression** | XP, levels, stat points, skill trees, depth scaling, dash-depth |
| **M8** | **Bestiary** | 14 monsters, champions, 4 bosses, AI archetypes |
| **M9** | **Art + audio pass** | Full sprite set, procedural gamelan score, SFX, gore, blood decals |
| **M10** | **Credits, polish, deploy** | Credit screen, codex, balance pass, Vercel deploy |

**M0 → M5 is the playable core.** That is the honest definition of "the game works".

---

## 12. Risks

| Risk | Mitigation |
|---|---|
| Iso + Canvas 2D perf with 60+ entities | Chunk caching, viewport culling, half-res lighting, entity caps per room |
| AI-generated sprite consistency across 14 monsters + 3 heroes | Fixed-size cells, per-asset manifest, measured calibration, contact sheets for review |
| Scope creep in the hub | Ship a *thin* hub first (shop + stash + gate); add stations only if the loop needs them |
| Procedural floors feeling samey | Biome bands every 5 floors + room-role variety + prop/decor tables |
| Balance across 3 classes | Playtest harness reports DPS/TTK per class per depth; tune from data |
| The game being too hard | 3 difficulty settings (*Ringan* / *Biasa* / *Berat*) + an unlockable *Mudah* assist |
| **Hard permadeath (D1) onboarding** | Death erases everything, so a new player can lose 20 minutes in 90 seconds. Mitigation: safe hub with no fail state, floors 1–2 tuned gently, the Kiai warning before descent, the Cakra ledger so a lost run still feels like progress, and a one-life *Mudah* assist. |

---

## 13. Decisions — **all three settled**

| # | Decision | Choice |
|---|---|---|
| **D1** | Death model | **B — Hard roguelike.** Death deletes the character entirely. See §9 for the exact rules, the Lumbung granary exception, and the Cakra honour ledger. |
| **D2** | Art fidelity | **Pixel-art isometric**, with Diablo's lighting, mood, gore and UI chrome. Art is authored as **code-drawn pixel rigs** (layered parts + palette swaps) rather than AI-generated sheets, so all 17 characters stay visually consistent. |
| **D3** | Prep-phase depth | **Medium** — shop · blessing · stash · skill reset · descent gate. Five NPC stations in the Kraton. No blacksmith re-rolling/socketing in this build. |

**Consequence to note:** D1 (hard permadeath) + D3 (medium prep) together mean the **Lumbung granary is load-
bearing**. It is the only thing that survives death, so "what do I take down?" is the game's central question.
Everything else in this document I'm confident about and will execute as specified unless you redirect me.
