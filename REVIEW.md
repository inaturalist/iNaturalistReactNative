# Review rules

Hard constraints for AI code review in this repo. Read this before `/code-review` or
`/inat-review`; the reviewer that applies it also applies the drop report at the bottom.

**How this file grows.** A reported finding the author rejects, and that will recur, becomes
one do-not-flag line here citing the PR. When the root cause is a convention the author should
have known instead, it goes in `AGENTS.md` or a path-scoped rule in `.claude/rules/` — that
fixes generation and review at once, and this file stays short.

## Severity floor

Report a finding only if it has concrete user-facing, correctness, or security impact.

**Every finding must state a specific failure scenario: inputs or state, then the wrong
behavior that results.** "This could be fragile" is not a failure scenario. "If
`observation.observationPhotos` is empty, `[0].photo` throws and the obs detail screen
white-screens" is.

If you cannot state one, you do not have a finding. Drop it. This applies even when the
observation is correct — being right is not sufficient.

## Scope

- Only flag problems **introduced or worsened by this diff**. Pre-existing issues in touched
  files are out of scope, including ones the diff moves, reindents, or renames without
  changing behavior.
- **Reachability alone is not a finding.** When a diff makes an existing latent bug newly
  reachable by changing control flow, do not report it unless the diff also touches the buggy
  code. (PR 3907: a navigation fix exposed a pre-existing stale-closure write in
  `deletePhotoByUri`, on a line the diff never touched.)
- Diff the branch with `git diff main...HEAD` (three dots). Two dots pulls in commits that
  landed on `main` after the branch point, so you end up reviewing other people's code and
  reporting it as this PR's problem.
- Check every finding against the **PR's stated intent** — the Linear ticket in the branch
  name, or the PR description. A valid observation that falls outside that intent is not a
  finding for this review. Refactors the author didn't set out to do, adjacent code that could
  be better, and tests for behavior the PR didn't touch all fall here.
- For tsc specifically: the repo carries a 1000+ error baseline. The standard is no *new*
  errors in files you touch, not a clean run.

## Do not flag

- **TS7016 implicit-any from untyped `.js` imports** — accepted baseline. Never suggest
  `@ts-ignore`, `as unknown as X`, or non-null `!` to quiet a type error either; `AGENTS.md`
  forbids silencing errors you can't honestly fix.
- **Comments that explain or justify a change** — rationale goes in the PR body. Suggest a
  comment only when it records an external constraint the code cannot express.
- **Anything the tooling already enforces.** Reporting these wastes the review's budget on
  things that cannot reach `main` anyway.

  Enforced automatically — never flag:
  - ESLint (Airbnb base, plus `react-native-a11y`, i18next literal checking, and the
    `module-resolver/use-alias` import rule) — formatting, quote style, spacing, line length,
    unused vars, missing a11y props, hardcoded user-facing strings, relative imports that
    should use aliases. Runs on staged files at pre-commit and across the repo in CI.
  - Flow — full `flow check` at pre-commit *and* in CI.
  - RuboCop (fastlane Ruby) — CI.
  - Unit and integration tests — CI.
  - GitGuardian `ggshield` secrets scan, and i18n regeneration from `strings.ftl` —
    pre-commit.

  **TypeScript is not in that list.** `npm run lint:tsc` is not part of `npm run lint` and does
  not run in CI — it is a manual step. Still do not report type errors as findings: the repo
  carries a 1000+ error baseline, so reviewing them line-by-line is noise, and the author is
  expected to run `lint:tsc` themselves and compare their touched files against that baseline.
  Flag a type problem only when it is also a real defect you can state a failure scenario for.

  Exception to all of the above: if a change *disables* one of these checks — an added
  `eslint-disable`, a widened ignore, a skipped test — that is worth flagging.

## Reporting drops

When findings are dropped by this file, say so at the end of the review: how many candidates,
how many reported, and one line per drop citing the rule that killed it. A filter nobody can
see is a filter nobody can correct.
