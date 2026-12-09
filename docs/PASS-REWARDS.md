# Equipment and ground loot

## What changes for a player

Floor loot opens up as the hero descends. Level-one enemies can drop an ordinary keris with a rare affix or a pamor. Named level-12 equipment enters the pool on floor 12. Treasure chests award a wearable item of blue rarity or higher and favor an empty equipment slot. Once all eligible slots are occupied, any wearable piece in the floor pool can drop.

Ordinary armor now protects its wearer. A plain Baju contributes its authored 18 armor and a Tameng contributes 12. A Sumpit with an attack-speed multiplier of 1.6 fires faster than an otherwise identical 1.0-speed weapon. Flat damage from a weapon affix raises both ends of the damage range. Equipping an item that expands maximum health or Spirit preserves the current amount. Removing it clamps the current amount to the new maximum.

Equipment from the three Warisan sets activates bonuses at two and three distinct worn pieces. The third tier replaces the second tier. Bringing pieces in the bag does not activate them.

| Set | Two pieces | Three pieces |
| --- | --- | --- |
| Kadhaton | +20% damage | +35% damage, +15% attack speed |
| Rimba | +15% attack speed, one extra projectile | +30% attack speed, two extra projectiles, +10% movement speed |
| Ro-roh | +25% maximum Spirit, +15% all resistance | +50% maximum Spirit, +30% all resistance, 20% shorter cooldowns |

The new **Cincin Ro-roh** lets Dukun wear the staff, one amulet and a matching ring. Both older amulets keep their slot. The ring uses its own transparent painted bronze and aquamarine icon for ground drops, inventory and equipment comparisons.

![Dukun beside a Ro-roh ring in Goa Nangka, with the rarity marks beside its name](shots/ro-roh-floor-drop.jpg)

## Visual and interaction decisions

- A single inscription names the nearest stationary piece within 3.6 tiles. Its one to four edge marks encode the grade alongside its color. A long name falls back to its base name at the selected type size.
- The inscription yields to a nearby winding attack. It uses a shared world overlay and compensates for the Canvas camera scale. It also works with static lighting and reduced motion.
- An automatic pickup rejected by a full bag stays on the ground. Its inscription shows “Tas penuh” or “Bag full”. Capacity changes re-enable proximity pickup immediately. Standing over it no longer calls collection once per second. Coins and experience continue to reach the hero. Equipment that the player discards still requires deliberate recovery.
- Chest drops choose a wearable piece before rolling its rarity and affixes. The former fixed blue Baju rewarded the same armor even for a fully dressed hero. Ordinary drops retain their previous 42% weapon draw and 70% class-fit preference; Pesilat always receives wearable unarmed gear.
- All randomized base, rarity, affix and pamor decisions now use the caller’s random source. Saved items continue to use their original base, rarity, affixes and UID. Active sets are derived from the actual equipped bases, so older items do not need new fields.
- The ring illustration is original generated art. The 256 × 256 transparent WebP is loaded when a ring first needs painting. The existing gear and relic atlases continue to serve their original assets.

## Verification

Run `node tools/reward-progression-test.mjs`. Its checks exercise 5,120 ordinary drops across all four classes and eight floor bands, 1,280 chest rolls, collection from an actual generated floor-12 treasure room by every class, reproducible gear rolls, all equipment icons, base and affix stats, the actual hunter projectile path, Dukun skill cooldowns, resource clamping and exact-once pickup after a slot opens.

The existing `upgrade-test.mjs`, `bugfix-test.mjs`, `guardian-polish-test.mjs` and `pesilat-combat-test.mjs` also ran. Desktop Chrome rendered the loose ring and its inscription in both WebGL and the Canvas fallback at 960 × 540. The screenshot above comes from a controlled floor-12 fixture with enemies cleared and the ring placed within inspection distance.

The WebGL drop batch shares card source rectangles and six quad UV pairs across drop instances. A local JavaScript-only stress check prepared 128 simultaneous pickups (768 vertices) in a median 0.040 ms per batch after warmup, versus 0.174 ms in the preceding run. This measures vertex preparation only.
