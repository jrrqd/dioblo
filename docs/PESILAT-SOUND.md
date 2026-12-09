# Pesilat sound and effects

The four beats share a rising pitched-wood motif. A missed beat leaves cloth
and air. A landed beat adds a short drum, a wood transient and bass. The third
beat introduces the larger drum. The fourth resolves in bronze and sends a
gold wave across the ground.

| Spell | Visual timing | Sound timing |
| --- | --- | --- |
| Gema Telapak | A jade seal contracts onto the target before its ivory and gold impression expands. | The rising breath resolves in a short drum at the actual delayed impact. |
| Langkah Kabut | Mist strands join the start and end of the unobstructed move. | Two bamboo notes trace the rush in stereo. |
| Cermin Batin | Segmented blue glass follows the hero. The panes dissolve on a counter. | A quiet pluck holds the ward. The returning blow has its own two-note chime. |
| Pusar Bayu | Three filaments coil inward. A four-petal imprint remains at the centre. | Three descending plucks lead into the central burst. |
| Gong Langit | The cast gathers a small seal. Three world-space wavefronts reach successively larger radii. | A single long gong underpins three articulated pulses. The bass arrives on the first pulse, after the warning. |

## Integration

Pass the scene's audio instance into `new CombatVfx(this.audio)`. Gameplay
emits `pesilat` events with a move ID, stage, facing vector, world radius,
hit flag, colour and lifetime. A guard can supply a live `follow` target.
Each event starts exactly one named cue. Repainting, drawing lights and
advancing VFX time are silent. A normal hit uses the class impact, while a
critical hit retains its ordinary critical accent.

All new sounds use the existing effects channel, instrument buffers, shared
reflections and voice limiter. They need no external sample downloads.
Scene changes and pause fade the class effects bus. Mute, orientation pause,
volume settings and reel export use the existing audio engine.

Both render paths use the same projected spell geometry. Reduced motion
freezes the geometry in a single pose, fades it gently and suppresses the
additional Canvas light. Low quality uses fewer paths and omits the glow
underlay. Existing caps on simultaneous combat events and WebGL lights apply.

## Iteration notes, 9 December 2026 UTC

- **02:39–02:42** Agreed the four timed strikes, five skill IDs, delayed
  stages, named cues and visual palette with the combat team. Implemented
  the moves with jade strands, gold knots, ivory contact marks and an open
  four-petal seal inspired by the sash.
- **02:43–02:44** Reviewed all fifteen visual states in BrowserOS Neo.
  Added a narrow translucent contour so hot edges also read on firelit
  stone. Gave the second beat a separate broken contact ring and the ultimate
  a broad perimeter band that keeps the area around the hero transparent.
- **02:45–02:46** Raised the first beat's contact peak in the isolated review
  from 0.199 to 0.249 and eased the last drum. The four quarter-second impact
  windows now measure 0.055, 0.073, 0.129 and 0.178 linear RMS in that
  sequence. Aligned shield follow and immediate counter cleanup with the
  player state. Removed duplicate non-critical hit playback with gameplay.
- **02:47** Rendered a score-and-effects sequence with Rangda, three boss
  warnings, a phase change, four Pesilat beats and five skills. At 48 kHz
  stereo the mastered mix reached 0.493 sample peak and 0.105 RMS. The
  sequence used at most 34 of the 56 available voices. The isolated
  fifteen-stage sequence used at most eight.

## Reproducing the review

Run `node tools/pesilat-sound-test.mjs` for fifteen event states, 450 drawing
passes, sound mapping, geometry, event expiry, shield follow, pause and
reduced motion. Run `node tools/pesilat-combat-test.mjs` for real combat
timing and class behaviour.

With the local game server running, open `/tools/pesilat-sound-test.html`
to see the effects and hear both the isolated cues and the combat mix.
Append `?simple` or `?steady` to inspect the lower-cost or reduced-motion
view. The page performs its audio checks silently until playback is selected.

Open `/tools/pesilat-frame-time.html` and `?compact=1` on that path to
exercise a real campaign Pesilat in 844 × 390 and 667 × 375 CSS viewports.
The test uses the temporary shot mode and keeps the campaign save untouched.
One browser run measured median full-world submissions of 1.0 ms at baseline
and 1.1 ms with three overlapping effects in the larger viewport. The
compact run measured 1.5 ms and 1.8 ms respectively. Both displayed the
third ultimate pulse and fit the viewport. These are desktop WebGL
submission times at landscape sizes. Physical-device frame pacing and
speaker response were not measured.

## Gameplay preview

[Watch the published duel recording](https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/pesilat-duels.mp4) · [View the poster](shots/pesilat-preview.jpg)

The first duel shows the male Pesilat defeating Buto Ijo. The female Pesilat
defeats Rangda in the second arena. Both fights use the standard practice
equipment and the native input path. The capture drives movement, attacks,
skills and evasions on the 60 Hz game clock. It records two updates per video
frame. The poster pairs stills from these two takes.

- **02:49–02:51 UTC** Captured an initial pair of seeded duels. Reviewed
  contact sheets for actor visibility, arena colour and timing. The first cut
  showed the larger bosses obscuring the hero during several contacts.
- **02:52–02:54 UTC** Adjusted directional input to approach each guardian
  from the near side. Captured the new takes with seeds 9327 and 1337. Both
  guardians reached zero health through ordinary combat. All six hero
  animation sheets loaded. The recorded events include all four combo
  beats, the successful counter, all five skill casts and three pulses of
  Gong Langit in each duel.
- **02:55 UTC** Verified that both streams in the local capture master start at zero and end at 16.833333 s.
  The file contains 505 frames of 1280 × 720 H.264 at 30 fps and 48 kHz
  AAC stereo. Both soundtracks passed through the game's actual mixer and
  measured 0.105 linear RMS before encoding. The delivered track measured
  −18.7 LUFS integrated and −5.3 dB true peak. FFmpeg decoded the entire
  MP4 successfully. BrowserOS Neo played the local fast-start file at its
  expected dimensions and duration.

To reproduce, start the local server on port 8931 and run
`node tools/pesilat-preview.cjs` with Playwright, Chrome and FFmpeg
available. It writes the local 1280 × 720 master and JPEG into `docs/shots/` and prints the
temporary folder containing native frames and uncompressed audio.

The published MP4 is a 960 × 540 encode of the same 16.83-second sequence.
