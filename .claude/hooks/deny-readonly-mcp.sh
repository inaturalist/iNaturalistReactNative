#!/usr/bin/env bash
# PreToolUse guardrail: keep the Figma and Linear MCP servers read-only.
# Denies any of their tools whose action verb indicates a mutation
# (save/create/delete/upload/generate/use_figma/...). Read tools
# (get_*/list_*/search_*/extract_*/download_*/whoami/...) pass through.
#
# Detecting by verb (rather than an explicit name list) means new write
# tools added by a future server update are blocked automatically.

tool=$(jq -r '.tool_name // ""')

case "$tool" in
  mcp__plugin_figma_figma__*|mcp__plugin_linear_linear__*) ;;
  *) exit 0 ;;  # not a Figma/Linear tool; leave it alone
esac

base=${tool##*__}  # tool name without the mcp__server__ prefix

if printf '%s' "$base" | grep -qiE '^(save|create|delete|update|upload|send|add|generate|set|move|post|remove|publish|prepare|request|use)'; then
  printf '%s' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Project policy: the Figma and Linear MCP servers are read-only; mutating tools are blocked."}}'
fi

exit 0
