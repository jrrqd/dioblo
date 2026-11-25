# DIOBLO props and skills atlas

- Origin: original asset generated with built-in ImageGen on 2026-11-23.
- Transparent output requested; no third-party downloaded/extracted assets.
- Grid: six columns, four rows.
- Row 1: torch, chest, urn, altar, pillar, roots.
- Row 2: Satria double slash, lunge, shield, whirlwind, sacrifice, emblem.
- Row 3: Pemburu poison dart, leap, web, arrow, monkey, emblem.
- Row 4: Dukun fire cone, mud pool, chain lightning, anchor, ghost, emblem.

## Exact prompt

undefined


## Inspection and runtime metadata

- Artifact: `props-skills.png`, source copied unchanged.
- Dimensions: **1536 x 1024**, RGBA; **256 x 256** cells, 6 columns by 4 rows.
- Source rectangle: `(column * 256, row * 256, 256, 256)`.
- Row 0 prop foot pivot recommendation: `(128, 254)`.
- Rows 1-3 icon center: `(128, 128)`.
- Alpha range 0..254; 55.45% of pixels have alpha below 16. Preserve normal alpha blending; background contains nearly transparent colored pixels.
- Visually verified: all six props and all eighteen skill/emblem symbols appear in the requested order and consistent painted material style.
- Quality note: the Satria lunge spear reaches the right cell edge and the shield reaches the left cell edge; crimson blade/glows reach the lower cell edge. Use exact cell clipping when slicing to avoid neighboring pixel contamination. These frames have tighter padding than requested.
- Source: `/Users/rizkisuluhadi/.codex/generated_images/01a20687-2aa3-7951-9dea-7c09b0c919e7/exec-c22dc53d-c356-4caa-b816-659921ddfd66.png`.
