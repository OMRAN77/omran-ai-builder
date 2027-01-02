#!/usr/bin/env bash
# تجربة على محاكي أندرويد 13 (نسخة شاشة السيارة) بلا خدمات جوجل. يفشل إن بقي نصّ إنجليزيّ أو ومضت ترجمة أو ضاعت لمسة.
set -euo pipefail
OUT=${1:-out}; mkdir -p "$OUT"
APP=com.omran.screenar; DEMO=com.omran.screenar.demo/.CarActivity
fail() { echo "FAIL: $*"; adb exec-out screencap -p > "$OUT/fail.png"; dump; adb logcat -d | grep -E "ScreenAr|AndroidRuntime" | tail -60; exit 1; }
trap 'echo "FAIL: stopped at line $LINENO"' ERR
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
settled() { for _ in $(seq "${2:-20}"); do [ "$(field missing)" = 0 ] && [ "$(field pending)" = 0 ] && [ "$(field misfit)" = 0 ] && { [ -z "${3:-}" ] || dump | grep -qF "+ $3 =>"; } && [ "$(field shown)" -ge "$1" ] && [ "$(field visible)" -ge $((($1+1)/2)) ] && return 0; sleep 1; done; fail "missing=$(field missing) pending=$(field pending) misfit=$(field misfit) want=${3:-} shown=$(field shown) visible=$(field visible) (need >= $1)"; }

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
  for _ in $(seq 12); do dump | grep -q "^  [+] $t =>" && break; sleep 1; done
  dump | grep -q "^  [+] $t =>" || fail "floating text stayed English: $t"
done
f0=$(field flickers); sleep 4; echo "floating 4s: flickers $f0 -> $(field flickers), maxScanMs $(field maxScanMs)"; [ "$(field flickers)" = "$f0" ] || fail "floating text blinks"
shot 3f-float

echo "== text painted by hand over a gradient: read from the picture"
seen() { for _ in $(seq "$2"); do dump | grep -qF "o $1 =>" && return 0; sleep 1; done; return 1; }
adb shell am start -n $DEMO --es do painted --ez change true
for t in "Reference height" "Play children's stories" "Every Day" "Discharge capacity: 5 h, discharge limits 10%"; do seen "$t" 10 || fail "not read from the picture: $t"; done
shot 3g-painted; dump | grep "^  [+o] "
dump | grep -q "Sunset" && fail "a street name was translated"
seen "Roll angle" 25 || fail "the text under a translation changed and nobody noticed"
dump | grep -q "o Reference height" && fail "a stale translation stayed"
shot 3h-painted-changed
echo "== a banner nobody announces comes and goes"
adb shell am start -n $DEMO --es do painted --ez banner true; sleep 5; adb exec-out screencap -p > "$OUT/3i-before.png"
sleep 9; adb exec-out screencap -p > "$OUT/3i-during.png"; sleep 9; shot 3i-after
python3 - "$OUT/3i-before.png" "$OUT/3i-after.png" <<'PY' || fail "the banner left its colour behind"
import subprocess, sys
a, b = [subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", "crop=900:110:200:90,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout for p in sys.argv[1:]]
bad = sum(abs(x - y) > 10 for x, y in zip(a, b)) / max(1, len(a))
print(f"pixels changed after the banner: {bad:.3%}"); sys.exit(not a or len(a) != len(b) or bad > 0.01)
PY

