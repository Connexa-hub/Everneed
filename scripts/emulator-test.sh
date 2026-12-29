#!/usr/bin/env bash
set -u
PKG=com.everneed.store
OUT=emulator-evidence; mkdir -p "$OUT"
APK=$(find "${1:-.}" -name '*.apk' | head -1)
[ -n "$APK" ] || { echo "FAIL no APK"; exit 1; }
echo "APK $APK" | tee "$OUT/report.txt"
adb wait-for-device
START=$(date +%s%3N)
adb install -r "$APK" | tee -a "$OUT/report.txt" || exit 1
# update-over-install proof
adb install -r "$APK" | tee -a "$OUT/report.txt" || exit 1
adb logcat -c
adb shell am force-stop $PKG
T0=$(date +%s%3N)
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 8
T1=$(date +%s%3N); echo "launch_ms=$((T1-T0))" | tee -a "$OUT/report.txt"
shot(){ adb exec-out screencap -p > "$OUT/$1.png"; adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull /sdcard/ui.xml "$OUT/$1.xml" >/dev/null 2>&1 || true; }
swipe_check(){
  name=$1; req=${2:-required}; shot "$name-before"
  adb shell input swipe 540 1700 540 700 350; sleep 2; shot "$name-after"
  if cmp -s "$OUT/$name-before.png" "$OUT/$name-after.png"; then
    if [ "$req" = required ]; then echo "FAIL $name swipe: screen did not move" | tee -a "$OUT/report.txt"; FAIL=1
    else echo "INFO $name swipe: screen did not move (page may not scroll when empty)" | tee -a "$OUT/report.txt"; fi
  else echo "PASS $name swipe: content moved" | tee -a "$OUT/report.txt"; fi
  adb shell input swipe 540 700 540 1700 350; sleep 1
}
FAIL=0
shot launch
# onboarding: tap lower-centre continue/skip area a few times, harmless on Home
for i in 1 2 3; do adb shell input tap 540 2150; sleep 2; done
shot home
swipe_check home
# Shop tab: bottom pill second tab approx
T0=$(date +%s%3N); adb shell input tap 430 2280; sleep 3; T1=$(date +%s%3N)
echo "tab_shop_ms=$((T1-T0))" | tee -a "$OUT/report.txt"
shot shop; swipe_check shop
adb shell input tap 650 2280; sleep 3; shot cart; swipe_check cart info
adb shell input tap 820 2280; sleep 3; shot me; swipe_check me info
# Seller/admin: QA staging accounts secrets-only. Until identities provisioned
# (after B1/B1.5) record honest skip; never personal credentials.
if [ -n "${QA_SELLER_EMAIL:-}" ] && [ -n "${QA_ADMIN_EMAIL:-}" ]; then
  echo "QA secrets present: seller/admin login flow requires provisioned identities; screenshots me/login captured" | tee -a "$OUT/report.txt"
else
  echo "SKIP seller/admin login: QA staging secrets not set (identities after B1/B1.5)" | tee -a "$OUT/report.txt"
fi
adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|Process: $PKG.*died" "$OUT/logcat.txt"; then
  echo "FAIL crash in logcat" | tee -a "$OUT/report.txt"; FAIL=1
else echo "PASS no crash in logcat" | tee -a "$OUT/report.txt"; fi
echo "total_ms=$(( $(date +%s%3N)-START ))" | tee -a "$OUT/report.txt"
exit $FAIL
