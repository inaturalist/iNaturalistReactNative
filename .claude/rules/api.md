---
paths:
  - "**/src/api/**"
  - "**/src/sharedHooks/**"
  - "**/src/uploaders/**"
---

# API layer

Why each of these holds: `agent-docs/architecture/api-layer.md`. Upload pipeline:
`agent-docs/architecture/upload-system.md`.

## Wrappers in `src/api/`

- A wrapper's `catch` returns `handleError( e, { context: { functionName: "...", opts } } )`.
  That turns the failure into the `INatApiError` whose `status` retry and callers branch on.
- Pass an explicit `fields` object; reuse a set from `src/api/fields.ts` where one fits.
- A request that returns names passes `locale: i18n.language` only when signed out —
  `...( !currentUser && { locale } )`. Signed in, leave it out so the account's language wins.

## React Query hooks

- Use the `useAuthenticated*` hooks, or `useNonAuthenticatedQuery` for a public endpoint, not
  raw `useQuery`/`useQueries`/`useMutation`: they add the JWT and `reactQueryRetry`.
- The authenticated hooks append auth state to your key. `invalidateQueries` prefix-matches,
  so your key works; an exact-key call (`getQueryData`, `setQueryData`, `getQueryState`) on a
  `useAuthenticatedQuery` key must build it with `authenticatedQueryKey`.
- An `onError` in `useAuthenticatedMutation`'s options replaces the hook's own, which
  refreshes the JWT after a 401. Put UI error handling in `mutate( vars, { onError } )`.
  Mutations do not retry, a 429 included.

## Uploads

- The upload queue lives in Zustand (`createUploadObservationsSlice`), not in Realm. The Realm
  `QueueItem` model is an unrelated settings-sync queue used by `useWorkQueue`.
- There is no background upload task. An upload may continue briefly if the app is
  backgrounded mid-flight, but do not design a flow that assumes it completes.
