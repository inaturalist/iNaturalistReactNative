# CLAUDE.md

Project guidance for AI coding agents lives in [AGENTS.md](../AGENTS.md), the tool-agnostic
source of truth. Claude Code imports it below; keep all edits in `AGENTS.md`.

@../AGENTS.md

## Claude Code specifics

Everything above is shared with other agent tools. These parts are Claude Code only, and are
described in [.claude/README.md](./README.md):

- `.claude/rules/` — path-scoped rules that load when a matching file is read. Do not restate
  their content in `AGENTS.md`.
- `.claude/hooks/` — `git push`, `gh pr comment`/`review` and comment-endpoint writes are
  denied by a `PreToolUse` hook; the Figma and Linear MCP servers are held read-only. A denial
  is project policy, not a permission prompt to work around. A `PostToolUse` hook runs
  `eslint --fix` on each edited file under `src/` or `tests/`.
- `.claude/skills/` — follow the open Agent Skills spec, so they are portable.
