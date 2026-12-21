---
paths:
  - "**/e2e/**"
---

# End-to-end tests

Two frameworks, easy to conflate:

- **Detox** — the `*.e2e.js` specs, run against a purpose-built release binary through the
  `e2e:*` npm scripts. This is what CI runs.
- **Maestro** — YAML flows in `e2e/maestro/`, run against whatever app is installed on a
  booted device. Local only; nothing in CI runs them.

## Detox

- Build and test both need `MOCK_MODE=e2e`: `metro.config.js` reads it to resolve
  `*.e2e-mock` files ahead of the real ones. The `e2e:*` scripts set it; a hand-typed
  `npx detox` does not, and the app then hits real device services.
- Every spec's setup **deletes all observations** of the `.env` `E2E_TEST_USERNAME` account
  (`sharedFlows/resetUserForTesting.js`). Its username allowlist is the only guard; never
  add a real account to it.

## Maestro

- Select by `id:`, not text. Text selectors break in every non-English locale.
- Guard the first-run screens so a flow can run twice (`runFlow: when: visible:`, as in
  `maestro/ios/linkIntoApp.yaml`).
- `back` does nothing on iOS; tap `header-back-button` or `BackButton`.

## testID naming

`ComponentName.elementName` (`ObsEdit.saveButton`); list items
`` `ComponentName.${item.id}` ``; nested `` `${parentTestID}.child` ``. Don't add new
hyphenated IDs (`add-obs-button`). Adding a `testID` must not change logic, handlers or styles.
