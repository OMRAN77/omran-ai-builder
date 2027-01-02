#!/usr/bin/env bash
# تجربة على محاكي أندرويد 13: يضغط الأزرار فعلًا، وينزّل بالواي فاي، وينسخ إلى قرص خارجيّ وهميّ، ثمّ يفحص ما وصل.
set -euo pipefail
APK=$1 OUT=$2 APP=com.omran.carpull; mkdir -p "$OUT"
log() { adb logcat -d -s CarPull:* AndroidRuntime:E | tr -d '\r'; }
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }
fail() { echo "FAIL: $*"; shot fail || true; log | tail -40; exit 1; }
await() { for _ in $(seq "$2"); do log | grep -qE "$1" && return 0; sleep 1; done; fail "no log: $1"; }
tap() { # يضغط العنصر الذي نصّه يبدأ بكذا
  for _ in 1 2 3 4 5 6; do
    adb shell uiautomator dump /data/local/tmp/ui.xml >/dev/null 2>&1 || true
    P=$(adb shell cat /data/local/tmp/ui.xml | python3 -c '
import re,sys
for m in re.finditer(r"<node [^>]*>", sys.stdin.read()):
    t=re.search(r" text=\"([^\"]*)\"", m[0]); b=re.search(r"bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", m[0])
    if t and re.match(sys.argv[1], t[1], re.I) and "enabled=\"true\"" in m[0]: x=list(map(int,b.groups())); print((x[0]+x[2])//2,(x[1]+x[3])//2); break' "$1")
    [ -n "$P" ] && { adb shell input tap $P; return 0; }; sleep 2
  done; return 1; }
get() { # عنوان ← جسم الردّ. صورة المحاكي بلا curl، فالطلب عبر nc داخله؛ يفشل إن نقصت علامة نهاية التنزيل
  local hp=${1#http://}; local h=${hp%%/*}
  printf 'GET /%s HTTP/1.1\r\nHost: x\r\n\r\n' "${hp#*/}" | adb shell -T "toybox nc ${h%:*} ${h#*:}" | python3 -c '
import sys
i=sys.stdin.buffer; o=sys.stdout.buffer
s=i.readline()
if b" 200 " not in s: sys.exit("http: %r" % s)
chunked=False
while True:
    l=i.readline().strip().lower()
    if not l: break
    chunked |= l==b"transfer-encoding: chunked"
if not chunked: o.write(i.read()); sys.exit()
while True:
    n=int(i.readline(),16)
    if n==0: break
    b=i.read(n); assert len(b)==n, "cut"; o.write(b); i.readline()'; }
open() { adb shell am force-stop $APP; adb logcat -c; adb shell am start -W -n $APP/.MainActivity >/dev/null; await "scan apps=" 180; sleep 1; }

adb shell wm size 1920x1080; adb shell wm density 240
adb install "$APK"
for _ in $(seq 30); do adb shell "mkdir -p /sdcard/Download && touch /sdcard/Download/.r && rm /sdcard/Download/.r" 2>/dev/null && break; sleep 2; done   # الذاكرة تُركَّب بعد الإقلاع بثوانٍ
adb shell "echo مرحبا > '/sdcard/Download/خريطة السيارة.txt'; mkdir -p /sdcard/DCIM; echo x > /sdcard/DCIM/a.jpg"

echo "== first run asks for the files permission"
adb logcat -c; adb shell am start -W -n $APP/.MainActivity >/dev/null; sleep 3; shot 0-permission
tap "Allow\$" || fail "no permission dialog"
await "scan apps=" 180; sleep 1; log | grep -E 'scan|apps list'; shot 1-ready
[ "$(log | grep -oE 'uid=[0-9]+' | head -1)" = "uid=$(log | grep -oE 'list=[0-9]+' | head -1 | cut -d= -f2)" ] || fail "the second way of listing apps misses some"

echo "== Wi-Fi"
tap "انسخ إلى الكمبيوتر" || fail "no Wi-Fi button"
await "url http" 15; sleep 1; shot 2-wifi
U=$(log | grep -oE "http://[0-9.:/]+" | tail -1); echo "$U"
get "$U" > "$OUT/page.html"; grep -oE "href='[^']+'" "$OUT/page.html"
get "${U%/*}/111111" >/dev/null 2>"$OUT/../e" && fail "opened with a wrong code"; grep -q "404" "$OUT/../e" || fail "wrong code: $(cat "$OUT/../e")"
for s in storage apps system; do
  time get "$U/$s.zip" > "$OUT/../$s.zip" || fail "download $s"
  unzip -tq "$OUT/../$s.zip" || fail "$s.zip is damaged"
  echo "$s: $(stat -c %s "$OUT/../$s.zip") bytes, $(unzip -Z1 "$OUT/../$s.zip" | wc -l) entries, not copied: $(unzip -p "$OUT/../$s.zip" 00-not-copied.txt | wc -l)"
done
cd "$OUT/.."
unzip -p storage.zip 'storage/emulated/0/Download/*.txt' | grep -q مرحبا || fail "user file missing"
S=$(adb shell pm path com.android.settings | tr -d '\r' | cut -d: -f2)
[ "$(adb shell sha256sum "$S" | cut -d' ' -f1)" = "$(unzip -p apps.zip "com.android.settings/$(basename "$S")" | sha256sum | cut -d' ' -f1)" ] || fail "app differs from the original"
echo "app is identical to the one in the car"
unzip -p system.zip 00-not-copied.txt | head -5; unzip -p apps.zip 00-car-info.txt | head -8
shot 3-sent; tap "إيقاف" || fail "no stop button"; sleep 1
get "$U" >/dev/null 2>&1 && fail "page still open after stop"

echo "== USB"
adb shell sm list-volumes all   # بطاقة المحاكي (sdcard في ملفّ العمل) تقوم مقام الفلاشة
open; log | grep scan
tap "انسخ إلى فلاشة" || fail "no USB button"; sleep 4; shot 4-usb
if log | grep -q "needs the picker"; then
  echo "through the system folder picker"
  tap "USE THIS FOLDER" || fail "picker"; sleep 2; tap "ALLOW\$" || fail "picker allow"
else echo "written directly"; fi
await "end copied=" 400; sleep 1; shot 5-usb-end; log | tail -5
V=$(adb shell sm list-volumes public | tr -d '\r' | awk 'END{print $NF}')
log | grep -qE "end copied=[1-9]" || { log | grep -E "Exception|end" ; fail "copy to USB did not finish"; }
adb shell ls -l "/storage/$V/car-files"
for s in apps system storage; do
  adb exec-out cat "/storage/$V/car-files/$s.zip" > usb.zip; unzip -tq usb.zip || fail "$s.zip on the USB is damaged"
  [ "$(unzip -Z1 usb.zip | sort | sha256sum)" = "$(unzip -Z1 $s.zip | sort | sha256sum)" ] || { diff <(unzip -Z1 usb.zip | sort) <(unzip -Z1 $s.zip | sort) | head; echo "note: $s differs between USB and Wi-Fi"; }
done
log | grep -q "FATAL" && fail "crash"
echo "ALL OK"
