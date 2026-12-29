# AGENTS.md

Guidance for AI coding agents working in this repository. Tool-agnostic on purpose — Claude
Code imports this file from `.claude/CLAUDE.md`, and Codex/Cursor users read it directly.

## The app

iNaturalist's React Native client. The audience is global and skews toward low-end Android
devices, often out of signal in the field. Every observation is written to Realm locally and
uploaded later, so a feature that only works online is a broken feature. Tablets are not a
target: lay out for phones, and don't add tablet-specific layouts or new `isTablet` branches.

## Commands you cannot guess

- `npm start -- --reset-cache` — Metro caches the alias map and the compiled Tailwind CSS.
  After touching `babel.config.js` or `tailwind.config.js`, a plain `npm start` serves a
  stale bundle and the failure looks like a code bug.
- One test: `npx jest PATH_TO_FILE -t 'TEST NAME'`; `npx jest --findRelatedTests <files>` for
  the tests covering those files. `npm test` runs integration then unit;
  `npm run test:unit` / `test:integration` run one half.
- `npm run lint` is ESLint plus RuboCop (the Ruby in `fastlane/`), so it needs Bundler;
  `npm run lint:eslint` is the JS half alone.
- `npm run lint:tsc` is the only real type check. Bare `npx tsc --noEmit` stops at Flow
  syntax errors in the remaining `.js` files and never type-checks anything, so a clean or
  unchanged run proves nothing. `lint:tsc` has a large pre-existing error baseline; the
  standard is **no new errors in the files you touch** — filter by your filenames and compare
  against the pre-change state. TS7016 implicit-`any` from importing untyped `.js` modules is
  part of the baseline — do not add `@ts-ignore` for it. Some `.js` files still carry Flow
  annotations that nothing checks; don't strip them from a file you aren't converting, since
  they seed its TypeScript types. Converting a file adds it to the check, so its old errors
  appear as new: fix the ones your change is about, and fix a type at its producer
  (`realm.objects<RealmTaxon>( "Taxon" )`), not with a cast at the call site.
- `npm run translate` after editing `src/i18n/strings.ftl`. It validates Fluent syntax and
  builds the JSON; broken syntax fails the pre-commit hook, not your test run.
- `npm run icons` after changing `src/images/icons/`, then rebuild natively. Icon fonts are
  assets and do not hot reload.
- `npm run add-example-model` — the computer-vision model files are not in the repo, so the
  AI camera silently does nothing until you fetch them.
- `npx react-native clean-project` for build failures a cache reset does not fix.
- `npx patch-package <pkg>` failing with no output (a bare `{status: 1, output: [null,null,null]}`
  thrown from `makePatch.js`) is npm's `allow-remote` setting blocking its temp-folder install
  when the lockfile resolves the package to a tarball URL, common for `@react-navigation/*`.
  Add a root `.npmrc` with `allow-remote=all`, regenerate the patch, then delete the `.npmrc`;
  never commit it, since it loosens a supply-chain protection.

## Hard rules

- **Never pass a live Realm object between components.** It mutates under React without a
  re-render, and any access after its row is deleted throws. Convert to a plain object first.
- **Every API call goes through a wrapper in `src/api/`.** Calling `inatjs` directly skips
  `handleError`, which turns the failure into the `INatApiError` whose `status` retry logic
  and callers branch on, and logs 401s and 429s.
- **Never silence a type error you cannot honestly fix.** `as unknown as X`, non-null `!`, and
  widening to `object`/`Function` quiet `tsc` while shipping the mismatch. Leave a legitimate
  mismatch reported; it is an honest TODO and reviewers diff the baseline.
- **State that must survive a trip to the camera or ObsEdit, or a tab reset, belongs in a
  Zustand slice**, not React context. Leaving the tab navigator unmounts every tab, and
  re-tapping a tab or leaving Menu/Notifications rebuilds the whole tab tree.
- ESLint (`.eslintrc.js`) is the style authority — note its spaces inside parens,
  `if ( condition ) { }`, and module aliases instead of relative paths. Run
  `npm run lint:fix` rather than hand-formatting.

## Repo etiquette

- Issues live in Linear with `MOB-` identifiers. Branch as `mob-{number}-{short-description}`.
- `.husky/pre-commit` runs a `ggshield` secret scan, `lint-staged` (ESLint `--fix`), and
  `npm run translate` — then stages the regenerated `src/i18n/l10n/` files. Expect your
  commit to gain files. They are built from the working-tree `strings.ftl`, so the hook
  refuses to commit while `strings.ftl` has unstaged changes: commit it with its output.

## Where else to look

Path-scoped rules in `.claude/rules/`. Claude Code loads each one automatically when a
matching file is read; with another tool, read the matching rule before editing those paths.

| Rule | Applies to |
| --- | --- |
| `realm.md` | `src/realmModels/` |
| `api.md` | `src/api/`, `src/sharedHooks/`, `src/uploaders/` |
| `i18n.md` | `src/i18n/`, `src/components/` |
| `nativewind.md` | `src/components/`, `src/navigation/`, `src/appConstants/` |
| `navigation.md` | `src/navigation/` |
| `accessibility.md` | `src/components/` |
| `performance.md` | `src/components/` |
| `tests.md` | `tests/` |
| `e2e.md` | `e2e/` |
| `match-v2.md` | `src/components/Match/V2/` and its unit tests |

Reference docs in `agent-docs/` — read the relevant one *before* changing a subsystem:

| Doc | What it is for |
| --- | --- |
| `architecture/media-filesystem-lifecycle.md` | Which directories hold media, what empties them and when, and why deleting an observation frees no disk |
| `testing/scroll-benchmarking.md` | Measuring list scroll performance on a physical Android device |

Confirm anything visual or device-dependent on a running device or simulator. A passing
test is not evidence that the camera, the map, or a layout actually works. When driving the
app:

- Tap by id or text from the view hierarchy, never by coordinates read off a screenshot:
  screenshots are in pixels, taps in points.
- Relaunching clears only JS memory (React Query, unpersisted Zustand). Realm and MMKV
  survive; uninstall to start clean.
- `console.log` does not reach Metro's terminal. Log through `log.extend( "TAG" )` and read
  the file under `logFileDirectory` (`react-native-logs.config.ts`) in the app's data
  container.
