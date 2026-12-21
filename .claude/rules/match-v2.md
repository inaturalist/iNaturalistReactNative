---
paths:
  - "**/src/components/Match/V2/**"
  - "**/tests/unit/components/Match/V2/**"
---

# Match V2 modules — rationale in `agent-docs/architecture/match-v2.md`

## A module

- A module is `{ key, isVisible( state ), Component }`, the default export of its own file in
  `modules/`. `Component` takes **no props**; it reads everything through `useMatchV2()`.
- Put the visibility rule in `isVisible`, never inside the component, or the order and the
  gaps between modules go wrong.
- Never decide position inside a module. Order belongs to `getModuleOrder( state )` in
  `modules.ts`.
- No outer margins. `MatchV2Modules` owns the gaps between modules.
- Need a field, value or action that is not in the state? Add it to `types.ts` and
  `deriveMatchState`, with tests, in the same PR.
- Placeholder modules render `ModuleStub` and may skip translation. A real module uses `t()`.
  Keep any `testID` the requirement tests in `tests/integration/MatchRequirements` read.

## Data

- Modules never fetch. Add a field to `MatchV2Data` in `types.ts`, a wrapper in `src/api/`,
  and the query to `useMatchV2Data`, and include it in `refetch` and `failed`. Enable the
  query only when a module that shows it can be visible.
- Nothing fetches while `state.isOffline`, and nothing refetches on reconnect or focus; only
  retry does.
- Key a query for what it fetches, not for Match, so other screens share the cache.

## Tests

- Render the module inside `MatchV2Provider` with a state from `deriveMatchState`, `jest.fn()`
  actions, and `data` set to what the module shows, or `NO_MATCH_V2_DATA` (every field idle).
