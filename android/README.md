# Dioblo for Android

[Download the single-player preview](https://github.com/jrrqd/dioblo/releases/tag/android-1.5.0-solo.1) for Android 8 or later with a current Android System WebView. Download both files into one directory. Check the hash, then open the APK on the phone or use ADB.

```sh
shasum -a 256 -c dioblo-preview.apk.sha256
adb -s YOUR_TEST_SERIAL install -r dioblo-preview.apk
```

The preview uses the existing test application ID and local test certificate, with debugging disabled. Install it over an older test build signed with that certificate to retain local progress. If Android reports a signature mismatch, keep the existing install until you have a compatible build. Uninstalling erases its saves. This preview is for noncommercial testing. It is separate from a production-signed Play Store release.

The app works offline from first launch in landscape. The campaign, Kraton, hero skill trees, Bestiary and Boss Rush are included. The title shows Play or Continue. The browser game still offers [online hardcore](https://radr.nxtdev.xyz/gameradr/dioblo/?mode=online). Browser saves and online heroes are separate from Android saves.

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

The installer is `android/build/dioblo-debug.apk`. Its package ID is `xyz.nxtdev.radr.dioblo.debug`. Its local debug certificate is created in the ignored build directory. Keep the same debug keystore if you want to update an existing test installation in place. Uninstalling or clearing app data removes local saves. To build the non-debuggable preview with the same test identity, run `python3 android/build.py --preview --version-code 2`. Increment the version code for future updates and retain that test keystore privately. Upload the preview APK and its SHA-256 file as GitHub Release assets.

## What the app packages

- `tools/export-runtime.py --single-player` checks the committed module hashes, substitutes a null lobby binding, and omits multiplayer modules, the player counter and the web landing page. The normal web export retains multiplayer.
- The Android host adds Back handling and checkpoints the campaign on backgrounding. Local storage uses the same HTTPS origin as earlier APKs so an update can resume saved progress. The WebView intercepts local assets directly from the APK, blocks API requests and external navigation, and forbids connections through its content security policy. The manifest requests no Internet permission.
- The package targets Android 16 (API 36) and supports Android 8.0 (API 26) or newer. Use an up-to-date System WebView for import maps and module workers. Game content updates through a new APK.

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

Pass `android/build/dioblo-preview.apk` to test the preview. The test extracts the installed payload and rejects every request outside it. It checks narration, the solo menu, Bestiary, Android Back, skill purchases, Kumbookarno’s three damage stacks and a checkpoint reload. It also checks that online URLs cannot open the lobby.

### Android emulator smoke test

Launch a debug build on a disposable emulator. With Node 22+ and ADB available, run `node android/tests/smoke.mjs emulator-5554` using its serial. This verifies the local app, permissions, orientation and lifecycle. The preview disables WebView debugging. Check it manually on a phone.

### Manual release checks

Before distributing, check these on a disposable emulator and target phones.

1. Launch with airplane mode enabled. Verify the opening, narration, both languages and hero selection. Check that the sensor allows either landscape orientation without cutting off controls.
2. Walk using touch in the lobby. Enter a floor, move and aim simultaneously, spend a skill point and leave the app. Resume and relaunch. Check saved progress, idle controls and sound.
3. Press Back from settings and the title. Open the keyboard to rename a hero. Check the menu, map and inventory on a device with a cutout.
4. Reconnect and relaunch. Confirm the same solo menu appears, the saved campaign continues and no lobby or player count is shown.
5. Install an updated APK signed by the same key with `adb install -r`. Confirm the previous save and the updated web content both load.
