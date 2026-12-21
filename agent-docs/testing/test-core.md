# Jest Setup Traps

Standards live in `.claude/rules/tests.md`. This doc covers what the global setup in
`jest.config.ts` does that a single test file never shows you. i18next is already initialized
for every file (`tests/initI18next.setup.js`), so a test does not need its own `initI18next()`.

## Realm

`tests/realm.setup.js` replaces `RealmContext` for every file: `useRealm` and `useObject` read one
in-memory `global.realm`, and `useQuery` always returns `[]`. A component that lists Realm data
renders empty, and a test asserting that something is absent passes without testing anything.

When the code under test reads through `useQuery`, copy the `// UNIQUE REALM SETUP` block that
spreads `makeRealmHooks( __filename )`, as `tests/integration/MyObservationsSimple.test.js` does,
and write through `global.mockRealms[__filename]`. Two limits of that stand-in
(`tests/helpers/uniqueRealm.js`): its `useQuery` handles only the `{ type, query }` form, and it
does not subscribe, so a write made after render does not re-render. Write before rendering.

`Local*` factories are plain Realm-shaped objects, some with `jest.fn()` stand-ins for model
methods; nothing is written to Realm. Code that queries Realm will not find them until you `realm.create` them.

## Factories

`factoria` deep-merges overrides with `deepmerge`, and calls every function it finds in them:

- `factory( "RemoteTaxon", { ancestor_ids: [10] } )` gives `[1, 2, 3, 10]`, because the default
  `[1, 2, 3]` is concatenated, not replaced.
- `factory( "LocalObservation", { needsSync: jest.fn( ( ) => false ) } )` stores `false`, not the
  mock, so `obs.needsSync( )` throws. Assign the stub after building:
  `{ ...factory( "LocalObservation" ), needsSync: jest.fn( ( ) => false ) }`.

## Zustand and MMKV

`__mocks__/zustand.ts` records each store's initial state, and `tests/jest.post-setup.js` restores
it after every test, so `useStore.setState( ... )` does not leak.

`zustandStorage.setItem` writes straight to MMKV. The store hydrated from MMKV when it was
imported, so a later `setItem` does not change store state; it reaches only code that calls
`zustandStorage.getItem` itself, such as `numOfUserObservations` in `AddObsButton`. MMKV is not
reset between tests, so a value set in one test is still there in the next.

## API

`tests/jest.setup.js` automocks `inaturalistjs` and gives a few endpoints a `makeResponse( )`
default. Every other endpoint resolves `undefined`. `jest.config.ts` sets neither `clearMocks` nor
`resetMocks`, so a `mockResolvedValue` from one test stays in force for the rest of the file, and
`jest.resetAllMocks( )` removes the setup defaults as well. Global `fetch` is not mocked
(`fetchMock.dontMock( )`); the few raw `fetch` callers hit the network unless a test mocks them.

## Mock taxa

For taxon fixtures reuse the IDs existing tests already use, so a failure message is
recognizable: 745 *Silphium perfoliatum* (Cup Plant), 746 *S. laciniatum* (Compass Plant), 747
*S. integrifolium*, 748 *S. terebinthinaceum*, 749 *S. asteriscus*, 750–754 *Opuntia* species.
