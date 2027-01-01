#!/usr/bin/env bash
# Run from any directory. Keep the private signing key outside the checkout.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
: "${ANDROID_JAR:?Set ANDROID_JAR to platforms/android-34/android.jar}"
: "${KEYSTORE:?Set KEYSTORE to your .p12 or .jks signing key}"
: "${KS_PASS:?Provide the keystore password in KS_PASS}"
node tools/build-game.mjs
mkdir -p releases
stage=$(mktemp -d "$root/releases/.build-XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/assets"
python3 tools/offline.py
cp -R game "$stage/assets/www"
aapt package -f -M android/AndroidManifest.xml -S android/res -I "$ANDROID_JAR" \
  -A "$stage/assets" -F "$stage/base.apk"
(cd android && aapt add "$stage/base.apk" classes.dex)
zipalign -f 4 "$stage/base.apk" "$stage/aligned.apk"
out="$stage/BelalGame-v113.apk"
apksigner sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$out" "$stage/aligned.apk"
apksigner verify --verbose "$out"
zipalign -c 4 "$out"
aapt dump badging "$out" | grep -E '^(package:|launchable-activity:)'
(cd "$stage" && sha256sum BelalGame-v113.apk > SHA256SUMS)
# Readers may still have the previous zip open while a build is running.
# Rename only the verified files on the same filesystem, never sign in place.
mv -f "$out" releases/BelalGame-v113.apk
mv -f "$stage/SHA256SUMS" releases/SHA256SUMS
