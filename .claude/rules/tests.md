---
paths:
  - "**/tests/**"
  - "**/e2e/**"
---

# Tests

The reasons behind these, and what the global Jest setup does behind your back:
`agent-docs/testing/test-core.md`. Detox, Maestro and on-device checks: `agent-docs/testing/e2e.md`.

- Assert user-visible behavior, not implementation. A few meaningful cases beat coverage: a test
  that restates the implementation fails on every refactor and catches nothing. Keep to one or
  two comments per file.
- Pair every element query with a semantic matcher — `toBeVisible()`, `toBeDisabled()`,
  `toBeChecked()`, `toBeExpanded()`. Never `toBeTruthy()` on an element: `getBy*`/`findBy*`
  already throw when nothing matches, so it asserts nothing. It stays fine for plain values.
- `const actor = userEvent.setup()` for presses. `fireEvent` only for `changeText`, focus, and
  fake-timer timing such as debounce. Many older tests still use `fireEvent.press`; don't copy them.
- Factory overrides go in the second argument and are deep-merged: arrays **append** and
  functions are **called**, so a `jest.fn()` override is stored as its return value. Spread the
  result to replace an array or a method stub.
- If the code under test reads Realm through `useQuery`, use the `// UNIQUE REALM SETUP` block
  with `makeRealmHooks( __filename )`. The global mock's `useQuery` returns `[]`, so a list
  renders empty and an absence assertion passes vacuously.
- An `inatjs` mock set with `mockResolvedValue` carries into every later test in the file. Set it
  in each test or a `beforeEach`. Never `jest.resetAllMocks()`: it wipes the defaults in
  `tests/jest.setup.js` too.
- Set store state with `useStore.setState`; it resets after every test. `zustandStorage.setItem`
  reaches only code that calls `zustandStorage.getItem`, and it does not reset.
- Mock API services and third-party libraries. Do not mock React, your own models or helpers,
  or child components.
