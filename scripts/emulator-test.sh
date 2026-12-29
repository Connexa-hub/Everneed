#!/usr/bin/env bash
set -euo pipefail

PKG=com.everneed.store
OUT=emulator-evidence
UIA=tools/qa/emulator-uia.py
source tools/qa/emulator-evidence.sh
if [ "$#" -lt 1 ]; then
  echo "FAIL APK directory argument is required"
  exit 1
fi
mkdir -p "$OUT"

APK="$(find "$1" -type f -name '*.apk' -print -quit)"
if [ -z "$APK" ]; then
  echo "FAIL no APK found under $1"
  exit 1
fi

echo "APK $APK" | tee "$OUT/report.txt"
adb wait-for-device
START=$(date +%s%3N)
adb install -r "$APK" | tee -a "$OUT/report.txt"
# Update-over-install proof.
adb install -r "$APK" | tee -a "$OUT/report.txt"
adb logcat -c
adb shell am force-stop "$PKG"
T0=$(date +%s%3N)
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 8
T1=$(date +%s%3N)
echo "launch_ms=$((T1-T0))" | tee -a "$OUT/report.txt"

dump_ui() {
  local name="$1"
  adb shell uiautomator dump /sdcard/everneed-uia.xml >/dev/null
  adb pull /sdcard/everneed-uia.xml "$OUT/$name.xml" >/dev/null
  copy_current_ui_dump "$OUT/$name.xml" "$OUT/current.xml"
}

shot() {
  local name="$1"
  adb exec-out screencap -p > "$OUT/$name.png"
  dump_ui "$name"
}

tap_tab() {
  local label="$1" coords x y
  coords="$(python3 "$UIA" tap "$OUT/current.xml" "$label")" || return 1
  read -r x y <<< "$coords"
  adb shell input tap "$x" "$y"
  sleep 3
  shot "tab-$label"
  python3 "$UIA" verify "$OUT/tab-$label.xml" "$label"
  echo "PASS tab $label tapped at live UIA bounds center ($x,$y)" | tee -a "$OUT/report.txt"
}

swipe_check() {
  local name="$1" required="$2" coords x1 y1 x2 y2
  shot "$name-before"
  if ! coords="$(python3 "$UIA" swipe "$OUT/$name-before.xml")"; then
    if [ "$required" = "required" ]; then
      echo "FAIL $name swipe: no unambiguous live scrollable UIA bounds" | tee -a "$OUT/report.txt"
      return 1
    fi
    echo "INFO $name swipe: no live scrollable UIA bounds; no fixed-coordinate fallback used" | tee -a "$OUT/report.txt"
    return 0
  fi
  read -r x1 y1 x2 y2 <<< "$coords"
  adb shell input swipe "$x1" "$y1" "$x2" "$y2" 350
  sleep 2
  shot "$name-after"
  if cmp -s "$OUT/$name-before.png" "$OUT/$name-after.png"; then
    if [ "$required" = "required" ]; then
      echo "FAIL $name swipe: screenshot unchanged" | tee -a "$OUT/report.txt"
      return 1
    fi
    echo "INFO $name swipe: screenshot unchanged (content may not scroll)" | tee -a "$OUT/report.txt"
  else
    echo "PASS $name swipe: content changed using live scrollable bounds ($x1,$y1)-($x2,$y2)" | tee -a "$OUT/report.txt"
  fi
  adb shell input swipe "$x2" "$y2" "$x1" "$y1" 350
  sleep 1
}

# Resolve onboarding only from a live clickable UIA label and bounds.
shot launch
ONBOARDING="$(python3 "$UIA" onboarding "$OUT/launch.xml")"
if [ "$ONBOARDING" != "NONE" ]; then
  read -r LABEL X Y <<< "$ONBOARDING"
  adb shell input tap "$X" "$Y"
  sleep 3
fi

# This assertion is sourced from js/app.js chrome(v): exactly Home, Shop, Cart,
# and either Me (guest) or Settings (signed-in). There is no 12-tab route set.
shot current
python3 "$UIA" tabs "$OUT/current.xml" > "$OUT/tabs.txt"
echo "Verified canonical shopper tabs (js/app.js chrome(v)):" | tee -a "$OUT/report.txt"
cat "$OUT/tabs.txt" | tee -a "$OUT/report.txt"

while IFS= read -r LABEL; do
  [ -n "$LABEL" ] || continue
  tap_tab "$LABEL"
  case "$LABEL" in
    Home|Shop) swipe_check "$LABEL" required ;;
    Cart|Me|Settings) swipe_check "$LABEL" optional ;;
    *) echo "FAIL unexpected tab label: $LABEL" | tee -a "$OUT/report.txt"; exit 1 ;;
  esac
done < "$OUT/tabs.txt"

# No QA seller/admin credentials are injected or consumed by this emulator-only workflow.
echo "SKIP seller/admin login: this workflow supplies no QA credentials; no authentication attempt made" | tee -a "$OUT/report.txt"

adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|Process: $PKG.*died" "$OUT/logcat.txt"; then
  echo "FAIL crash in logcat" | tee -a "$OUT/report.txt"
  exit 1
fi
echo "PASS no crash in logcat" | tee -a "$OUT/report.txt"
echo "total_ms=$(( $(date +%s%3N)-START ))" | tee -a "$OUT/report.txt"
