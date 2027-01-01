#!/bin/sh
# Run from repository root after npm ci and Playwright installation.
# Optionally pass a prior release dist directory for an actual upgrade.
set -eu
unset TIMEATLAS_SMOKE_ONLY
if [ "${1:-}" = "--built" ]; then
  shift
else
  npm run check
  npm test
  npm run build
fi
node --import tsx scripts/check-annual.mjs
for suite in dialog_api dialogs interaction picker ui acceptance recovery update solar daylight map_viewport card_interactions card_bench playback distribution migration order charts annual zones offline_tools calendars tab_order coverage duration events event_filters observation event_views; do
  echo "Testing $suite"
  python -u "tests/browser/$suite.py" .
done
WEBKIT=1 python -u tests/browser/observation.py .
WEBKIT=1 python -u tests/browser/event_views.py .
python -u tests/browser/storage.py . "$@"
