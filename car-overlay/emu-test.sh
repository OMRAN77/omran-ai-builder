#!/usr/bin/env bash
# تجربة على محاكي أندرويد 13 (نسخة شاشة السيارة) بلا خدمات جوجل. يفشل إن بقي نصّ إنجليزيّ أو ومضت ترجمة أو ضاعت لمسة.
set -euo pipefail
OUT=${1:-out}; mkdir -p "$OUT"
APP=com.omran.screenar; DEMO=com.omran.screenar.demo/.CarActivity
fail() { echo "FAIL: $*"; adb exec-out screencap -p > "$OUT/fail.png"; dump; adb logcat -d | grep -E "ScreenAr|AndroidRuntime" | tail -60; exit 1; }
dump() { adb shell dumpsys activity service $APP/.ScreenService | tr -d '\r' | sed 's/^    //'; }   # dumpsys يزيح كلّ سطر أربع خانات
field() { dump | grep -oE "(^| )$1=[^ ]+" | head -1 | cut -d= -f2; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; dump > "$OUT/$1.txt"; }
# جزء ثابت من الشاشة عبر إطارات التسجيل: كم إطارًا اختلف عن المعتاد؟ هذا الوميض كما تراه العين، لا كما يعدّه التطبيق.
blink() { # ملفّ x y w h
  set -- "$1" $(($2/2*2)) $(($3/2*2)) $(($4/2*2)) $(($5/2*2))   # الفيديو لا يُقصّ بعدد فرديّ
  ffmpeg -v error -i "$1" -vf "crop=$4:$5:$2:$3,format=gray" -f rawvideo - | python3 -c "
import sys
n=$4*$5; d=sys.stdin.buffer.read(); f=[d[i:i+n] for i in range(0,len(d)-n+1,n)]
ref=f[len(f)//2]; bad=[i for i,x in enumerate(f) if sum(abs(a-b) for a,b in zip(x,ref))/n>6]
print(len(f),len(bad),bad[:20])"; }
box() { dump | grep -F "+ $1 =>" | head -1 | sed -E 's/.*\[([0-9]+),([0-9]+) ([0-9]+),([0-9]+)\].*/\1 \2 \3 \4/'; }
scope() { # on allApps
  adb shell am force-stop $APP
  adb shell "run-as $APP mkdir -p shared_prefs; echo '<map><boolean name=\"on\" value=\"$1\" /><boolean name=\"allApps\" value=\"$2\" /></map>' | run-as $APP sh -c 'cat > shared_prefs/settings.xml'"
  adb shell settings put secure enabled_accessibility_services '""'; sleep 1
  adb shell settings put secure enabled_accessibility_services $APP/$APP.ScreenService
  adb shell settings put secure accessibility_enabled 1; sleep 4
}
# ينتظر حتّى لا يبقى نصّ بلا ترجمة
settled() { for _ in $(seq "${2:-20}"); do [ "$(field missing)" = 0 ] && [ "$(field pending)" = 0 ] && [ "$(field misfit)" = 0 ] && { [ -z "${3:-}" ] || dump | grep -qF "+ $3 =>"; } && [ "$(field shown)" -ge "$1" ] && return 0; sleep 1; done; fail "missing=$(field missing) pending=$(field pending) misfit=$(field misfit) want=${3:-} shown=$(field shown) (need >= $1)"; }

adb install -r -g app/build/outputs/apk/debug/app-debug.apk
adb install -r demo/build/outputs/apk/debug/demo-debug.apk
adb shell settings put system accelerometer_rotation 0
adb shell wm size 1920x1080; adb shell wm density 240   # مقاس شاشة السيارة
adb shell pm list packages | grep -q com.google.android.gms && echo "note: GMS present" || echo "no Google services on this image"
scope true true

echo "== language model"
adb logcat -d | grep -A12 "FATAL EXCEPTION" | grep -q "$APP" && fail "the service crashed at start"
for _ in $(seq 90); do dump | grep -q "model=true" && break; sleep 2; done
dump | sed -n 1,3p
dump | grep -q "model=true" || fail "model not downloaded"

echo "== list that rebuilds itself every second"
adb shell am start -n $DEMO; sleep 3
settled 10 40 "Lane Keeping Assist"; sleep 2
shot 1-list
f0=$(field flickers); s0=$(field scans)
adb shell screenrecord --time-limit 8 /sdcard/idle.mp4; adb pull /sdcard/idle.mp4 "$OUT/idle.mp4" >/dev/null
echo "idle 8s: scans $s0 -> $(field scans), flickers $f0 -> $(field flickers), maxScanMs $(field maxScanMs)"
[ "$(field flickers)" = "$f0" ] || fail "flicker while idle"
[ $(( $(field scans) - s0 )) -ge 12 ] || fail "too few reads to prove anything"
read -r A B C D < <(box "Blind Spot Detection"); read -r FR BAD WHERE < <(blink "$OUT/idle.mp4" "$A" "$B" $((C-A)) $((D-B)))
echo "recorded frames $FR, frames where the translated line changed: $BAD $WHERE"
[ "$FR" -ge 10 ] && [ "$BAD" = 0 ] || fail "visible blink"
settled 10 5

echo "== touch goes through the translation"
for _ in $(seq 10); do adb shell input tap $(((A+C)/2)) $(((B+D)/2)); done
for _ in $(seq 10); do dump | grep -q "Taps 10 " && break; sleep 1; done
dump | grep -q "Taps 10 " && echo "10 of 10 touches reached the app below" || fail "a touch was lost"

echo "== a Chinese page over a map that stayed underneath"
for _ in $(seq 90); do dump | grep -q "chinese=true" && break; sleep 2; done
dump | grep -q "chinese=true" || fail "Chinese model not downloaded"
adb shell am start -n $DEMO --es do chinese; sleep 1; settled 20 30 "导航模式"; sleep 2; settled 20; shot 3e-chinese
dump | grep "^  [+] "
for t in 路线偏好 避开限行 家 剩余12公里 前方桥上有两只大象; do dump | grep -qE "^  [+] $t => .*(ا|ل|م)" || fail "still Chinese: $t"; done
dump | grep -qE "^  [+] Feedback " && fail "a button of the map below was translated between the lines of the page above"
[ "$(field crowded)" = 0 ] || fail "Arabic of one button runs over its neighbour: $(field crowded)"

echo "== text that floats and never rests"
adb shell am start -n $DEMO --es do float; sleep 1
for t in "About" "Enable Music" "Enable Karaoke" "Tell stories"; do
  for _ in $(seq 12); do dump | grep -E "  scan|shown="; dump | grep -q "^  [+] $t =>" && break; sleep 1; done
  dump | grep -q "^  [+] $t =>" || fail "floating text stayed English: $t"
done
f0=$(field flickers); sleep 4; echo "floating 4s: flickers $f0 -> $(field flickers), maxScanMs $(field maxScanMs)"; [ "$(field flickers)" = "$f0" ] || fail "floating text blinks"
shot 3f-float

dump; fail "مؤقّت: مقطع واحد"
