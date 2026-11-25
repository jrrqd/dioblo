# DIOBLO painted assets

Original assets generated with built-in ImageGen on 2026-11-23. No third-party downloads or extracted game assets. Master PNGs are kept unchanged. Runtime crops, pivots and animation mappings are in `src/painted.js`.

## Character atlas prompt

Use case: stylized-concept. Production game sprite atlas PNG with genuine transparent background. EXACT regular grid 8 columns by 5 rows, 2048x1280 canvas, each cell 256x256, no grid lines no text. Gothic painted 2D isometric Javanese dark fantasy. Full body centered in each cell feet at y=230, ample transparent margin, consistent scale and clothing across row. Row 1 Satria warrior: indigo beskap, crimson batik waistcloth, blangkon, brass armor, keris. Row 2 Pemburu: lean green hooded hunter, rattan armor, short bow. Row 3 Dukun: grey green layered robe, copper talismans, udeng, spirit staff. Row 4 Pocong: tied dirty ivory burial shroud, dark face. Row 5 Genderuwo: large shaggy dark reddish muscular forest ogre. Columns 1-4 same character idle facing southeast, southwest, northeast, northwest respectively. Columns 5-8 same character southeast action poses: walking left step, walking right step, attack anticipation, attack impact. Render as premium hand-painted realistic ARPG sprites, visible faces and material texture, readable silhouette, warm upper-left illumination, no ground or shadow, no lettering, no cropped weapons or feet. All 40 figures isolated, exact uniform grid.

## Environment atlas prompt

Use case stylized-concept. Game environment texture atlas, Gothic painted Javanese temple dungeon, no text no borders no objects crossing cells. EXACT grid SIX columns FIVE rows. Each square cell filled edge-to-edge by a seamless TOP DOWN flat material texture, no perspective, no lighting gradients. First four columns are varied FLOOR material, last two are WALL masonry material. Row 1 ancient brown-grey temple flagstones with sparse moss and carved geometric motifs. Row 2 dark wet cave stone and tangled brown roots. Row 3 flooded grey-green stone with subtle pale turquoise veins. Row 4 red-brown stone and thick old roots. Row 5 black stone with aged gold seams and bone fragments. Restrained subtle high-end hand painted realistic textures, readable at small game size, coherent diffuse illumination upper left, moderately bright midtones, no black empty space. These textures will be projected onto isometric geometry by a game engine. 1536x1280.

## Direction and animation limits

The character master is retained as reference/fallback. Separate hero directional atlases provide eight compass directions and eight state rows (idle, two walk steps, attack anticipation/impact, cast, hurt, dead). Satria requires measured nonuniform source rectangles in satria-directions.json. Bestiary packs have four idle directions and two attack poses; NPCs have four idle directions. Motion still uses a small number of key poses, and dash reuses walking frames. Per-asset prompts and inspection limits are documented alongside each PNG.

## Style contract

Isometric painted Javanese dark fantasy. Warm upper-left diffuse illumination, transparent actor backgrounds, full body, stable foot pivot, indigo/crimson/brass Satria, moss/rattan Pemburu, grey-green/copper Dukun. Environment materials use five biome rows with restrained midtone texture. Rendered world coordinates and collision remain unchanged.
