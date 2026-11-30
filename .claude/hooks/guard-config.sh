#!/usr/bin/env bash
# PreToolUse (Edit|Write|MultiEdit): quality configs are user-owned (ENGINE.md). Claude may not edit them.
# ponytail: Bash edits (sed -i) are not covered; lefthook pre-push + CI are the backstop.
set -u
file=$(jq -r '.tool_input.file_path // empty')
rel=${file#"$CLAUDE_PROJECT_DIR"/}
case "$rel" in
  eslint.config.js | tsconfig*.json | .dependency-cruiser.cjs | knip.json | .jscpd.json | vitest.config.ts | lefthook.yml | .claude/*)
    echo "Config qualité protégée ($rel) : demander à l'utilisateur de la modifier (ENGINE.md)." >&2
    exit 2
    ;;
esac
exit 0