adb shell am force-stop ${DEMO%%/*}; adb shell am start -n $DEMO; sleep 2; settled 20

echo "== the page stays Arabic around a list dragged again and again from its first moment"
adb shell am force-stop ${DEMO%%/*}; sleep 2; adb shell am start -n $DEMO >/dev/null
adb shell 'for i in $(seq 16); do input swipe 1300 800 1300 500 250; sleep 0.5; input swipe 1300 500 1300 800 250; sleep 0.5; done' & R=$!
# قراءة شجرة تطبيق يفتح من الصفر تأخذ ثواني في المحاكي: ننتظرها، والشرط أن تظهر والإصبع ما زال يسحب، وتبقى.
T0=$SECONDS; AT=; GONE=0
while kill -0 $R 2>/dev/null; do
  dump > "$OUT/2a-dragging.txt"
  if grep -qE "^  [+] Vehicle " "$OUT/2a-dragging.txt"; then [ -n "$AT" ] || { AT=$((SECONDS-T0)); adb exec-out screencap -p > "$OUT/2a-dragging.png"; }; elif [ -n "$AT" ]; then GONE=$((GONE+1)); fi
  sleep 0.5
done
echo "Arabic around the list ${AT:-never}s after opening, drag lasted $((SECONDS-T0))s, missing afterwards in $GONE looks, noanswer $(field noanswer), maxScanMs $(field maxScanMs), rows off by $(field slip)px at most, put right within $(field late)ms"
[ -n "$AT" ] && [ "$AT" -le 14 ] || fail "what is around the list waits in English for the finger to rest"
[ "$GONE" -le 1 ] || fail "what is around the list comes and goes while dragging"
# تطبيق يفتح من الصفر قراءته نفسها ثوانٍ: يُصحَّح مكان الصفوف مع أوّل قراءة تكتمل. والمشاهد التالية تُقاس وحدها بحدّها.
[ "$(field late)" -le "$(field maxScanMs)" ] || fail "rows stayed away from their text for $(field late)ms, longer than one read"
wait $R; sleep 2; settled 20; adb shell dumpsys activity service $APP/.ScreenService fresh > /dev/null

echo "== a camera that Android says covers nothing"
covers() { for _ in $(seq 8); do dump | grep -q "^  [+] Vehicle " && [ "$1" = no ] && return 0; dump | grep -q "^  [+] Vehicle " || [ "$1" = no ] || return 0; sleep 1; done; return 1; }
# مرّات: النافذة قد تظهر قبل أن تُجيب أندرويد، أو والصفحة تحتها لم تُرسم ترجمتها بعد.
for wait in 0 0.4 3; do
  adb shell am start -n $DEMO --es do camera; covers yes || fail "translations of the page hang over the camera"
  settled 1 20 "Front view"; sleep 2; shot 2e-camera; grep -A3 "^covers" "$OUT/2e-camera.txt" || true
  grep -qE "^  [+] (Vehicle|Lights|Blind Spot Detection) " "$OUT/2e-camera.txt" && fail "translations of the page came back over the camera"
  adb shell am start -n $DEMO --es do close; covers no || fail "the page stayed English after the camera closed"; sleep $wait
done
settled 20
adb shell am start -n $DEMO --es do glass; sleep 1; settled 20 20 "Free drive"; sleep 5; dump | grep -A3 "^covers" || true; shot 2f-glass; dump | grep -q "^  [+] Vehicle " || fail "a clear window took the translations away"
adb shell am start -n $DEMO --es do close; sleep 1; settled 20

echo "== scrolling"
read -r W H < <(adb exec-out screencap -p | python3 -c "import sys,struct;d=sys.stdin.buffer.read(32);print(*struct.unpack('>II',d[16:24]))")
adb shell screenrecord --time-limit 7 /sdcard/scroll.mp4 & R=$!
sleep 1; for _ in 1 2 3; do adb shell input swipe $((W*7/10)) $((H*8/10)) $((W*7/10)) $((H*3/10)) 500; sleep 1; done
wait $R; adb pull /sdcard/scroll.mp4 "$OUT/scroll.mp4" >/dev/null
sleep 2; settled 20; shot 2-scrolled
# إصبع يسحب ببطء: العربيّة تبقى وتمشي مع القائمة (طلب المالك: لا يرجع الإنجليزيّ أثناء الحركة)
all=$(field visible); adb shell input swipe $((W*7/10)) $((H*3/10)) $((W*7/10)) $((H*6/10)) 3500 & R=$!
adb logcat -c; sleep 1.5; adb exec-out screencap -p > "$OUT/2b-moving.png"; during=$(field visible); dump > "$OUT/2b-moving.txt"; wait $R; adb logcat -d -v raw -s DemoMove ScreenArFlow > "$OUT/2b-flow.txt"
python3 follow.py "slow drag" 999 0 "$OUT/2b-flow.txt" || true
echo "visible translations: still $all, while dragging $during, touches noticed $(field touches)"
[ "$(grep -cE "^  [+] (Vehicle|Lights|Display|Sound|System) " "$OUT/2b-moving.txt")" = 5 ] || fail "the still side menu lost its translations"
[ "$during" -ge $((all*6/10)) ] || fail "the list went back to English while it moved"
[ "$(field touches)" -ge 1 ] || fail "finger-down was not noticed"
settled 20
echo "noanswer $(field noanswer)"; echo "after scroll: flickers $(field flickers) ($(dump | grep -m1 "^  flicker ")), maxScanMs $(field maxScanMs)"

# كم بكسلًا تبعد الترجمة عن سطرها في كلّ إطار وهي تتحرّك؟
follow() {
  sleep 2; adb logcat -c
  for y in 3 6 3 6; do adb shell input swipe $((W*7/10)) $((H*(10-y)/10)) $((W*7/10)) $((H*y/10)) 900; sleep 2; done
  adb logcat -d -v raw -s DemoMove ScreenArFlow > "$OUT/follow-$1.txt"
  python3 follow.py "$1" "$2" "$3" "$OUT/follow-$1.txt" || fail "translations do not move with the list ($1)"
}
echo "== a list whose track was lost is translated again"
adb shell dumpsys activity service $APP/.ScreenService lose > /dev/null; sleep 2; settled 20; echo "track lost $(field lost), shown $(field shown)"

echo "== fast flings: everything known leaves the screen at once"
for y in 9 9 9 2 9; do adb shell input swipe $((W*7/10)) $((H*y/10)) $((W*7/10)) $((H*(11-y)/10)) 60; sleep 0.3; done
sleep 2; settled 20; echo "after flings: lost $(field lost), shown $(field shown), flickers $(field flickers), at rest a line was off by $(field slip)px at most, put right within $(field late)ms"; shot 2d-flung
[ "$(field late)" -le 1000 ] || fail "lines stayed away from their text for $(field late)ms"

echo "== translations follow the list"
# شاشة أصغر: رسّام المحاكي البرمجيّ لا يبلغ عشرة إطارات في الثانية على الكاملة، فيقيس الاختبار بطأه لا دقّتنا
adb shell wm size 960x540; adb shell wm density 120; W0=$W; H0=$H; W=960; H=540; sleep 3
adb shell am force-stop ${DEMO%%/*}; adb shell am start -n $DEMO; sleep 2; settled 8
follow list 20 75
adb shell am start -n $DEMO --es do silent; sleep 1; settled 5 20 "Language and Time"
follow silent 20 75
adb shell wm size 1920x1080; adb shell wm density 240; W=$W0; H=$H0; sleep 3
adb shell am force-stop ${DEMO%%/*}; adb shell am start -n $DEMO; sleep 2; settled 20; shot 2c-before-dialog

echo "== dialog"
adb shell am start -n $DEMO --es do dialog; settled 4 30 "Restore factory settings"; sleep 2
settled 4; sleep 3; shot 3-dialog
python3 - "$OUT/3-dialog.png" <<'PY' || fail "the page behind the dialog kept its old colour in boxes"
import subprocess, sys
px = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", "crop=450:640:0:40,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
bright = sum(28 <= p <= 48 for p in px) / max(1, len(px))
print(f"undimmed behind the dialog: {bright:.2%}"); sys.exit(not px or bright > 0.02)
PY
# فتح وإغلاق متكرّر: لا يبقى لون التعتيم على الصفحة بعد إغلاقه
for _ in 1 2 3; do adb shell input keyevent BACK; sleep 1; adb shell am start -n $DEMO --es do dialog >/dev/null; sleep 2; done
adb shell input keyevent BACK; sleep 2; settled 20 10
shot 3b-after-dialog
python3 - "$OUT/2c-before-dialog.png" "$OUT/3b-after-dialog.png" <<'PY' || fail "colours did not come back after the dialog"
import subprocess, sys
# الشاشة بعد الحوار كما كانت قبله (عدا سطر الحرارة المتغيّر أعلاها)
a, b = [subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", "crop=iw:ih*8/10:0:ih/10,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout for p in sys.argv[1:]]
bad = sum(abs(x - y) > 6 for x, y in zip(a, b)) / max(1, len(a))
print(f"pixels changed after the dialog: {bad:.4%}"); sys.exit(not a or len(a) != len(b) or bad > 0.002)
PY

echo "== app icons"
adb shell am start -n $DEMO --es do icons; sleep 1; settled 4 20 "Smart Charging"; sleep 3; shot 3c-icons
dump | grep -qE "^  \+ (Photos|Maps|Drive Mode) " && fail "drawn over an icon whose name is hidden"
dump | grep -qE "^  [+-] (Demo car|Telegram) " && fail "an app name was treated as words"

echo "== a page opened over another in the same window"
adb shell am start -n $DEMO --es do over; sleep 1; settled 1 20 "Driver assistance"; sleep 2; shot 3d-over
dump | grep -qE "^  [+] Feedback " && fail "a covered button was translated over the page that covers it"

echo "== Arabic page: nothing may stay behind"
adb shell am start -n $DEMO --es do arabic; sleep 2
dump | grep -qE "^  [+-] (Lane|Driving)" && fail "label stuck on an Arabic page"
shot 4-arabic

echo "== a page seen before the restart is Arabic at once"
adb shell am force-stop ${DEMO%%/*}; adb shell am start -n $DEMO; sleep 2; settled 20; sleep 9
adb shell run-as $APP ls -l files/shapes.bin || fail "measurements were not saved"
scope true true; dump | grep -qE "^  \+ Blind Spot" || fail "the page did not come back"
adb logcat -d | grep -E "ScreenAr *:.*(shapes|eyes)" | tail -5

echo "== real Android settings, system apps only"
scope true false
adb shell am start -a android.settings.SETTINGS; sleep 3; settled 5 40 "Connected devices"; sleep 2; settled 5; shot 5-settings
f0=$(field flickers); sleep 5; [ "$(field flickers)" = "$f0" ] || fail "flicker in settings"
adb shell am start -a android.settings.DISPLAY_SETTINGS; sleep 3; settled 3 40 "Brightness level"; sleep 2; settled 3; shot 6-display
python3 - "$OUT/6-display.png" <<'PY' || fail "a line kept the colour of the page before it"
import subprocess, sys
px = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", "crop=690:800:0:170,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
old = sum(238 <= p <= 244 for p in px) / max(1, len(px))
print(f"old page colour left: {old:.2%}"); sys.exit(not px or old > 0.003)
PY
adb shell am start -n $DEMO; sleep 3
dump | grep -q "Lane Keeping" && fail "translated an app outside the chosen scope"

echo "== the app itself, then off"
adb shell am start -n $APP/.MainActivity; sleep 3; shot 7-app
scope false true; adb shell am start -n $DEMO; sleep 3
[ "$(field shown)" = 0 ] || fail "switched off but still drawing"
echo "== the button opens the BYD accessibility page where there is one (the demo answers its name)"
adb shell settings put secure enabled_accessibility_services '""'; adb shell am force-stop $APP; adb shell am start -n $APP/.MainActivity; sleep 3
adb shell uiautomator dump /sdcard/ui.xml >/dev/null; adb pull /sdcard/ui.xml "$OUT/ui.xml" >/dev/null
read -r X Y < <(python3 -c "
import re,sys
m=re.search(r'text=\"افتح إعدادات[^>]*?bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',open('$OUT/ui.xml',encoding='utf8').read())
a,b,c,d=map(int,m.groups()); print((a+c)//2,(b+d)//2)")
adb shell input tap "$X" "$Y"; sleep 2
adb shell dumpsys activity activities | grep -m1 -i "ResumedActivity" | grep -q "screenar.demo" || fail "the button did not open the BYD page"
adb logcat -d | grep -A20 "FATAL EXCEPTION" | grep -B2 -A18 "$APP" && fail "crash"
adb shell am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:$APP; sleep 4; shot 8-icon
echo "ALL OK"
