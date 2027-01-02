#!/usr/bin/env bash
set -euo pipefail

PKG=com.everneed.store
OUT=emulator-evidence
UIA=tools/qa/emulator-uia.py
source tools/qa/emulator-evidence.sh
source tools/qa/emulator-onboarding.sh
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
  local label="$1" coords x y started elapsed attempt
  shot "tab-$label-before"
  coords="$(python3 "$UIA" tap "$OUT/tab-$label-before.xml" "$label")" || return 1
  read -r x y <<< "$coords"
  started="$(date +%s%3N)"
  adb shell input tap "$x" "$y"
  for attempt in $(seq 1 20); do
    sleep 0.25
    shot "tab-$label-poll-$attempt"
    if python3 "$UIA" verify "$OUT/tab-$label-poll-$attempt.xml" "$label" >/dev/null 2>&1; then
      elapsed=$(( $(date +%s%3N)-started ))
      cp "$OUT/tab-$label-poll-$attempt.xml" "$OUT/tab-$label.xml"
      echo "PASS tab $label selected by accessible label; response_ms=$elapsed; live bounds center ($x,$y)" | tee -a "$OUT/report.txt"
      return 0
    fi
  done
  echo "FAIL tab $label not selected within 5000ms" | tee -a "$OUT/report.txt"
  return 1
}

swipe_check() {
  local name="$1" required="$2" coords x1 y1 x2 y2 started elapsed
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
  started="$(date +%s%3N)"
  adb shell input swipe "$x1" "$y1" "$x2" "$y2" 350
  sleep 1
  shot "$name-after"
  elapsed=$(( $(date +%s%3N)-started ))
  if cmp -s "$OUT/$name-before.png" "$OUT/$name-after.png"; then
    if [ "$required" = "required" ]; then
      echo "FAIL $name swipe: screenshot unchanged" | tee -a "$OUT/report.txt"
      return 1
    fi
    echo "INFO $name swipe: screenshot unchanged (content may not scroll)" | tee -a "$OUT/report.txt"
  else
    echo "PASS $name swipe: content changed using live scrollable bounds ($x1,$y1)-($x2,$y2); gesture_elapsed_ms=$elapsed" | tee -a "$OUT/report.txt"
  fi
  adb shell input swipe "$x2" "$y2" "$x1" "$y1" 350
  sleep 0.5
}

# Resolve onboarding before attempting to identify shopper navigation.
shot launch
if ! ONBOARDING="$(python3 "$UIA" onboarding "$OUT/launch.xml" 2>"$OUT/onboarding-detect-error.txt")"; then
  echo "FAIL onboarding state/controls could not be positively identified; no navigation assertions attempted" | tee -a "$OUT/report.txt"
  cat "$OUT/onboarding-detect-error.txt" | tee -a "$OUT/report.txt"
  exit 1
fi
if [ "$ONBOARDING" = "NONE" ]; then
  echo "INFO onboarding absent; canonical shopper tabs positively identified at launch" | tee -a "$OUT/report.txt"
else
  if ! parse_onboarding_result "$ONBOARDING"; then
    echo "FAIL malformed onboarding selector result (expected tab-delimited label, x, y): $ONBOARDING" | tee -a "$OUT/report.txt"
    exit 1
  fi
  LABEL="$ONBOARDING_LABEL"
  X="$ONBOARDING_X"
  Y="$ONBOARDING_Y"
  echo "INFO onboarding detected: $LABEL at live UIA bounds center ($X,$Y)" | tee -a "$OUT/report.txt"
  adb shell input tap "$X" "$Y"
  FOUND_HOME=0
  for attempt in $(seq 1 20); do
    sleep 1
    shot "onboarding-after-$attempt"
    if python3 "$UIA" onboarding "$OUT/onboarding-after-$attempt.xml" > "$OUT/onboarding-state.txt" 2> "$OUT/onboarding-error.txt"; then
      if [ "$(cat "$OUT/onboarding-state.txt")" = "NONE" ]; then
        python3 "$UIA" tabs "$OUT/onboarding-after-$attempt.xml" > "$OUT/tabs.txt"
        FOUND_HOME=1
        echo "PASS onboarding action $LABEL completed; controls cleared and canonical tabs identified (poll $attempt)" | tee -a "$OUT/report.txt"
        break
      fi
    fi
  done
  if [ "$FOUND_HOME" -ne 1 ]; then
    echo "FAIL onboarding did not transition to identifiable shopper navigation after $LABEL" | tee -a "$OUT/report.txt"
    cat "$OUT/onboarding-error.txt" 2>/dev/null || true
    exit 1
  fi
fi

# Only now require Home / Shop / Cart / Me (or Settings for authenticated users).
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
if grep -E "FATAL EXCEPTION|Process: $PKG.*died|ANR in $PKG" "$OUT/logcat.txt"; then
  echo "FAIL crash_or_anr_detected=true (see logcat.txt)" | tee -a "$OUT/report.txt"
  exit 1
fi
if ! adb shell pidof "$PKG" >/dev/null 2>&1; then
  echo "FAIL app process not alive after navigation; crash_or_exit suspected" | tee -a "$OUT/report.txt"
  exit 1
fi
echo "PASS crash_or_anr_detected=false; app process alive after navigation traversal" | tee -a "$OUT/report.txt"
echo "total_ms=$(( $(date +%s%3N)-START ))" | tee -a "$OUT/report.txt"
