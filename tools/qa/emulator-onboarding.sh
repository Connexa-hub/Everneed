#!/usr/bin/env bash
# Parse the selector's tab-delimited "label<TAB>x<TAB>y" contract.
# A tab delimiter preserves the embedded space in "Start shopping".
parse_onboarding_result() {
  local result="$1"
  local label x y extra
  IFS=$'\\t' read -r label x y extra <<< "$result"
  [[ "$label" == "Skip" || "$label" == "Start shopping" ]] || return 1
  [[ "$x" =~ ^[0-9]+$ && "$y" =~ ^[0-9]+$ ]] || return 1
  [[ -z "$extra" ]] || return 1
  [[ "$result" == "$label"$'\\t'"$x"$'\\t'"$y" ]] || return 1
  ONBOARDING_LABEL="$label"
  ONBOARDING_X="$x"
  ONBOARDING_Y="$y"
}
