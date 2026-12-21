# Realm and Zustand: how the two halves divide

Rules version of this: `.claude/rules/realm.md`. This doc is the *why*.

**Realm** holds persistent observation and taxonomy data and works offline.
**Zustand** holds ephemeral UI and workflow state. The two never talk to each
other directly — an observation is built in Zustand, written to Realm on save,
and re-read from Realm afterwards.

## Not every schema bump needs a migration branch

The `migration` function in `src/realmModels/index.ts` is a stack of
`if ( oldRealm.schemaVersion < N )` branches, and the highest gate is well below
the current `schemaVersion`. That is expected: Realm requires a version bump for
any schema change, but additive changes need no data migration. A missing
branch for the latest version is not evidence that someone forgot one. Test the
upgrade from the previous version, not just a fresh install.

## Screen state that has to live in Zustand

**A React context mounted inside a bottom-tab screen cannot hold state that
should survive navigation.** Two mechanisms destroy the tree, and neither is
avoidable from inside a screen:

1. `<Mortal>` wraps the whole tab navigator
   (`src/navigation/BottomTabNavigator/index.tsx`) and unmounts it on blur. Any
   trip to `NoBottomTabStackNavigator` — camera, ObsEdit, PhotoLibrary — tears
   down all four tab stacks.
2. `handleTabPress` in `CustomTabBarContainer.tsx` dispatches a root
   `CommonActions.reset`, remounting the tab tree. It fires when re-tapping the
   active tab *and* when leaving the Menu or Notifications tab — so a tab you
   never touched still gets rebuilt.

Symptom to recognise: state resets when the user comes back from the camera or
leaves Menu, but works fine while they stay put.

### Reducer-in-Zustand

When state already has a reducer, keep the reducer and move only its host. The
slice stores the state and exposes an **updater function**; the existing hook
keeps its `{ state, dispatch }` shape by composing the reducer itself, so call
sites do not change. `src/providers/MyObservationsContext.ts` is the worked
example; `src/providers/ExploreContext.tsx` has the same problem and has not
been converted.

```ts
// stores/createMyThingSlice.ts
myThing: initialMyThingState,
updateMyThing: updater => set( state => ( { myThing: updater( state.myThing ) } ) ),
```

- **The updater indirection is load-bearing.** If `stores/` imported the reducer
  from `providers/`, the two would require each other while `useStore` is still
  building its slices, and the slice could initialize as `undefined`.
- **Select `state` and `dispatch` separately**, never as one composite object —
  that allocates on every store change app-wide and re-renders the whole feature.
- **Keep high-frequency values out of the reducer state.** The My Observations
  map region is written on every pan; inside `myObservations` it would re-render
  every consumer of sort and search. It is a sibling field with its own setter,
  and components select a *derived boolean* (`myObservationsMapRegion !== null`)
  so they re-render only when it appears or disappears.

## Working with Realm objects in the React layer

The models were designed to flow **one direction, API → Realm**; the React
layer has to fend for itself on the way back out.

A live object can be invalidated underneath you by sync, a write, or a
deletion, and any access after that throws. Holding one in React, Zustand or
reducer state, or across an `await`, is a latent crash. `useCurrentUser`
(re-snapshot with `mapRealmToPojo` on every change) is the pattern to follow.
`.toJSON()` is not a substitute: it has mishandled `mapTo` fields often enough
that `Photo` and `Sound` override it.

### `mapTo`: read the schema key, never the `mapTo` value

Pre-schema-v3 fields pair a snake_case schema key with a camelCase `mapTo`
(`default_photo` → `defaultPhoto`). The `mapTo` value is only the column name
inside the Realm file; per Realm's `PropertySchema` docs, reads and writes use
the schema key and only *queries* accept either. So `taxon.defaultPhoto` on a
live `Taxon` is always `undefined`.

The myth persists because `filtered( "defaultPhoto.url != nil" )` works, test
fixtures hand-write `defaultPhoto`, and `RealmTaxon` in
`src/realmModels/types.d.ts` declares the camelCase names, so `tsc` accepts the
wrong read. Fields added after v3 have no `mapTo`.
