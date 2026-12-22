---
paths:
  - "**/src/components/**"
---

# Performance — measuring a list: `agent-docs/testing/scroll-benchmarking.md`

The React Compiler memoizes values and callbacks inside components and hooks, so an inline
object prop or `renderItem` is not a re-render bug here — except in a file marked
`"use no memo"` (`StandardCamera`, `FullPageWebView`) or a component the compiler silently
skips for breaking the rules of React. These are the costs it cannot remove.

- **Subscribe to fast-changing state in the list cell, not the list.** A list that selects
  upload progress or the upload queue re-renders every visible cell on each tick; each
  cell selects its own, with selectors that return primitives
  (`MyObservations/SmallGridObsItemContainer`). `ObservationsFlashList` still subscribes in
  the list; don't copy it.
- **Every `useStore` set writes to disk.** The `persist` middleware JSON-serializes the whole
  `partialize` result into MMKV, synchronously, on every set — persisted key or not. Keep
  store sets and direct MMKV writes off scroll, gesture, and camera-frame paths.
- **Read Realm in a component with `RealmContext`'s `useQuery`/`useObject`.** A
  `realm.objects(...)` in the render body never re-renders when the data changes, and the
  compiler caches it and anything chained onto it per `realm` instance, so
  `realm.objects( ... )[0]?.isValid( )` is computed once, not per render.
