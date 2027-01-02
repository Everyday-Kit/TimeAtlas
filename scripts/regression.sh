#!/bin/sh
# Run from repository root after npm ci and Playwright installation.
# Optionally pass a prior release dist directory for an actual upgrade.
set -u
failed=0
results=""
run() {
  label=$1
  shift
  echo "Testing $label"
  if "$@"; then
    status=PASS
  else
    status=FAIL
    failed=1
  fi
  results="$results
$status $label"
  [ "$status" = PASS ]
}
unset TIMEATLAS_SMOKE_ONLY
if [ "${1:-}" = "--built" ]; then
  shift
else
  run types npm run check
  run unit npm test
  if ! run build npm run build; then
    echo "$results
SKIP annual and browser suites (build failed)"
    exit 1
  fi
fi
# Keep serial execution by default. Parallel runs isolate each suite's log
# and wait for every process before reporting results or removing its files.
jobs=${TIMEATLAS_JOBS:-1}
logs=$(mktemp -d) || exit 1
trap 'rm -rf "$logs"' EXIT
queue=""
count=0
collect() {
  item=${queue%% *}
  queue=${queue#* }
  count=$((count - 1))
  pid=${item%%:*}
  label=${item#*:}
  run "$label" wait "$pid"
  cat "$logs/$label"
}
submit() {
  name=$1
  shift
  if [ "$jobs" -le 1 ]; then
    run "$name" "$@"
    return
  fi
  if [ "$count" -ge "$jobs" ]; then collect; fi
  "$@" >"$logs/$name" 2>&1 &
  queue="$queue$!:$name "
  count=$((count + 1))
}
run annual-data node --import tsx scripts/check-annual.mjs
for suite in dialog_api dialogs dialog_requests interaction cities artwork artwork_export artwork_offline picker ui acceptance recovery update solar daylight map_viewport card_interactions card_flip card_bench playback distribution migration order charts annual zones offline_tools calendars tab_order coverage inline_controls duration duration_mobile events event_filters observation event_views; do
  submit "$suite" python -u "tests/browser/$suite.py" .
done
submit observation-webkit env WEBKIT=1 python -u tests/browser/observation.py .
submit event_views-webkit env WEBKIT=1 python -u tests/browser/event_views.py .
submit storage python -u tests/browser/storage.py . "$@"
while [ "$count" -gt 0 ]; do collect; done
echo "$results"
exit "$failed"
