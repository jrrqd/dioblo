# Recording a duel

Serve the repository with `python3 tools/serve.py 8931`. Start from a clean
capture page driven by a synthetic game clock, with the regular animation loop
disabled. Run the following in the browser after the game's app instance is
available. The import is relative to the game root.

```js
const reel = await import('./tools/reel-audio.mjs');
await reel.beginReelAudio(app.audio, {seed: 123, music: 1, effects: 1});
app.goNow('game', {practice: true, id: 'rangda', cls: 'satria'});
for (let frame = 0; frame < 180; frame++) {
  for (let sub = 0; sub < 2; sub++) {
    // Apply the inputs for this tick here.
    app.step();
    reel.tickReelAudio();
  }
  app.draw();
  // Save one video frame here, using the existing capture pipeline.
}
const wavBase64 = await reel.finishReelAudio();
console.log(reel.reelAudioStats());
```

Return `wavBase64` from the browser evaluation. In Node, call
`writeFileSync('rangda.wav', Buffer.from(wavBase64, 'base64'))`. With a PNG
sequence starting at frame zero, one possible mux command is

```sh
ffmpeg -framerate 30 -start_number 0 -i frame-%05d.png -i rangda.wav \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart rangda.mp4
```

## Clock and delivery

- Call `tickReelAudio()` immediately after each game tick. No wall clock is
  involved. One tick is 800 sample frames at 48 kHz. Two ticks are one
  30 fps picture frame. For a silent input hold with advancing audio,
  `tickReelAudio(60)` advances the timeline by one second without game events.
- Begin before creating the duel scene to capture the opening. Starting inside
  a fight restarts its current music section on a downbeat. Events after the
  last tick are outside the clip. Include extra ticks for a victory tail.
- Call `cancelReelAudio()` from an error handler if capture is interrupted.
  Finishing restores the original methods before rendering. Record one duel
  at a time. Use `finishReelAudio({format:'bytes'})` for raw WAV bytes.
- The journal records music, pauses, encounters, attacks and gameplay effects.
  Export gains range from 0 to 1 independently of local speaker settings.
  No microphone, tab capture, browser autoplay permission or local player
  preference changes are needed. The separate cinematic narration player
  does not enter this mix.
- The game and offline renderer share instruments, panning, reflections,
  compression and voice limits. A seeded audio stream controls variation.
  Supply the same game inputs and game RNG seed to reproduce the same
  underlying battle. Simultaneous sources can differ by one final PCM16 bit
  when a browser changes floating-point summation order.
- PCM16 stereo is encoded with a short edge fade, a bounded per-cut trim and
  headroom for lossy delivery. Statistics report the pre-encoding linear
  peak, RMS and applied gain. Check `samples === ticks * 800` and `peak < 1`.

## Verification

Open `/tools/reel-audio-test.html` in a browser. The test runs silently through
OfflineAudioContext. It exercises six actual practice duels, a timed impact,
pause, defeat, retry, victory, simultaneous sound limits, silent export,
volume scaling, and both finish and cancel cleanup paths.

In BrowserOS Neo, each 360-tick duel produced exactly 288,000 stereo sample
frames. The isolated hit began one sample after its requested time. All six
duels measured 0.105 linear RMS and a peak below 0.70 in that run. The
1,682-event stress test reached the 56-voice ceiling without clipping.
