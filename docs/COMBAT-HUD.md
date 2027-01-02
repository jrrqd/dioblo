# Combat instruments

The dungeon HUD uses aged bronze fittings around the life and spirit glass, an indexed compass and an inset skill panel. The panel and encounter header share a kawung relief texture. Each assembly is painted into a small offscreen canvas and reused across frames. The game can draw the instruments immediately while the texture loads.

Skill cooldowns uncover the illustrated icons clockwise. Pesilat’s four rhythm sockets have distinct empty and filled states. The final beat keeps a double rim and a text cue. Desktop players see their selected character appearance above the dash meter. Touch players retain the existing twin-gauge and action-control layout.

A jade diamond marks a ready skill. A gold arc and seconds show cooldown. A blue label shows how much more Spirit you need. A padlock shows the unlock condition. Solo uses the skill’s level requirement or Kitab. Online uses the server level. In Uji Pusaka, Trial 2 and Trial 3 refer to stages, while 5 KO and 10 KO count total enemies defeated during the run. When aiming with a controller or a second touch, follow the bronze chevrons beside the hero. See [Kraton trails](KRATON-TRAILS.md) for map routes and after-action reports.

[Watch the four-class combat HUD in gameplay](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/cinematic-heroes-hud.mp4).

The rhythm, guardian and vital-orb suites cover keyboard and touch layouts, both languages, reduced motion, damage and recovery, and boss phases. A local browser gameplay capture was checked for framing and control spacing.

![Cinematic dungeon HUD during a guardian fight](shots/cinematic-heroes-hud.jpg)

## Hero motion

All eight appearances use the approved character-selection paintings as costume and face references. Each appearance has four directional sheets for travel, weapon or unarmed attacks, casting, and evasion. Twenty-five poses per sheet give the roster 800 painted poses. Left-facing views mirror the corresponding right-facing view. Spell release and recovery use the existing combat clock. Instant skills show their release immediately.

A 99,416-byte startup sheet supplies forty standing views while detailed animation loads. It follows the selected class, appearance and facing in both Canvas and WebGL. Desktop combat includes a cameo of the selected face. Touch controls use painted bronze medallions for the map, inventory, gate, settings, attack, dash and potions.

![In-game walk, attack and cast poses beside each selection portrait](shots/cinematic-motion-roster.jpg)

## Recordings

The Dioblo GitHub release hosts the current four-class recording and the earlier Pesilat duel recording. The game page streams its demo directly from GitHub. The previous RADR clip address redirects to the archived GitHub asset.

[Open the gameplay film release](https://github.com/jrrqd/dioblo/releases/tag/dioblo-1.5-media).

## Painted spell medallions

The Satria, Pemburu and Dukun skill bars, touch buttons and class previews use the same painted medallions. Each row below shows the five active skills in slot order, followed by the class emblem.

![Satria, Pemburu and Dukun spell medallions](../assets/painted/kraton-skills-v2.webp)

Kawanan Kera is the fifth Pemburu medallion. Its two macaques wear jade sashes and carry bamboo blowpipes. The Canvas and WebGL renderers share the crouch, bound and firing poses.

![Kawanan Kera companion poses](../assets/painted/kera-companion.webp)

The Pemburu row pairs each spell with its action. Biji Ular shows the poisoned bamboo dart, Lompat Pohon a leaping archer, Jaring Laba-laba a hunting web, and Panah Angin an arrowhead cutting across a wind current. The two macaques on the Kawanan Kera medallion carry the same blowpipe and jade cloth seen on the summoned allies. A small three-pose copy of the companion sheet displays while its full texture loads.
