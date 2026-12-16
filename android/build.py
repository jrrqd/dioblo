#!/usr/bin/env python3
"""Build a standalone Dioblo APK from committed game files with the Android SDK."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile
from xml.etree import ElementTree as ET

ANDROID = Path(__file__).resolve().parent
ROOT = ANDROID.parent
OUT = ANDROID / "build"
PACKAGE = "xyz.nxtdev.radr.dioblo"
MIN_API, TARGET_API = "26", "36"


def run(*args):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True)


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def prepare_web(path, revision):
    # The web exporter is our allowlist and verifies every module version.
    run(sys.executable, ROOT / "tools/export-runtime.py", path, "--revision", revision, "--single-player")
    release = json.loads((path / "release.json").read_text())
    page = path / "index.html"
    host = path / "src/android-host.js"
    if host.exists() or page.read_text().count("</body>") != 1:
        raise SystemExit("Unexpected web layout. Review Android host integration.")
    shutil.copyfile(ANDROID / "host.js", host)
    page.write_text(page.read_text().replace(
        "</body>", '<script type="module" src="./src/android-host.js"></script>\n</body>'))
    telemetry = host.with_name("telemetry.js")
    shutil.copyfile(ANDROID / "telemetry.js", telemetry)
    pacing = host.with_name("frame-pacing.js")
    shutil.copyfile(ANDROID / "frame-pacing.js", pacing)
    for file in (page, host, telemetry, pacing):
        release["files"][file.relative_to(path).as_posix()] = digest(file.read_bytes())
    release["platform"] = "android"
    release["mode"] = "single-player"
    (path / "release.json").write_text(json.dumps(release, indent=2) + "\n")
    return release


def pack_media(web, manifest):
    directory = OUT / "ota"
    directory.mkdir(exist_ok=True)
    temp = directory / "building.zip"
    files = {}
    with zipfile.ZipFile(temp, "w") as archive:
        for name, sha in sorted(manifest["files"].items()):
            if not name.startswith("assets/") or Path(name).suffix not in {".webp", ".jpg", ".mp3"}:
                continue
            path = web / name
            data = path.read_bytes()
            if digest(data) != sha:
                raise SystemExit("Media checksum mismatch " + name)
            archive.writestr(zipfile.ZipInfo(name), data, compress_type=zipfile.ZIP_STORED)
            files[name] = sha
            path.unlink()
    if not files:
        raise SystemExit("Empty media pack")
    sha = digest(temp.read_bytes())
    target = directory / (sha + ".zip")
    temp.replace(target)
    spec = {"sha256": sha, "bytes": target.stat().st_size, "files": files}
    (web.parent / "ota.json").write_text(json.dumps(spec, separators=(",", ":")))
    manifest["ota"] = sha
    print("OTA", target, spec["bytes"], len(files), flush=True)


def configure_firebase(stage, package):
    config = ANDROID / "google-services.json"
    if not config.exists():
        raise SystemExit("Missing android/google-services.json for Analytics")
    data = json.loads(config.read_bytes())
    info = data["project_info"]
    client = next((c for c in data["client"] if
                   c["client_info"]["android_client_info"]["package_name"] == package), None)
    if not client:
        raise SystemExit("No Firebase registration for " + package)
    values = {"google_app_id": client["client_info"]["mobilesdk_app_id"],
              "google_api_key": client["api_key"][0]["current_key"],
              "project_id": info["project_id"], "gcm_defaultSenderId": info["project_number"]}
    root = ET.Element("resources")
    for name, value in values.items():
        ET.SubElement(root, "string", name=name, translatable="false").text = value
    path = stage / "res/values/firebase.xml"
    path.parent.mkdir(parents=True)
    ET.ElementTree(root).write(path, encoding="utf-8")


def sign_args(release):
    if release:
        required = ("DIOBLO_KEYSTORE", "DIOBLO_ALIAS", "DIOBLO_STORE_PASSWORD", "DIOBLO_KEY_PASSWORD")
        if any(not os.environ.get(k) for k in required):
            raise SystemExit("Release signing requires " + ", ".join(required))
        key = Path(os.environ["DIOBLO_KEYSTORE"]).expanduser().resolve()
        if ROOT in key.parents or not key.is_file():
            raise SystemExit("Release signing requires an existing keystore outside the repository.")
        return ["--ks", key, "--ks-key-alias", os.environ["DIOBLO_ALIAS"],
                "--ks-pass", "env:DIOBLO_STORE_PASSWORD", "--key-pass", "env:DIOBLO_KEY_PASSWORD"]

    # Standard local-only debug identity. A separate app ID prevents this APK
    # from updating a release install or accessing that install's game saves.
    key = OUT / "debug.keystore"
    if not key.exists():
        run("keytool", "-genkeypair", "-keystore", key, "-storepass", "android",
            "-keypass", "android", "-alias", "androiddebugkey", "-keyalg", "RSA",
            "-keysize", "2048", "-validity", "10000", "-dname", "CN=Android Debug,O=Android,C=US")
        key.chmod(0o600)
    return ["--ks", key, "--ks-key-alias", "androiddebugkey", "--ks-pass", "pass:android"]


def verify_assets(apk, manifest):
    with zipfile.ZipFile(apk) as archive:
        prefix = "assets/web/"
        expected = {prefix + path for path in manifest["files"]} | {prefix + "release.json"}
        included = {name for name in archive.namelist() if name.startswith("assets/")}
        spec = json.loads(archive.read("assets/ota.json"))
        if spec["sha256"] != manifest["ota"]:
            raise SystemExit("Wrong pack")
        expected -= {prefix + path for path in spec["files"]}
        if {n for n in included if n.startswith(prefix)} != expected:
            raise SystemExit("The Android package and the web asset inventory differ.")
        for path, sha in manifest["files"].items():
            if path in spec["files"]:
                continue
            entry = archive.getinfo(prefix + path)
            if digest(archive.read(entry)) != sha:
                raise SystemExit("Packaged file checksum failed for " + path)
            if path.endswith(".mp3") and entry.compress_type != zipfile.ZIP_STORED:
                raise SystemExit("Audio must remain seekable: " + path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--preview", action="store_true", help="Non-debuggable update for existing test installs.")
    modes.add_argument("--release", action="store_true", help="Require release signing credentials.")
    parser.add_argument("--version-code", type=int, help="Positive, increasing Android version code.")
    parser.add_argument("--without-analytics", action="store_true", help="Build without the Firebase SDK.")
    args = parser.parse_args()
    if args.release and not args.version_code:
        parser.error("Pass --version-code for a release.")
    if args.version_code is not None and not 1 <= args.version_code <= 2100000000:
        parser.error("--version-code must be between 1 and 2100000000.")
    if args.release and git("status", "--porcelain", "--untracked-files=no"):
        parser.error("Release builds require a clean tracked checkout.")
    sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or
               Path.home() / "Library/Android/sdk").expanduser().resolve()
    tools = sdk / "build-tools/36.0.0"
    platform = sdk / "platforms" / ("android-" + TARGET_API) / "android.jar"
    if not platform.is_file() or not (tools / "aapt2").is_file():
        parser.error("Set ANDROID_HOME to the SDK with platforms;android-36 and build-tools;36.0.0.")
    if os.environ.get("JAVA_HOME"):
        os.environ["PATH"] = str(Path(os.environ["JAVA_HOME"]) / "bin") + os.pathsep + os.environ["PATH"]
    for command in ("javac", "java", "keytool"):
        if not shutil.which(command):
            parser.error("Set JAVA_HOME to a JDK 17 installation.")
    revision = git("rev-parse", "HEAD")
    version = json.loads(git("show", revision + ":package.json"))["version"]
    mode = "release" if args.release else "preview" if args.preview else "debug"
    if not args.release:
        version += "-" + mode + "+" + revision[:10]
    OUT.mkdir(exist_ok=True, mode=0o700)
    signing = sign_args(args.release)

    with tempfile.TemporaryDirectory(dir=OUT) as temp:
        work = Path(temp)
        stage = OUT / "staged"
        if stage.exists():
            shutil.rmtree(stage)
        (stage / "assets").mkdir(parents=True)
        shutil.copyfile(ANDROID / "AndroidManifest.xml", stage / "AndroidManifest.xml")
        package = PACKAGE if args.release else PACKAGE + ".debug"
        analytics = mode != "debug" and not args.without_analytics
        if analytics:
            configure_firebase(stage, package)
        web = stage / "assets/web"
        manifest = prepare_web(web, revision)
        pack_media(web, manifest)
        manifest["firebase"] = analytics
        (web / "release.json").write_text(json.dumps(manifest, indent=2) + "\n")
        classes = work / "classes"
        classes.mkdir()
        run("javac", "--release", 8, "-encoding", "UTF-8", "-classpath", platform, "-d", classes,
            *sorted((ANDROID / "src").rglob("*.java")), *sorted((ANDROID / "noop").rglob("*.java")),
            ANDROID / "tests/ContentTest.java")
        run("java", "-ea", "-classpath", classes, PACKAGE + ".ContentTest")
        variant = "debug" if mode == "debug" else "release"
        run("gradle", "--no-daemon", "-p", ANDROID, "assemble" + variant.capitalize(),
            "-Panalytics=" + str(analytics).lower(), "-PpackageId=" + package,
            "-PappVersion=" + version, "-PappCode=" + str(args.version_code or 3))
        folder = ANDROID / ".gradle-output/outputs/apk" / variant
        unsigned, = folder.glob("*-unsigned.apk")
        aligned, signed = work / "aligned.apk", work / "signed.apk"
        run(tools / "zipalign", "4", unsigned, aligned)
        run(tools / "apksigner", "sign", *signing, "--v4-signing-enabled", "false", "--out", signed, aligned)
        run(tools / "apksigner", "verify", "--verbose", signed)
        run(tools / "zipalign", "-c", "4", signed)
        permissions = subprocess.check_output([tools / "aapt2", "dump", "permissions", signed], text=True)
        if "android.permission.INTERNET" not in permissions or "AD_ID" in permissions or "AD_SERVICES" in permissions or "ACCESS_ADSERVICES" in permissions:
            raise SystemExit("Unexpected Android permissions: " + permissions)
        verify_assets(signed, manifest)
        dest = OUT / ("dioblo-" + mode + ".apk")
        signed.replace(dest)
        checksum = digest(dest.read_bytes())
        dest.with_suffix(".apk.sha256").write_text(checksum + "  " + dest.name + "\n")
        print(f"Built {dest} ({dest.stat().st_size:,} bytes)\nWeb commit {revision}\nSHA-256 {checksum}")


if __name__ == "__main__":
    main()
