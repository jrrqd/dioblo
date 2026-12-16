# Dioblo for Android

[Download the single-player preview](https://github.com/jrrqd/dioblo/releases/tag/android-1.5.0-solo.2) for Android 8 or later with a current Android System WebView. Download both files into one directory. Check the hash, then open the APK on the phone or use ADB.

```sh
shasum -a 256 -c dioblo-preview.apk.sha256
adb -s YOUR_TEST_SERIAL install -r dioblo-preview.apk
```

The preview uses the existing test application ID and local test certificate, with debugging disabled. Install it over an older test build signed with that certificate to retain local progress. If Android reports a signature mismatch, keep the existing install until you have a compatible build. Uninstalling erases its saves. This preview is for noncommercial testing. It is separate from a production-signed Play Store release.

On first launch or upgrade from Preview 1, tap Download on Wi-Fi for 67.7 MB of artwork and sound. Retry resumes an interrupted transfer. After setup the app works offline in landscape. The campaign, Kraton, hero skill trees, Bestiary and Boss Rush are included. The title shows Play or Continue. The browser game still offers [online hardcore](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online). Browser saves and online heroes are separate from Android saves.

## Changing equipment

In a dungeon, open Bag → Character (Tas → Karakter). Select a slot to compare equipped gear and bag items, then equip a replacement or move the current piece to the bag. Select the same slot again to see all equipped gear and set bonuses. Pesilat fights unarmed.

Chest, head and leg equipment add material and trim to the painted hero in the preview, Kraton and dungeon. Tap the hero to rotate through eight directions. Weapons and shields use the same pose layers in the preview and during gameplay. The shield rides on the back when casting or carrying a two-handed weapon. Jewelry still uses its slot icon and stat effects. Gear changes do not alter input, attack timing or class restrictions.

## Build the test APK

Use macOS or Linux with Python 3.9+, Git, JDK 17, Android SDK Platform 36, Build Tools 36.0.0 and Platform Tools. Install the SDK components using [Android SDK Manager](https://developer.android.com/tools/sdkmanager). Put Gradle 8.13 on PATH. The first Gradle build needs Google Maven and Maven Central access.

Run from the repository root. Point JAVA_HOME at JDK 17 and ANDROID_HOME at your own SDK installation.

```sh
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
export ANDROID_HOME="$HOME/Library/Android/sdk"
python3 android/build.py
(cd android/build && shasum -a 256 -c dioblo-debug.apk.sha256)
"$ANDROID_HOME/platform-tools/adb" devices
"$ANDROID_HOME/platform-tools/adb" -s YOUR_TEST_SERIAL install -r android/build/dioblo-debug.apk
```

With Homebrew's JDK, use `export JAVA_HOME="$(brew --prefix openjdk@17)"`. On Linux, use your local JDK and SDK directories and `sha256sum`.

**The web payload comes from Git HEAD.** Run `npm run assets` after editing modules and commit the game changes before packaging. The host files in this directory come from the current checkout. Use a clean checkout of the intended commit for a reproducible source selection. The build prints the web commit and the APK checksum. A stale import map fails the export.

The installer is `android/build/dioblo-debug.apk`. Its package ID is `xyz.nxtdev.radr.dioblo.debug`. Its local debug certificate is created in the ignored build directory. Keep the same debug keystore if you want to update an existing test installation in place. Uninstalling or clearing app data removes local saves. To build the non-debuggable preview with the same test identity, run `python3 android/build.py --preview --version-code 4`. Increment the version code for future updates and retain that test keystore privately. Upload the preview APK and its SHA-256 file as GitHub Release assets.

## What the app packages

- `tools/export-runtime.py --single-player` checks the committed module hashes, substitutes a null lobby binding, and omits multiplayer modules, the player counter and the web landing page. The normal web export retains multiplayer.
- The Android host adds Back handling and checkpoints the campaign on backgrounding. Local storage uses the same HTTPS origin as earlier APKs so an update can resume saved progress. The WebView intercepts local assets from the APK and private media pack, blocks API requests and external navigation, and forbids connections through its content security policy. Internet access is used for the native downloader and optional Analytics.
- The package targets Android 16 (API 36) and supports Android 8.0 (API 26) or newer. Use an up-to-date System WebView for import maps and module workers. Game content updates through a new APK.

## Media delivery

Each build prints a deterministic ZIP under `android/build/ota/`. Publish it at `https://radr.nxtdev.xyz/gameradr/dioblo-ota/<sha256>.zip` before distributing the APK. Verify the public SHA-256, byte count and HTTP 206 range responses. Keep old URLs available for installed versions. A code-only APK update reuses the same pack. Changed media needs a new APK manifest and a full new pack.

The signed APK pins the archive hash, size, names and individual digests in `assets/ota.json`. Only WebP, JPEG and MP3 content goes over the air. The native installer verifies the pack on a worker thread, atomically replaces the private copy and streams files without extraction. Clearing app data removes both the pack and saves.

## Optional Firebase Analytics

Preview and release builds expect a locally downloaded `android/google-services.json` matching their application ID. Keep it out of Git. Register a separate Firebase app for a production ID before building with Analytics. Debug builds omit the SDK. Pass `--without-analytics` to explicitly omit it in other builds.

Collection starts disabled. Open Settings → Privacy to enable or disable it. Opting in shares app sessions, device information, an app instance identifier and campaign events with Google Analytics for Firebase. Disabling resets local analytics data and stops collection. Previously uploaded data remains with Google. Advertising consent stays denied.

The seven events are `hero_chosen`, `floor_entered` (includes resumes), `floor_cleared`, `skill_learned`, `giant_encounter`, `giant_defeated` and `hero_defeated`. Parameters are `hero_class`, `floor_depth`, `level` and, for skills only, zero-based `skill_node`. Hero names and save files stay local. Run `node android/tests/telemetry.cjs` for the simulated bridge test. On a consenting test device use Firebase DebugView to verify delivery and opt-out before production.

## High refresh preview (version code 4)

During active play in the Kraton and dungeon, Android requests up to 120 Hz at the current resolution and releases the request for menus and backgrounding. Device policy, power saving, temperature and WebView scheduling can limit delivery. Gameplay simulation stays at 60 ticks per second. On faster displays the Android host interpolates completed movement and camera positions. This can add up to one simulation tick of visual delay. Sustained missed frames reduce the world rendering scale while preserving HUD resolution. The media pack and save format are unchanged.

Run `node android/tests/frame-pacing.mjs` to check synthetic 60, 90 and 120 Hz callbacks. Run the package test with `APK_WEBGL=1` for the WebGL path and without it for Canvas. Synthetic timestamps test scheduling only. For device verification capture presented frames in Android System Trace during traversal and boss combat, including after thermal warm-up. Compare against the 8.33 ms budget on a 120 Hz panel.

## Performance checks

Run `node tools/mobile-collision-perf.mjs` for ordered collision parity and `node tools/temple-render-perf.cjs` for rendering measurements. Local desktop tests reduced exploration vertices from 5,724 to 3,708 and single-vent uploads from 518,400 to 57,600 bytes. Check frame times and thermal stability on Android separately.

## Release signing

Confirm the application ID, rights to distribute the art and narration, and privacy disclosures before distributing. See [asset terms](../assets/LICENSE.md) and [narration provenance](../docs/CINEMATIC-AUDIO.md). The current narration is limited to noncommercial use.

Use an existing, backed-up signing key **outside the repository**. Supply the four environment variables below through a secret manager or secure CI job. Never put passwords or a production keystore into a commit.

- `DIOBLO_KEYSTORE` is the path to your signing keystore.
- `DIOBLO_ALIAS` is its signing alias.
- `DIOBLO_STORE_PASSWORD` unlocks the keystore.
- `DIOBLO_KEY_PASSWORD` unlocks that alias.

```sh
python3 android/build.py --release --version-code 15001
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose --print-certs android/build/dioblo-release.apk
```

Choose a version code larger than every previously distributed release. The release app ID is `xyz.nxtdev.radr.dioblo`. The release build disables WebView debugging and never falls back to a debug key. Compare the printed certificate fingerprint with your expected signing identity. Keep the same signing key for updates. See [Android signing guidance](https://developer.android.com/studio/publish/app-signing).

This builds a directly installable APK. A Play Store launch needs a separate app bundle, store setup, policy review and release credentials. Nothing here uploads a build.

## Verification

Every build runs Java tests for network policy and media ranges, verifies signature and ZIP alignment, then compares the installed archive's web files to the export hashes. MP3s stay uncompressed to allow seekable playback directly from the verified ZIP.

### Packaged browser smoke test

With Chrome and the project's Playwright test dependency available, run the following from the repository root.

```sh
node android/tests/package.cjs
```

Pass `android/build/dioblo-preview.apk` to test the preview. The test extracts the installed payload and rejects every request outside it. It checks narration, the solo menu, Bestiary, Android Back, skill purchases, Kumbookarno’s three damage stacks and a checkpoint reload. It also checks that online URLs cannot open the lobby.

### Android emulator smoke test

Launch a debug build on a disposable emulator and complete the media download. With Node 22+ and ADB available, run `node android/tests/smoke.mjs emulator-5554` using its serial. This verifies the local app, permissions, orientation and lifecycle. The preview disables WebView debugging. Check it manually on a phone.

### Manual release checks

Before distributing, check these on a disposable emulator and target phones.

1. Start a fresh media download, interrupt it, then resume. After verification, relaunch with airplane mode enabled. Verify the opening, narration, both languages and hero selection. Check that the sensor allows either landscape orientation without cutting off controls.
2. Walk using touch in the lobby. Enter a floor, move and aim simultaneously, spend a skill point and leave the app. Resume and relaunch. Check saved progress, idle controls and sound.
3. Press Back from settings and the title. Open the keyboard to rename a hero. Check the menu, map and inventory on a device with a cutout.
4. Reconnect and relaunch. Confirm the same solo menu appears, the saved campaign continues and no lobby or player count is shown.
5. Install an updated APK signed by the same key with `adb install -r`. Confirm the previous save and the updated web content both load.
