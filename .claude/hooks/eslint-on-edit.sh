#!/usr/bin/env bash
# PostToolUse: run ESLint --fix on the single file that was just edited, so
# style and lint problems land in Claude's context now rather than at
# pre-commit. Exit 2 feeds the remaining problems back to Claude.
#
# Scoped to lintable source (src/ and tests/, JS/TS only) to stay cheap;
# measured at roughly 1-2s per file.

file_path=$(jq -r '.tool_input.file_path // ""')

[ -n "$file_path" ] || exit 0

case "$file_path" in
  */src/*.js|*/src/*.jsx|*/src/*.ts|*/src/*.tsx) ;;
  */tests/*.js|*/tests/*.jsx|*/tests/*.ts|*/tests/*.tsx) ;;
  src/*.js|src/*.jsx|src/*.ts|src/*.tsx) ;;
  tests/*.js|tests/*.jsx|tests/*.ts|tests/*.tsx) ;;
  *) exit 0 ;;  # not lintable source; leave it alone
esac

[ -f "$file_path" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Key off the exit status, not the output: the repo carries dozens of
# pre-existing warnings, and firing on those would make the hook noise on
# every edit to an affected file. Errors are what CI fails on.
output=$(npx eslint --fix "$file_path" 2>&1)
status=$?

[ "$status" -eq 0 ] && exit 0

printf 'ESLint problems remain in %s after --fix:\n\n%s\n' "$file_path" "$output" >&2
exit 2
