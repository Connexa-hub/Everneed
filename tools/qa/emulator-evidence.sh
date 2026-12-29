#!/usr/bin/env bash
# Copy a UIAutomator dump into current.xml without clobbering it when both
# paths already identify the same file (the "shot current" case).
copy_current_ui_dump() {
  local source_path="$1"
  local destination_path="$2"

  if [[ "$source_path" -ef "$destination_path" ]]; then
    return 0
  fi

  cp -- "$source_path" "$destination_path"
}
