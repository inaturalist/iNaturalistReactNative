---
name: inat-review
description: Reviews a diff, branch, or pull request in the iNaturalistReactNative app against this repo's severity floor, review lenses and path-scoped rules. Use when asked to review changes, review a branch, review a PR, or look over a diff here.
argument-hint: [lens] [target]
---

# iNat code review

`/code-review` is the engine. This wrapper adds what it cannot know: what the change was for,
which of this repo's rules apply, the severity floor, and whether the filter actually ran.

## 1. Resolve the target

Default `main...HEAD` — three dots, so commits that landed on `main` after the branch point
stay out. Also accepts a PR number, a path, or `--staged`.

## 2. Establish intent

One sentence, from the `MOB-` id in the branch name via the Linear MCP, or `gh pr view` for a
PR number. If it cannot be determined, say so: a review without intent cannot apply the scope
rule and will over-flag.

## 3. Load the context, in this order

1. `REVIEW.md` at the repo root.
2. All three lenses in `agent-docs/review/`: `platform.md`, `security.md`, `quality.md` — all
   three, on every default run. They carry no `paths:` frontmatter, so nothing else surfaces a
   platform or security problem. Never make this conditional.
3. The rules in `.claude/rules/` matching `git diff --name-only <target>`.

A lens argument narrows step 2 to one file: `platform`, `security` and `quality` resolve under
`agent-docs/review/`, any other lens name under `.claude/rules/`.

## 4. Delegate

Invoke `/code-review` on the target; it inherits this conversation, so `REVIEW.md` and the
loaded rules ride along. If it cannot be reached without losing that context, review here
instead under the same rules. Never pass `--comment`; the PR-comment hook is project policy.

## 5. Check the drop report

`REVIEW.md` requires candidates, reported, and one line per drop. If none comes back, say so
plainly: the filter did not reach the review. Do not paper over that by inventing a report.

## 6. Capture rejections

Ask once which reported findings were bad; "none" and silence are both fine answers. A
rejection that will recur becomes one do-not-flag line in `REVIEW.md` citing the PR. A dispute
with a *drop* is worth more — the filter is over-suppressing, so report it and loosen the rule.
