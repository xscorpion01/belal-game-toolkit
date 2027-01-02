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
targets=(BelalGame-v117-marina.apk)

build_variant() {
  local name=$1 id=$2 appdir=$3
  local base="$stage/$name.raw" aligned="$stage/$name.aligned" out="$stage/$name"
  aapt package -f -M "$appdir/AndroidManifest.xml" -S "$appdir/res" -I "$ANDROID_JAR" \
    -A "$stage/assets" -F "$base"
  (cd android && aapt add "$base" classes.dex)
  zipalign -f 4 "$base" "$aligned"
  apksigner sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-pass env:KS_PASS --out "$out" "$aligned"
  apksigner verify --verbose "$out"
  zipalign -c 4 "$out"
  aapt dump badging "$out" > "$stage/$name.info"
  grep -F "package: name='$id' versionCode='117' versionName='v117-marina'" "$stage/$name.info"
  grep -F "launchable-activity: name='com.belal.game.MainActivity'" "$stage/$name.info"
}

# Keep the main city manifest intact. The Marina channel updates the earlier
# stand-alone preview and can coexist with the published v112 to v117 app.
mkdir -p "$stage/marina"
cp -R android/res "$stage/marina/res"
sed -e 's/package="com.belal.game.mobile.v112"/package="com.belal.game.mobile.v113"/' \
  -e 's|android:icon="@mipmap/ic_launcher"|android:icon="@drawable/ic_marina"|' \
  android/AndroidManifest.xml > "$stage/marina/AndroidManifest.xml"
sed 's/شوارع بلال 117/شوارع بلال مارينا/' android/res/values/app.xml > "$stage/marina/res/values/app.xml"
build_variant "${targets[0]}" com.belal.game.mobile.v113 "$stage/marina"
apksigner verify --print-certs "$stage/${targets[0]}" > "$stage/cert"
# If the v112–117 publisher signs locally, also generate the matching
# in-place build. A different certificate cannot update that app.
if grep -Fq 'certificate SHA-256 digest: 20ba9b13e1a0f96d7d358fc9c4a196898ec595d0ec801cfaa54f46eb160b0ba2' "$stage/cert"; then
  targets+=(BelalGame-v117-marina-city.apk)
  build_variant "${targets[1]}" com.belal.game.mobile.v112 android
fi
# The optional in-place build must use the original v107-v110 certificate.
# Users of either later GitHub app can install the standalone build alongside it.
if [[ "${BUILD_UPGRADE:-0}" == 1 ]]; then
  if ! grep -Fq 'certificate SHA-256 digest: 15eaa5cadd9773fcd75c56ee8329322e1396bf9e5e453ca83822e37d4b2199ae' "$stage/cert"; then
    echo 'BUILD_UPGRADE=1 requires the v107-v110 signing key. Unset it for a standalone build.' >&2
    exit 1
  fi
  mkdir -p "$stage/update"
  cp -R android/res "$stage/update/res"
  sed 's/package="com.belal.game.mobile.v112"/package="com.belal.game.mobile"/' \
    android/AndroidManifest.xml > "$stage/update/AndroidManifest.xml"
  sed 's/شوارع بلال 117/شوارع بلال/' android/res/values/app.xml > "$stage/update/res/values/app.xml"
  targets+=(BelalGame-v117-marina-update.apk)
  build_variant "${targets[1]}" com.belal.game.mobile "$stage/update"
fi
(cd "$stage" && sha256sum "${targets[@]}" > SHA256SUMS)
for apk in "${targets[@]}"; do mv -f "$stage/$apk" releases/; done
mv -f "$stage/SHA256SUMS" releases/SHA256SUMS
