#!/usr/bin/env bash
# يبني الحزمة بأدوات أندرويد مباشرة، بلا Gradle ولا مكتبات. المفتاح من خارج المستودع.
# BT=مجلّد build-tools  JAR=android.jar  KS=ملفّ المفتاح  KSPASS=ملفّ كلمته  OUT=المخرج
set -euo pipefail
cd "$(dirname "$0")"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir "$W/gen" "$W/cls" "$W/dex"
"$BT/aapt2" compile --dir res -o "$W/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java "$W/gen" -o "$W/base.apk" "$W/res.zip"
javac -nowarn -encoding UTF-8 --release 11 -cp "$JAR" -d "$W/cls" $(find src "$W/gen" -name '*.java')
"$BT/d8" --release --min-api 30 --lib "$JAR" --output "$W/dex" $(find "$W/cls" -name '*.class')
(cd "$W/dex" && python3 -I -m zipfile -l "$W/base.apk" >/dev/null && zip -q "$W/base.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"
"$BT/apksigner" sign --v4-signing-enabled false --ks "$KS" --ks-pass "file:$KSPASS" --out "$OUT" "$W/aligned.apk"
"$BT/apksigner" verify --min-sdk-version 30 "$OUT"
