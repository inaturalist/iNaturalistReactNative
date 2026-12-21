---
paths:
  - "**/src/realmModels/**"
  - "**/src/stores/**"
---

# Realm and Zustand — rationale in `agent-docs/architecture/realm-and-zustand.md`

## Changing a Realm schema

- Any schema change bumps `schemaVersion` in `src/realmModels/index.ts`; forgetting it crashes
  on launch for every user who already has data. Add a version-gated branch to `migration`
  only when existing data must be transformed — additive changes need none.
- `Observation.mapObservationForUpload` is an allow-list. A new field the server needs is not
  uploaded until you add it there.

## Reading and writing Realm objects

- Convert a Realm object to a plain object before storing it in React or Zustand state,
  crossing an `await`, or passing it deep into children. Use the model's
  `static mapRealmToPojo(...)`, adding one if the model lacks it; `.toJSON()` is not a
  substitute.
- Guard every use of a live object with `.isValid()`; a hook returning live `Results` leaves
  conversion to you.
- Read and write a `mapTo` property by its schema key (`default_photo`), never by its `mapTo`
  value (`defaultPhoto`, the on-disk column name), which is always `undefined` on a live
  object. Queries accept either, and `RealmTaxon` in `types.d.ts` declares the camelCase
  names, so neither a query nor `tsc` catches the wrong read.

## Zustand slices

- Register a new slice in **both** places in `src/stores/useStore.ts`: its interface in
  `StoreState` and its creator in the `slices` array. The merge is cast `as StoreState`, so
  `tsc` does not notice a slice that is typed but missing from the array. Slices share one
  flat namespace; prefix or nest new keys.
- Only add to `partialize` when state must survive a cold launch; it is JSON-serialized, so a
  `Set` or `Map` cannot be persisted.
- State that must survive a trip to the camera or ObsEdit, or a tab reset, goes in a slice.
- The upload queue is Zustand state (`createUploadObservationsSlice`). The Realm `QueueItem`
  model is an unrelated settings-sync queue used by `useWorkQueue`.
