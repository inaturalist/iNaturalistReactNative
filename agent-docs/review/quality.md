# Quality lens

Efficiency, reuse, readability and comments are one pass, not four — and the pass that most
easily degenerates into nits, so it ends with a list of what it will not say.

## Reuse

The repo-specific part a general reviewer cannot know is where to look before writing
something new:

- `src/sharedHelpers/` (~50 modules) and `src/sharedHooks/` (~50) are the first stop for any
  new helper or hook. Date formatting, permissions, geolocation, logging, image resizing,
  sorting and Realm-write safety already exist there.
- `src/components/SharedComponents/` (~65 entries) holds the UI primitives — buttons, lists,
  headers, media display. A new one-off button in a feature directory is usually one of these
  with a prop it does not have yet.
- Third-party visual components come from `components/styledComponents`, where `cssInterop`
  registration lives — not the raw package.
- Realm field-selection constants (`Taxon.LIMITED_TAXON_FIELDS`, `User.LIMITED_FIELDS`,
  `Photo.PHOTO_FIELDS`) exist so query shapes stay consistent. A hand-written `fields` object
  duplicating one of them is worth a line.

A near-duplicate is a finding only when the existing thing genuinely fits; "there might be
something similar" is not.

## Efficiency

Redundant work, not micro-optimization: the same query issued twice in one render tree, a list
mapped three times where one pass would do, an effect refetching on an unchanging dependency,
data fetched then discarded. State the waste concretely — how often, what it costs — or drop
it. Hot-path rules live in `.claude/rules/performance.md` and load on their own; not here.

## Comments

- A comment is for a human reader and carries only non-obvious information. Concrete beats
  vague: one naming the upstream issue, platform bug or API quirk earns its line; one
  restating the code does not.
- **Never a comment that explains or justifies a change.** Rationale belongs in the PR body.
  This is in `REVIEW.md` as a do-not-flag, and it applies to comments you would *suggest* as
  much as to ones the diff adds.
- Trimming a low-value comment in a file you are already touching is fair; going hunting for
  them is out of scope.

## Readability

Naming that says what the thing is rather than what it holds; a function whose body fits its
name; early returns instead of nested conditionals. These reach past what the linter sees, so
they are worth stating — but each still needs the severity floor in `REVIEW.md` behind it.

## This pass does not flag

- Anything ESLint owns: formatting, quote style, line length, unused vars, **import order**
  (`simple-import-sort`), relative imports that should be aliases, missing a11y props,
  hardcoded strings.
- Naming or structure preferences with no stated cost. "Consider renaming" is not a finding.
- Refactors the author did not set out to do, and pre-existing code the diff only moves.
- Test coverage for behavior the diff did not touch.

If a quality observation cannot state a failure scenario or a concrete cost, `REVIEW.md`
drops it — and it says so in the drop report rather than reporting it anyway.

---

*Verified against 909ec2089.*
