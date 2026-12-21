---
paths:
  - "**/src/components/**"
  - "**/src/realmModels/**"
---

# Performance

The React Compiler memoizes values and callbacks inside components and hooks, so an inline
object prop or `renderItem` is not a re-render bug here. These are the costs it cannot remove.
Measuring a list: `agent-docs/testing/scroll-benchmarking.md`.

- **No `realm.objects(...)` in a render body.** It re-runs every render. Use `RealmContext`'s
  `useQuery`/`useObject`, or query in an effect.
- **Every `useStore` set writes to disk.** The `persist` middleware JSON-serializes the whole
  `partialize` result into MMKV, synchronously, on every set — persisted key or not. Keep
  store sets and direct MMKV writes off scroll, gesture, and camera-frame paths.
- **A `useStore` selector that returns a new object or array** (`s => ( { a: s.a } )`,
  `s => s.list.filter( ... )`) re-renders on every store change. Select primitives, or wrap
  the selector in `useShallow`.
- **Request a bounded photo size.** API photo URLs are the `square` size;
  `Photo.displayMediumPhoto`/`displayLargePhoto` swap in a bigger one. Never `original` in a
  list — that is a multi-megabyte download per row.
- **`react-native-fs` promises all serialize on one native thread.** Fanning out concurrent
  file reads, writes or unlinks queues them rather than parallelizing, and starves other
  filesystem work while it drains.
