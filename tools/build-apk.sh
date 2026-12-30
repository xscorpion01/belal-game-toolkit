#!/usr/bin/env bash
# Run from any directory. Keep the private signing key outside the checkout.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
: "${ANDROID_JAR:?Set ANDROID_JAR to platforms/android-34/android.jar}"
: "${KEYSTORE:?Set KEYSTORE to your .p12 or .jks signing key}"
: "${KS_PASS:?Provide the keystore password in KS_PASS}"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/assets" releases
python3 tools/offline.py
cp -R game "$stage/assets/www"
aapt package -f -M android/AndroidManifest.xml -S android/res -I "$ANDROID_JAR" \
  -A "$stage/assets" -F "$stage/base.apk"
(cd android && aapt add "$stage/base.apk" classes.dex)
zipalign -f 4 "$stage/base.apk" "$stage/aligned.apk"
out=releases/BelalGame-v107.apk
apksigner sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$out" "$stage/aligned.apk"
apksigner verify --verbose "$out"
zipalign -c 4 "$out"
aapt dump badging "$out" | grep -E '^(package:|launchable-activity:)'
(cd releases && sha256sum BelalGame-v107.apk > SHA256SUMS)
