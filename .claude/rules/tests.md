---
paths:
  - "**/tests/**"
---

# Tests

The reasons behind these, and what the global Jest setup does behind your back:
`agent-docs/testing/test-core.md`.

- Assert user-visible behavior, not implementation. A few meaningful cases beat coverage: a test
  that restates the implementation fails on every refactor and catches nothing. Keep to one or
  two comments per file.
- Pair every element query with a semantic matcher — `toBeVisible()`, `toBeDisabled()`,
  `toBeChecked()`, `toBeExpanded()`. `getBy*`/`findBy*` already fail when nothing matches, so
  `toBeTruthy()` on an element adds nothing; `toBeVisible()` also fails when it is there but
  hidden. `toBeTruthy()` stays fine for plain values. Many older tests use it on elements;
  don't copy them.
- `const actor = userEvent.setup()` for presses. `fireEvent` only for `changeText`, focus, and
  fake-timer timing such as debounce. Many older tests still use `fireEvent.press`; don't copy them.
- Factory overrides go in the second argument and are deep-merged: arrays **append** and
  functions are **called**, so a `jest.fn()` override is stored as its return value. Spread the
  result to replace an array or a method stub.
- If the code under test reads Realm through `useQuery`, use the `// UNIQUE REALM SETUP` block
  with `makeRealmHooks( __filename )`. The global mock's `useQuery` returns `[]`, so a list
  renders empty and an absence assertion passes vacuously.
- Set store state with `useStore.setState`; it resets after every test.
