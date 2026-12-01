# Match V2

## Overview

Match V2 is the enhanced Match screen, behind the `match_v2` feature flag. `MatchContainer` serves both versions: it fetches the AI's suggestions, handles location, saving and navigation, and with the flag on renders `MatchV2Screen` instead of V1's `Match`. V2 is a fixed top bar, a scrolling list of modules, and a pinned footer. Each module is built and tested on its own, and the order modules appear in is worked out from state, not written into JSX.

## Key Files

All in `src/components/Match/V2/`.

| File | Purpose |
|------|---------|
| `types.ts` | `MatchV2State`, `MatchV2Observation` and `MatchV2Actions`: everything a module can read or do |
| `deriveMatchState.ts` | Pure function from the observation and the AI's results to `MatchV2State` |
| `MatchV2Context.tsx` | `MatchV2Provider` and `useMatchV2()`, which returns `{ state, observation, actions }` |
| `modules.ts` | `ModuleKey`, the `MatchV2Module` contract and `getModuleOrder( state )` |
| `modules/` | One file per module (`About.tsx`, `Header.tsx`, …) with its `isVisible` rule and `Component`; stubs until each module's ticket lands |
| `moduleRegistry.tsx` | Looks each module up by key. Fixed: building a module doesn't touch it |
| `useMatchV2Query.ts` | How a module fetches its own data, with Match's connection and retry rules |
| `retryRegistry.tsx` | Where failed module queries register so retry refetches only Match's queries |
| `MatchV2Screen.tsx` | The frame: black status bar strip, scrolling `MatchV2Modules`, `MatchV2TopBar`, `MatchV2Footer` |

## How a module fits in

A module is `{ key, isVisible( state ), Component }`, the default export of its own file in `modules/`.

- **No props.** The component reads what it needs with `useMatchV2()`.
- **Visibility lives in `isVisible`**, not inside the component, so the order and the gaps stay right. Take the rule from the module's ticket ("Shown when CV returns species", offline behavior).
- **Order lives in `getModuleOrder`.** A module never decides where it sits. When data was missing at the start (`startedWithMissingData`), Your observation moves up for the whole visit.
- **No outer margins.** `MatchV2Modules` owns the gaps between modules, so the spacing pass is a one-file change.
- **The state is a starting point.** If a module needs a field, value or action that isn't there, add it to `types.ts` and `deriveMatchState` (with tests) in that module's PR.

Building a module means replacing the stub `Component` in its file (and its `isVisible`, if the ticket changes the rule), adding any pieces it needs next to it. Module PRs only touch their own files, so they don't conflict. Some stubs keep bare controls and test IDs that the requirement tests read; keep those test IDs, or update `readV2` in `tests/integration/MatchRequirements/matchHarness.js`, in the same PR.

## Fetching a module's own data

Data only one module needs (taxon details, community notes, seasonality, similar species) is fetched by that module, not put in the state.

```tsx
const About = ( ) => {
  const { state } = useMatchV2( );
  const taxonId = state.taxon?.id;
  const { data, isSuccess, isError } = useMatchV2Query(
    // Named for what it fetches, not for Match, so other screens can share it
    ["fetchTaxon", taxonId, ABOUT_FIELDS],
    optsWithAuth => fetchTaxon( taxonId, { fields: ABOUT_FIELDS }, optsWithAuth ),
    { enabled: !!taxonId },
  );
  if ( state.isOffline ) return null; // or whatever the module shows offline
  if ( !isSuccess && !isError ) return <AboutLoading />;
  if ( !data ) return null;
  return <AboutContent taxon={data} />;
};
```

- **Use `useMatchV2Query`.** It's `useAuthenticatedQuery` with Match's connection rules: it doesn't fetch while `state.isOffline`, and doesn't refetch on reconnect or when the app comes back, so the screen only changes when the person taps retry (MOB-2043). A failed query registers for retry while it's on screen; retry refetches those, and screens under Match in the stack aren't touched.
- **Key a query for what it fetches, not for Match.** When another screen fetches the same thing, use its key and fields, so the cache is shared. A shared key has to mean the same fetch: if the fields differ, put what differs in the key.
- **Check loading in the module.** No Suspense. Offline the query never starts, so check `state.isOffline` before showing a loading state.
- **Fetch per-item data only when it's shown.** Other possible matches fetches each match's top community note when the list is expanded, not before.

## Connection fields

| Field | Means |
|-------|-------|
| `isOffline` | The phone had no connection when the result appeared, or at the last retry (NetInfo). Held in between, so a flapping connection doesn't change the screen |
| `usingOfflineSuggestions` | Showing an offline result from the on-device model. Also happens online when the server fails |
| `serverFailed` | The online request errored or timed out while connected |

The offline banner shows on `isOffline || serverFailed`. Offline results carry only the taxon ID, scientific name, rank and iconic group, so modules that show names or photos fetch the rest online and use what's stored on the device offline.

## The container

Modules only read the context. Four tickets change `MatchContainer`, one at a time to avoid conflicts: Choose your own ID (MOB-2020), Photos and Add media (MOB-2016), Your observation (MOB-2029) and retry (MOB-2043). Actions that aren't built yet are no-ops marked `TODO(MOB-…)` in the container.

## Testing

- **Module tests:** render the module inside `MatchV2Provider` with a state built by `deriveMatchState`, as `tests/unit/components/Match/V2/MatchV2Screen.test.js` does, and `jest.fn()` actions.
- **Requirement tests:** `tests/integration/MatchRequirements` runs every scenario on V1 and V2. A module is done when its scenarios come off `v2NotYetMet.js`. Scenarios that only make sense on one version go in `oneVersionOnly.js`; see that folder's README.
- **By hand:** turn `match_v2` on under Feature Flags on the Developer screen, then open Match.

## Conventions

- Code comments reference tickets by Linear ID (`MOB-2019`).
- Stubs and other flag-only scaffolding may skip translation; real modules use `t()` like the rest of the app.
