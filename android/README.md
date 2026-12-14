# Dioblo for Android

The Android app ships the game inside a landscape WebView. Single-player works offline from first launch. Multiplayer connects over HTTPS to the same public RADR realm as the browser game. It requires connectivity and the matching multiplayer server version. Disconnecting does not pause a hardcore run.

## Build the test APK

Use macOS or Linux with Python 3.9+, Git, JDK 17, Android SDK Platform 36, Build Tools 36.0.0 and Platform Tools. Install the SDK components using [Android SDK Manager](https://developer.android.com/tools/sdkmanager). No Gradle, Node server or extra Java libraries are needed for packaging.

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

The installer is `android/build/dioblo-debug.apk`. Its package ID is `xyz.nxtdev.radr.dioblo.debug`. Its local debug certificate is created in the ignored build directory. Keep the same debug keystore if you want to update an existing test installation in place. Uninstalling or clearing app data removes local saves. Use disposable test profiles for multiplayer.

## What the app packages

- `tools/export-runtime.py` selects the same committed client files as the web deployment. No server code, development tools, raw masters, demo videos or machine-local files enter the game archive.
- The Android build adds `host.js` to that private export. Android Back sends Escape to the current game dialog and backgrounds the app from the title. Backgrounding resets touch state, checkpoints the campaign and clears online movement. WebView visibility drives audio and the game clock.
- The embedded browser uses the HTTPS origin `https://radr.nxtdev.xyz/gameradr/dioblo/`. The document, module graph, workers, textures and audio are served from APK assets. Only the five same-origin multiplayer JSON routes in `GameContent.java` are passed to the network. Update this allowlist and its tests if the server API changes.
- The app requests Internet access only. It blocks external navigation, file and content URLs, mixed content and cookies. There is no native JavaScript bridge. Browser storage belongs to the app and does not import existing Chrome saves. The app opts out of Android backup.
- The app targets Android 16 (API 36) and supports Android 8.0 (API 26) or newer with an up-to-date Android System WebView. The game uses import maps, module workers and modern AbortSignal APIs. Test with Chromium WebView 116 or newer. A stale system component can prevent launch or online play.
- Packaged assets update with a new APK. Deploy any required server changes before distributing the matching APK. Recheck the server's compatibility with installed older builds before each multiplayer protocol change.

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

Every build runs Java tests for network policy and media ranges, verifies signature and ZIP alignment, then compares the installed archive's web files to the export hashes. MP3s stay uncompressed to allow seekable playback directly from the APK.

### Packaged browser smoke test

With Chrome and the project's Playwright test dependency available, run the following from the repository root.

```sh
node android/tests/package.cjs
```

The script extracts the debug APK into a temporary folder and serves those files inside an isolated mobile browser context. It blocks external requests and returns a fixture for the player count. It checks the opening, narration, Back handling, hero selection and touch reset. It accepts an optional path to another APK. This test covers the packaged web client. It cannot establish that Android lifecycle callbacks, device graphics or real multiplayer transport work.

### Android emulator smoke test

For a disposable emulator running the debug APK, keep the game in the foreground, wait until the opening language controls are ready and use Node 22+ with `adb` in PATH. Set airplane mode on the emulator for the first run, then reconnect for the second.

```sh
node android/tests/smoke.mjs emulator-5554 --offline
node android/tests/smoke.mjs emulator-5554 --online
```

Replace the serial with your emulator's ID. The script forwards the debug WebView's DevTools socket temporarily, checks visibility and orientation, sends the app to the background and resumes it. Online mode checks public presence without creating a hero or joining a room.

### Manual release checks

Before distributing, check these on a disposable emulator and target phones.

1. Launch with airplane mode enabled. Verify the opening, narration, both languages and hero selection. Check that the sensor allows either landscape orientation without cutting off controls.
2. Walk using touch in the lobby. Enter a floor, move and aim simultaneously, spend a skill point and leave the app. Resume and relaunch. Check saved progress, idle controls and sound.
3. Press Back from settings and the title. Open the keyboard to rename a hero. Check the menu, map and inventory on a device with a cutout.
4. Reconnect. Check the public player count and use a disposable online hero to test joining, movement, skills and exit. Verify that the offline save did not change.
5. Install an updated APK signed by the same key with `adb install -r`. Confirm the previous save and the updated web content both load.
