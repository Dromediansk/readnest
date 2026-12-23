#!/usr/bin/env bash
# Copies the backup fixtures to the connected Android devices, then runs Maestro.
# Arguments go to `maestro test`. DEVICE picks the devices, separated
# by commas. With two, add --shard-split=2 to share the flows between them.
set -euo pipefail
cd "$(dirname "$0")/.."

PATH="$PATH:$HOME/.maestro/bin"

if [ -n "${DEVICE:-}" ]; then
  devices="${DEVICE//,/ }"
elif command -v adb >/dev/null; then
  devices="$(adb devices | awk '$2 == "device" { print $1 }')"
else
  devices=""
fi

for device in $devices; do
  if [[ "$device" == *-*-*-*-* ]]; then continue; fi # an iOS simulator
  adb -s "$device" push e2e/fixtures/*.json /sdcard/Download/ >/dev/null
done

if [ -n "${DEVICE:-}" ]; then
  exec maestro --device "$DEVICE" test "$@"
fi
exec maestro test "$@"
