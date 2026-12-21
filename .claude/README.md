# `.claude/`

The checked-in parts of this repo's Claude Code configuration: `CLAUDE.md` and
the path-scoped rules. Everything else here — settings, hooks, skills, local
worktrees, caches — is personal and stays gitignored.

| Path | What it is |
| --- | --- |
| `CLAUDE.md` | Entry point. Imports `../AGENTS.md` and adds the Claude-only notes below the import. |
| `rules/` | Path-scoped rules. Each has a `paths:` frontmatter and loads only when a matching file is read. |

## What is portable and what is not

`../AGENTS.md` is tool-agnostic on purpose, so Codex and Cursor users get the
same core guidance. **`rules/` is Claude Code specific** — path-scoped rule
loading is a Claude Code feature, and another tool ignores these files. Keep
anything every agent needs in `AGENTS.md`, not in a rule.

## Conventions

- **Rules are instructions.** Keep a rule under 40 lines — a long rule competes
  for attention with the rest of the loaded context. A fact tied to one spot in
  the code goes in a comment there, not in a rule. `agent-docs/` is only for
  reference an agent opens deliberately (a cross-subsystem map, a procedure);
  agents rarely open it, so nothing that prevents a mistake belongs only there.
  A rule that rests on such a doc names it.
- **Don't restate a rule in `AGENTS.md`.** `AGENTS.md` loads every session; a
  rule loads only when it is relevant. Duplicating it costs context and lets the
  two drift. The one exception is a rule whose mistake is made outside its own
  `paths:` — most `useStore` callers are in `src/components/`, not
  `src/stores/` — so a few Realm and API rules also appear under Hard rules in
  `AGENTS.md`. Widening the rule's `paths:` is the wrong fix: it would load the
  whole rule on every component edit.
- **Keep the rules table in `AGENTS.md` in step.** Other tools have no path-scoped loading;
  that table and its "applies to" column are how they find a rule. Adding a rule or changing
  its `paths:` means updating the row.
- **Commands live in `AGENTS.md` only.** It always loads, and you need a command
  from wherever you happen to be. A rule states the standard and points at the
  doc; it does not carry the invocation.
- **Don't quote numbers that move** — error counts, versions, schema numbers.
  Name the file or command that has the current value.

## Adding to this

A convention Claude gets wrong twice belongs in `AGENTS.md` or a rule.
