# Internationalization: why the rules exist

Rules version: `.claude/rules/i18n.md`. Source strings are Fluent, in `src/i18n/strings.ftl`;
its header holds the file's own format notes.

## Keys are the join key against every locale

Translations are maintained by volunteers in Crowdin, matched to `strings.ftl` by key alone.
Reusing a key for new content does not invalidate the existing translations, so every locale
silently keeps displaying the previous wording. Nothing in the build catches it.

Double-dash disambiguation (`Unknown--rank`, `Unknown--taxon`) exists because translators see
the key and the English string, not the screen — one English word often needs different words
per context. The same reason makes a variable costly: the translator cannot tell whether
`{ $username }` is a subject or an object, or what gender a `{ $taxon }` takes.

## What the translate build checks

The translate step (`scripts/i18ncli/ftl.js`) runs, in order: Fluent validation, then
re-alphabetizing `strings.ftl` (so where you insert a string does not matter), then two
cross-checks against the code, then the JSON the app loads.

The cross-checks find keys by regex — a string literal as the first argument to `t(`, or
`i18nKey="…"`. So:

- A key in `strings.ftl` that no code references by literal fails the build, and the JSON is
  not regenerated. Add the key and its usage together.
- A key the code builds at runtime is invisible to both checks. If it does not exist, nothing
  fails; the app shows the raw key. `TaxonDetailsTitle.tsx` shows the safe shape: a literal
  `t()` call per rank, with the template-literal call only as a fallback.
