# Match V2

Rules version: `.claude/rules/match-v2.md`. This doc is the *why*.

Match V2 is the redesigned Match screen, behind the `match_v2` feature flag.
V1's `MatchContainer` still runs both versions: it fetches the AI's suggestions,
handles location, saving and navigation, and with the flag on renders
`MatchV2Screen` instead of V1's `Match`.

## Why modules are shaped this way

Each module is built and tested on its own, often by a different person in a
parallel PR. The constraints all serve that:

- **Order is derived from state, not written into JSX.** `getModuleOrder( state )`
  decides it, so a module never needs to know its neighbors. When data was
  missing at the start (`startedWithMissingData`), Your observation moves up for
  the whole visit — a decision about the whole screen, which no single module
  could make.
- **Visibility is a separate function, not an early return in the component.**
  The list needs to know what is visible to order it and space it; a component
  that renders `null` still takes a slot and its gap.
- **No props and no outer margins.** Everything comes from `useMatchV2()`, and
  `MatchV2Modules` owns the gaps. Module PRs touch only their own files, and the
  spacing pass is a one-file change.
- **`deriveMatchState` is a pure function** from the observation and the AI's
  results to `MatchV2State`, which is what makes a module testable without the
  container.

## Why modules don't fetch

All online data comes from `useMatchV2Data`, which `MatchContainer` runs. One
request serves every module that shows it, and retry can refetch everything at
once. `MATCH_QUERY_OPTIONS` sets `networkMode: "always"`: without it, a request
made after the connection drops waits and then loads by itself on reconnect,
changing the screen without the person asking.

A taxon request with its own field list gets its own wrapper in `api/taxa.ts`
(`fetchMatchTaxon`), named for its purpose, so the fields live with the function
rather than with each caller. Keying the query for what it fetches rather than
for Match lets other screens share the cache; if the fields differ from another
screen's query of the same name, put the difference in the key.

## Connection fields

Three fields that look interchangeable and are not:

| Field | Means |
|-------|-------|
| `isOffline` | No connection when the result appeared, or at the last retry (NetInfo). Held in between, so a flapping connection doesn't change the screen |
| `usingOfflineSuggestions` | Showing an offline result from the on-device model. Also happens *online* when the server fails |
| `serverFailed` | The online request errored or timed out while connected |

The offline banner shows on `isOffline || serverFailed`. Because `isOffline` is
held, nothing fetches or refetches on reconnect or focus; the screen changes only
when the person taps retry.

## Testing

- **Requirement tests** in `tests/integration/MatchRequirements` record how V1
  behaves, and run against V1 only: `matchHarness.js` has no `v2` entry in its
  `IMPLEMENTATIONS` map yet. That folder's README says how to add one and run it
  with `MATCH_IMPL=v2`.
- **By hand:** turn `match_v2` on under Feature Flags on the Developer screen,
  then open Match. The override is not persisted, so a reload turns it off. The
  UI Library's Match V2 Fixtures demo renders named states without the AI camera.
