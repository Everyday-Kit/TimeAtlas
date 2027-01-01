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
run annual-data node --import tsx scripts/check-annual.mjs
for suite in dialog_api dialogs dialog_requests interaction picker ui acceptance recovery update solar daylight map_viewport card_interactions card_bench playback distribution migration order charts annual zones offline_tools calendars tab_order coverage duration events event_filters observation event_views; do
  run "$suite" python -u "tests/browser/$suite.py" .
done
run observation-webkit env WEBKIT=1 python -u tests/browser/observation.py .
run event_views-webkit env WEBKIT=1 python -u tests/browser/event_views.py .
run storage python -u tests/browser/storage.py . "$@"
echo "$results"
exit "$failed"
