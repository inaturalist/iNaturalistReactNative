---
paths:
  - "**/src/components/Match/V2/**"
  - "**/tests/unit/components/Match/V2/**"
---

# Match V2 modules

## A module

- `Component` takes **no props**; it reads everything through `useMatchV2()`.
- Put the visibility rule in `isVisible`, never as an early return in the component, or the
  order and the gaps between modules go wrong.
- Never decide position inside a module. Order belongs to `getModuleOrder( state )` in
  `modules.ts`.
- No outer margins. `MatchV2Modules` owns the gaps between modules.
- Need a field, value or action that is not in the state? Add it to `types.ts` and
  `deriveMatchState`, with tests, in the same PR.

## Data

- Modules never fetch. Add a field to `MatchV2Data` in `types.ts`, a wrapper in `src/api/`,
  and the query to `useMatchV2Data`, then add it to `failed` and to the retry effect. Enable
  the query only when a module that shows it can be visible.
- An optional extra, such as an ID tip on an other-match card, stays out of `failed`.
- Spread `MATCH_QUERY_OPTIONS` into every query. Nothing fetches while `state.isOffline`, and
  nothing refetches on reconnect or focus; only retry does.
- Key a query for what it fetches, not for Match, so other screens share the cache. If its
  fields differ from another query under the same key, put the difference in the key.
