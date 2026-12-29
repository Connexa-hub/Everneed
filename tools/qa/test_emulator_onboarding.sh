#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UIA="$ROOT/tools/qa/emulator-uia.py"
source "$ROOT/tools/qa/emulator-onboarding.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cat > "$TMP/skip.xml" <<'XML'
<hierarchy>
  <node text="Skip" content-desc="" clickable="true" visible-to-user="true" bounds="[800,50][1050,160]" />
</hierarchy>
XML
cat > "$TMP/start-shopping.xml" <<'XML'
<hierarchy>
  <node text="Start shopping" content-desc="" clickable="true" visible-to-user="true" bounds="[200,1800][900,2000]" />
</hierarchy>
XML

skip_output="$(python3 "$UIA" onboarding "$TMP/skip.xml")"
if ! parse_onboarding_result "$skip_output"; then
  echo "FAIL shell parser rejected selector Skip output: $skip_output" >&2
  exit 1
fi
[[ "$ONBOARDING_LABEL" == "Skip" && "$ONBOARDING_X" == "925" && "$ONBOARDING_Y" == "105" ]] || {
  echo "FAIL Skip coordinates misparsed: label=$ONBOARDING_LABEL x=$ONBOARDING_X y=$ONBOARDING_Y" >&2
  exit 1
}
echo "PASS Skip selector output parsed as label=Skip x=925 y=105"

start_output="$(python3 "$UIA" onboarding "$TMP/start-shopping.xml")"
if ! parse_onboarding_result "$start_output"; then
  echo "FAIL shell parser rejected selector Start shopping output: $start_output" >&2
  exit 1
fi
[[ "$ONBOARDING_LABEL" == "Start shopping" && "$ONBOARDING_X" == "550" && "$ONBOARDING_Y" == "1900" ]] || {
  echo "FAIL Start shopping coordinates misparsed: label=$ONBOARDING_LABEL x=$ONBOARDING_X y=$ONBOARDING_Y" >&2
  exit 1
}
echo "PASS Start shopping selector output parsed as label=Start shopping x=550 y=1900"

for malformed in "Skip 925 105" $'Skip\\t925' $'Skip\\t925\\tbad' $'Start\\tshopping\\t550\\t1900'; do
  if parse_onboarding_result "$malformed"; then
    echo "FAIL shell parser accepted malformed selector output: $malformed" >&2
    exit 1
  fi
done
echo "PASS malformed/ambiguous selector records rejected"
bash -n "$ROOT/scripts/emulator-test.sh" "$ROOT/tools/qa/emulator-onboarding.sh" "$ROOT/tools/qa/test_emulator_onboarding.sh"
echo "PASS onboarding shell syntax"
