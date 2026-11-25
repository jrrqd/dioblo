# Bestiary A — provenance

- Created: 2026-11-23
- Method: built-in Codex ImageGen (`image_gen.imagegen`), original generation.
- External source assets: none.
- Output: `bestiary-a.png`, transparent PNG; copied unmodified from generated master.
- Actual dimensions: 1254 × 1254 pixels, RGBA with alpha.
- Layout: 6 columns × 6 rows; each cell is exactly 209 × 209 pixels. Source rect: `[column * 209, row * 209, 209, 209]`.
- Row order: `tuyul`, `jenglot`, `penanggalan`, `mamat`, `sintren`, `susuk`.
- Column order: southeast idle, southwest idle, northeast idle, northwest idle, southeast attack anticipation, southeast attack impact.
- Reference pivot: horizontal center and 96% down the cell. Generated output places feet lower than the requested 90% in several rows.
- Visual QA: distinct silhouettes and coherent painted materials; six rows and columns present; no labels. Attack impact figures approach right cell edges, so do not trim the atlas without per-cell bounds checks. Poses are directional keyframes, not a fully registered walk cycle.

## Exact prompt

Use case: stylized-concept. Asset type: production sprite atlas for original Gothic painted 2D Javanese dark fantasy ARPG.
Primary request: exactly SIX columns by SIX rows, 1536x1536 square canvas, regular 256x256 cells, genuine transparent background, no grid lines no labels no text.
Every cell contains one complete isolated figure, with empty 12% margins, feet (or bottom of floating figure) at 90% cell height. Fixed elevated isometric camera, full-body, consistent costume and proportions across each row, realistic hand-painted texture, warm soft illumination from upper left, desaturated earth and bone palette, readable silhouette, no scenery or ground shadows.
Rows from top to bottom:
1 Tuyul: small bald imp-like mythical creature with pointed ears, grey-green skin, tattered little waistcloth, mischievous adult monster face, crouching posture.
2 Jenglot: tiny feral long-haired humanoid monster, dark matted hair, leathery skin, long clawed hands, fangs, ragged loincloth.
3 Penanggalan: floating adult female ghost head with long black hair and trailing stylized crimson spirit tendrils, no explicit gore, ghostly pale face.
4 Mamat: adult sinister blood-witch caster in dark red and umber layered robes, bone charms, ritual staff, gaunt face.
5 Sintren: possessed adult Javanese trance dancer, indigo-gold modest traditional costume and sash, flowing dark hair, dramatic arm gestures.
6 Susuk: adult cursed humanoid spirit in torn grey traditional clothing, thin silver pins and faint emerald glow around arms, haunted face.
Columns from left to right for EACH row: southeast idle; southwest idle; northeast idle; northwest idle; southeast attack anticipation windup; southeast attack impact/reach forward.
Consistency constraints: same body height within each row in all six poses, same base pivot and ground plane, no overlap between cells, no clipped hair hands weapons or tendrils. No invented extra rows, no portraits, no backgrounds, no watermark. Six clearly separated evenly spaced horizontal rows.
