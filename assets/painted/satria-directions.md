# Satria directional atlas — provenance and QA

- Created: 2026-11-23, built-in Codex ImageGen.
- Reference: first row of `characters-master.png`, original generated Satria design.
- Output: `satria-directions.png`, 1254 × 1254, PNG with alpha.
- No external licensed assets used. Master copied without modification.
- Companion metadata: `satria-directions.json` supplies explicit source rectangles and approximate measured foot pivots.

## Visual QA

Eight visual columns correctly show S, SW, W, NW, N, NE, E, SE. Eight visual rows show idle, opposite walk steps, attack anticipation, attack impact, cast, hurt, and fallen dead. Costume and face remain coherent with the reference. The cast pose contains a small amber light.

The generator did **not** produce evenly spaced rows. Row boundaries are `[0,173,334,494,650,805,968,1134,1254]`. Dividing image height by eight would crop feet and mix adjacent states. Columns may be sliced at rounded multiples of 1254/8. Use companion metadata instead of a uniform grid.

Standing heights are reasonably consistent in source pixels, but some attack/hurt poses shift feet and weight. Pivots are approximate, and two walk poses provide a short keyframe loop rather than a fully hand-registered animation. Death figures have lower bounding boxes and should use the same source-pixel-to-world scale as standing figures, not be stretched to standing height. No complete dedicated dash cycle is present; use walk/impact pose with movement effects if desired.

## Exact prompt

Use case: identity-preserve. Asset type: production directional sprite atlas.
Reference image: only the FIRST ROW Satria warrior is the identity/style reference. Ignore every other character. Preserve Satria face, indigo beskap, brass shoulder armor, crimson patterned batik waistcloth, dark blangkon, boots and curved keris weapon.
Create one genuine TRANSPARENT PNG sprite atlas EXACTLY 8 columns × 8 rows, square 2048x2048 canvas, each 256x256 cell, no text or drawn grid, 64 complete Satria figures.
Fixed elevated isometric ARPG camera, realistic Gothic hand-painted style matching reference, light from upper left. Identical body size across all standing poses, feet centered at x=128 y=228 within each cell, all weapons and limbs within cell leaving margin.
CRITICAL COLUMNS are screen compass facing directions and must remain identical in every row: column 1 SOUTH toward viewer (front); 2 SOUTHWEST toward lower left (front left three-quarter); 3 WEST left profile; 4 NORTHWEST upper left (back left three-quarter); 5 NORTH away from viewer (back); 6 NORTHEAST upper right (back right three-quarter); 7 EAST right profile; 8 SOUTHEAST lower right (front right three-quarter).
CRITICAL ROWS are distinct action poses, each shown in all eight directions:
row 1 idle combat stance;
row 2 walking left foot forward;
row 3 walking right foot forward;
row 4 attack anticipation, keris arm drawn back and knees braced;
row 5 attack impact, keris thrust/slash extended in facing direction;
row 6 cast/skill ritual, off-hand raised with small amber light;
row 7 hurt recoil, shoulders pulled back, off-hand shielding chest;
row 8 fallen dead on ground, entire body lying horizontally within cell, weapon beside body, no gore.
Keep every cell independently isolated with transparent margins, no ground plane, no environment, no shadows, no logos. Do not repeat idle poses for action rows. Do not create extra characters. Do not rotate the whole flat image to fake direction: paint the appropriate anatomy and clothing for each camera-facing direction. No clipping.
