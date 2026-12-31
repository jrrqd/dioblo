# DIOBLO — Phase 2 Asset Provenance & Licensing

Date: 2026-12-31 · Branch: `feature/phase2-visuals`

| Asset / Module | Type | Provenance | License | Commercial-Safe? |
| --- | --- | --- | --- | --- |
| `src/held-gear.js` (5 Legendary Pusaka silhouettes) | Procedural Canvas 2D artwork | 100% original code authored in-repo | MIT (`LICENSE`) | Yes |
| `src/legendary-art.js` (52+ octagonal dark-fantasy emblems) | Procedural SVG artwork | 100% original code authored in-repo | MIT (`LICENSE`) | Yes |
| `src/audio-polish.js` (15 layered SFX cues) | Procedural Web Audio synthesis | 100% original synthesis authored in-repo; zero samples or paid credits | MIT (`LICENSE`) | Yes |
| `src/visual-events.js`, `src/kum-art.js`, `src/biome-air.js`, `src/forest-edge.js` | Procedural VFX & environmental layers | 100% original code authored in-repo | MIT (`LICENSE`) | Yes |
| `interface.css` (Uji Pusaka dark-fantasy styling) | CSS styling reusing existing in-repo `andesite.webp` & `kraton-bronze.webp` | Authored in-repo | MIT (`LICENSE`) for CSS; existing textures follow `assets/LICENSE.md` | See `assets/LICENSE.md` |

## Commercial Distribution Reminder
- No third-party copyrighted art, logos, real-person likenesses, or paid AI generation credits were introduced in Phase 2.
- **Pre-existing narration restriction:** As documented in `docs/CINEMATIC-AUDIO.md` and `docs/ROADMAP.md` (`I1`), the existing ElevenLabs Free-plan intro narration (`assets/cinematic/narration/*.mp3`) remains restricted to noncommercial use and must be excluded or replaced before any commercial itch.io / store build.

## Integrated RC1 review · internal use only

No changes under `assets/` between `5b5242a` and `bac06ee`. The web manifest and OTA archive contain 186 media files. All 186 SHA-256 values match the previous web export. A matching digest establishes continuity, not permission. The procedural code assessment above applies only to that new code. [The asset notice](../assets/LICENSE.md) explicitly separates asset rights from the MIT code license.

| Group | Count | Evidence | Commercial release action |
| --- | ---: | --- | --- |
| MP3 narration | 6 | [Voice provenance](../assets/cinematic/narration/provenance.json), [recording notes](CINEMATIC-AUDIO.md) | Blocked. Remove the full set, including unused takes, or record replacements with documented commercial rights. Update credits, pack hash and offline tests. |
| Epic character portrait sheets | 4 | [Portrait provenance](../assets/painted/pesilat-production.md) documents requests for likenesses of Nicholas Saputra and Dian Sastrowardoyo | Blocked pending permission or original replacement faces. Check dependent sprites, menu artwork and promotional images. No endorsement assumed. |
| Other WebP / JPG files | 176 | [Production notes](../assets/painted/production.md) and related sheet notes cover only part of the catalog | Pending. Record source, author, consent where relevant and permitted commercial uses for each file. Check logos, embedded lettering and reused textures. |

The RC1 evidence folder includes `asset-review.csv` with paths, hashes, byte counts and disposition. The packaged runtime has no separate font files. Hero vocalizations use source/filter synthesis in `src/audio/hero-voices.js`. Review music, generated sound code, title and branding independently. Confirm rights for external trailers, thumbnails and storefront copy before uploading them.

The [ElevenLabs commercial license guidance](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) excludes Free-plan output from commercial use. A later upgrade does not clear earlier recordings. The project authorization for this narration covers internal testing only.

For itch.io, complete [AI disclosure](https://itch.io/docs/creators/quality-guidelines#accurately-tag-your-use-of-generative-ai), choose a distribution model under [the HTML5 guidelines](https://itch.io/docs/creators/html5) and retest a rights-cleared single-player build inside an iframe. Browser payments are donation-based. A downloadable paid edition is a separate release option. Keep monetization and public uploads on hold until clearance and owner approval.
