# Cinematic narration — internal prototype

The 35-second intro has five seven-second shots. The approved Indonesian narration is kept in `tools/elevenlabs-intro.py`. The voice brief is an older male storyteller: low, natural Indonesian delivery, deliberate and ominous without exaggerated whispering. Generate original synthetic narration, not an imitation of a real person.

## Connection status

Generated all five clips on 25 November 2026 through the user-authorized, signed-in ElevenLabs Safari session. Voice: **Pak Imam — Calm**, Indonesian/Javanese; model: **Eleven v4**. Used 351 included credits (10,000 → 9,649). No API key or paid subscription was needed. Runtime clips and `provenance.json` are in `assets/cinematic/narration/`; original downloads are retained in `assets/cinematic/masters/narration/`.

On 9 December 2026, shot four changed to a lone pahlawan at the gate. Its Indonesian recording uses the original Pak Imam - Calm voice with Eleven v4, stability 50% and similarity 75%. The runtime durations are 4.833, 6.348, 3.971, 6.113 and 6.557 seconds. Shot five uses a 1.03× pitch-preserving tempo adjustment. Pronunciation review remains open.

The API helper below is an optional future regeneration workflow, not the method used for these delivered recordings.

## Configure securely

Create an ElevenLabs API key with only the read-subscription, read-voices, and text-to-speech permissions needed by this helper. Set `ELEVENLABS_API_KEY` in the local execution environment. Alternatively, put that one assignment in a private file outside the repository and pass `--env-file /absolute/private/path`. The parser does not execute the file. Do not paste keys into chat, commit them, put them in the family KB, package them with assets, or expose them to the browser.

Run from the `dioblo` directory:

```sh
python3 tools/elevenlabs-intro.py dry-run
python3 tools/elevenlabs-intro.py check
python3 tools/elevenlabs-intro.py voices
```

The `check` and `voices` commands issue GET requests only. They print only quota/tier and a compact voice list, never the API key, complete account payload, raw service errors, or billing details. Select an available male voice appropriate to Indonesian narration from the returned IDs. Voice selection is explicit; the helper does not silently choose or clone a voice. Preview the selected voice in ElevenLabs before spending credits on all clips.

```sh
python3 tools/elevenlabs-intro.py generate --voice-id SELECTED_VOICE_ID --confirm-internal-test
```

This generates up to five clips on the Free plan only, with Multilingual v2 and 128 kbps MP3. It verifies remaining included credits before generation and again before each clip. It does not purchase anything, change the subscription, use custom-rate voices, retry failed POST requests automatically, or allow quota overage. The model derives Indonesian from the script; `language_code` is intentionally omitted because Multilingual v2 does not support it.

## Output and timing

- Runtime clips: `assets/cinematic/narration/01.mp3` through `05.mp3`, with `04-pahlawan-imam.mp3` for shot four.
- Provenance: `assets/cinematic/narration/metadata.json`, including hashes, timing, voice/model IDs, free-plan internal-use marker, and `pronunciation_reviewed: false`.
- Every clip must decode with `ffprobe` and last at most 6.65 seconds, leaving a transition margin in its seven-second shot.
- A longer clip is retained under `assets/cinematic/narration/_review/`, not accepted as a runtime clip. The script stops rather than spend more credits. Listen, then regenerate the relevant shot at a slightly faster delivery if appropriate. Do not truncate spoken words. The optional API helper does not time-stretch audio; the current UI-generated prototype uses the small, documented tempo adjustments above.
- Existing clips are not overwritten unless `--replace` is explicitly passed. A single-shot replacement uses `--shot 1` through `--shot 5`. The helper rejects mixing different voices/models in a partial replacement.
- Do not include `_review/`, secret files, or generation tools in the deployment package.

For example, after reviewing an overlong second clip:

```sh
python3 tools/elevenlabs-intro.py generate --voice-id SELECTED_VOICE_ID --shot 2 --speed 1.05 --replace --confirm-internal-test
```

After all five clips exist, listen to the full cinematic. Verify the words **Kraton**, **pusaka**, **pahlawan**, and **Loka Kadhaton**, consistent tone, no clipping or abrupt endings, and that each subtitle remains synchronized. Only then mark pronunciation review complete in the metadata. Test mute, hidden-tab pause/resume, skipping mid-sentence, and replay cleanup in the game.

## License boundary

The user authorized Free-plan internal testing, not commercial release. Free-generated files remain non-commercial even if the account is later upgraded. For a commercial release, generate the final recordings while an appropriate paid plan is active and review the service terms then. Public non-commercial distribution has ElevenLabs attribution requirements; the internal prototype is not an authorization to publish externally.

Official references checked during implementation:

- [Subscription/quota API](https://elevenlabs.io/docs/api-reference/user/subscription/get)
- [Voice listing API](https://elevenlabs.io/docs/api-reference/voices/search)
- [Speech generation API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)
- [Publishing and commercial-use rules](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)
