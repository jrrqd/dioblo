# DIOBLO NPC atlas

- Origin: original generated asset using built-in ImageGen, 2026-11-23.
- No downloaded third-party art or extracted commercial game assets.
- Background requested: genuine transparency.
- Grid: 4 columns by 6 rows; uniform normalized cells.
- Row order: empu, kiai, lumbung, kitab, pintujelajah, gema.
- Column order: southeast, southwest, northeast, northwest idle.
- Exact generated dimensions and inspection follow below after generation.

## Exact generation prompt

undefined


## Generated artifact inspection

- Saved runtime/master PNG: `npc.png` (source copied unchanged).
- Dimensions: **1024 x 1536**, RGBA.
- Cell size: **256 x 256**, four columns, six rows.
- Recommended source rect: `(column*256, row*256, 256, 256)`.
- Recommended common foot pivot: `(128, 252)` or normalized `(0.5, 0.984375)`.
- Actual nontrivial-alpha (>32) bounds are wholly within each cell; feet end between y=247 and y=253. No character crosses cells.
- Upper-left lighting and consistent full-body scales verified visually. All six identities and four intended directions are present.
- Transparency checked: alpha range 0..254; 71.2% of pixels have alpha <16. Most background pixels have alpha 1, rather than exactly zero. Preserve alpha compositing (do not force the atlas opaque).
- This is an idle/directional atlas, not an animation sequence.
- Source generation file: `/Users/rizkisuluhadi/.codex/generated_images/01a20687-2aa3-7951-9dea-7c09b0c919e7/exec-6a2e7a7a-a6e3-4e31-8099-9005fd40cff6.png`.
