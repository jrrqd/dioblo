# DIOBLO Dukun directional atlas

- Origin: original generated asset using built-in ImageGen, 2026-11-23.
- Reference: `characters-master.png`, row three Dukun; no third-party downloaded art.
- Requested grid: eight columns by eight rows, 256px square cells.
- Column order: S, SW, W, NW, N, NE, E, SE (screen compass).
- Row order: idle, walk left, walk right, attack anticipation, attack impact, cast, hurt, dead.
- Requested standing foot pivot: (128,220).
- Actual dimensions and inspection recorded after generation below.

## Exact prompt

undefined


## Actual artifact inspection

- Saved PNG: `dukun-directions.png`, copied unchanged from built-in ImageGen output.
- Actual dimensions: **1254 x 1254**, RGBA; alpha range 0..255.
- Actual uniform cell extent: **156.75 x 156.75** (8x8 grid). Use fractional source rectangles `(c*width/8,r*height/8,width/8,height/8)` rather than assuming 256px cells.
- Visually inspected: 64 poses present; direction columns follow S, SW, W, NW, N, NE, E, SE. Front and three-quarter diagonals are close but distinguishable; full back and side profiles read clearly.
- Walk rows alternate leg positions; anticipation and impact visibly differ; cast adds spirit glow; hurt recoils; all eight dead poses are fallen bodies.
- Measured idle foot baseline from alpha >96: median bottom fraction **0.98565**. Recommended common standing pivot **(0.5,0.985)**. This differs materially from the requested anchor.
- Bottom-band median x positions for idle directions: `[0.465,0.510,0.487,0.465,0.557,0.583,0.478,0.420]`; overall median 0.4825. Common centered x=0.5 is a practical registration anchor, but per-direction foot registration will remove small residual drift.
- Median alpha-body bottom fractions by state row: `[0.98565,0.96970,0.95375,0.98246,0.96970,0.98565,0.95694,0.82935]`.
- Dead bodies are drawn higher within the cell than standing feet; use dead-row pivot around y=0.83 to prevent a visible upward jump.
- Limitations: generated art has variable padding and 1-5% frame registration drift. Right/left attack and cast effects approach or touch cell boundaries; clip each source cell. This is eight key poses per direction, not a fully interpolated multi-frame animation cycle.
- Source: `/Users/rizkisuluhadi/.codex/generated_images/01a20687-2aa3-7951-9dea-7c09b0c919e7/exec-0617370e-6869-4abd-8fb9-b3d6dc9bdf99.png`.
