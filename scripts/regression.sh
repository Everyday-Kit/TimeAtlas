#!/bin/sh
# Run from repository root after npm ci and Playwright installation.
# Optionally pass a prior release dist directory for an actual upgrade.
set -eu
unset TIMEATLAS_SMOKE_ONLY
npm run check
npm test
npm run build
node --import tsx scripts/check-annual.mjs
for suite in interaction ui acceptance recovery update solar daylight card_interactions card_bench playback distribution migration order charts annual zones offline_tools; do
  echo "Testing $suite"
  python -u "tests/browser/$suite.py" .
done
python -u tests/browser/storage.py . "$@"
