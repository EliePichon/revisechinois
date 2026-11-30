#!/usr/bin/env bash
# PostToolUse (Edit|Write|MultiEdit): format + autofix the edited file, report remaining errors to Claude.
set -u
file=$(jq -r '.tool_input.file_path // empty')
cd "$CLAUDE_PROJECT_DIR" || exit 0
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0
case "$file" in
  */node_modules/* | */dist/* | */public/data/*) exit 0 ;;
  *.ts | *.js | *.cjs | *.svelte) ;;
  *.json | *.md | *.yml | *.html | *.css) npx prettier --write --log-level warn "$file" >/dev/null 2>&1; exit 0 ;;
  *) exit 0 ;;
esac
npx prettier --write --log-level warn "$file" >/dev/null 2>&1
if ! out=$(npx eslint --fix --max-warnings 0 "$file" 2>&1); then
  echo "$out" >&2
  exit 2
fi
