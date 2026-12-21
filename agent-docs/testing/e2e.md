# End-to-End Testing (Detox & Maestro)

Two E2E frameworks coexist, and they are easy to conflate:

- **Detox** — Jest specs in `e2e/`, run against a purpose-built release binary through the
  `e2e:*` npm scripts. This is what CI runs (`.github/workflows/e2e_*.yml`).
- **Maestro** — YAML flows in `e2e/maestro/{ios,android}/`, run against whatever app is already
  installed on a booted device. Local only; nothing in CI runs them.

## Detox

- **`MOCK_MODE=e2e` is mandatory on both build and test.** `metro.config.js` reads it to resolve
  `*.e2e-mock` files ahead of the real ones (for example
  `src/sharedHelpers/geolocationWrapper.e2e-mock`). Without it the app hits real device services.
  The `e2e:*` scripts set it; a hand-typed `npx detox` does not.
- Detox uses the real network and the `E2E_TEST_USERNAME` / `E2E_TEST_PASSWORD` account from
  `.env`. Every spec's setup **deletes that account's observations**
  (`e2e/sharedFlows/resetUserForTesting.js`, called from `e2e/helpers.js`). The username
  allowlist there is the only guard; never add a real account to it.
- Detox writes artifacts to `artifacts/` at the repo root, not `e2e/artifacts/`.

## Maestro

- Select by `id:`, not text. Text selectors break in every non-English locale.
- Guard the first-run screens so a flow can run twice; `e2e/maestro/ios/linkIntoApp.yaml` has
  the `runFlow: when: visible:` pattern.

### testID naming

`ComponentName.elementName` (`ObsEdit.saveButton`); for list items
`` `ComponentName.${item.id}` ``; nested, `` `${parentTestID}.child` ``. Older hyphenated IDs
(`add-obs-button`) remain; don't add new ones. Adding a `testID` must not change logic, handlers
or styles.

## Verifying changes in the running app

Gotchas when driving the live app (for example with the Maestro MCP tools) rather than running a
suite:

- **Tap by id or text from the view hierarchy, never by coordinates read off a screenshot.**
  Screenshots are in pixels and taps are in points, so the coordinates land on the wrong element.
- **`back` does nothing on iOS.** Tap `header-back-button` or `BackButton` instead.
- **Relaunching clears only JS memory** (the React Query cache, Zustand state that isn't
  persisted). Realm and MMKV survive; uninstall to start clean.
- **`console.log` does not reach Metro's terminal**; it goes to React Native DevTools. To read
  logs from the command line, log through `log.extend( "TAG" )` from `react-native-logs.config`
  and read the file under `logFileDirectory` in that config, inside the app's data container
  (`xcrun simctl get_app_container booted org.inaturalist.iNaturalistMobile data` on iOS).
