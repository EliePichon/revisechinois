#!/usr/bin/env bash
# Stop: refuse to end the turn while types, lint or dependency rules fail.
set -u
[ "$(jq -r '.stop_hook_active // false')" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
if ! out=$(npm run --silent check:fast 2>&1); then
  printf 'npm run check:fast a échoué, corriger avant de terminer :\n%s\n' "$(echo "$out" | tail -40)" >&2
  exit 2
fi
