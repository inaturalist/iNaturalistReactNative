---
paths:
  - "**/tests/**"
---

# Tests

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
- If the code under test reads Realm through `useQuery`, copy the `// UNIQUE REALM SETUP` block
  with `makeRealmHooks( __filename )` from `tests/integration/MyObservationsSimple.test.js`;
  many copies of the block leave `useQuery` out. The global mock's `useQuery` returns `[]`, so a
  list renders empty and an absence assertion passes vacuously. The block's `useQuery` does not
  re-render on writes: write to Realm before rendering.
- Set store state with `useStore.setState`; it resets after every test.
