---
paths:
  - "**/src/api/**"
  - "**/src/sharedHooks/**"
  - "**/src/uploaders/**"
---

# API layer

## Requests

- Pass an explicit `fields` object; reuse a set from `src/api/fields.ts` where one fits. Not
  every existing wrapper does, so don't copy one that doesn't.
- A request that returns names passes `locale: i18n.language` only when signed out —
  `...( !currentUser && { locale } )`. Signed in, leave it out so the account's language wins.
  `useAuthenticatedInfiniteQuery` sets `locale` only on the query function's first argument,
  so it reaches the request only if you spread that argument into the API params.
  `useInfiniteScroll` and its siblings drop it; pass `locale` in their params yourself.

## React Query hooks

- Use the `useAuthenticated*` hooks, or `useNonAuthenticatedQuery` (the default export of
  `sharedHooks/useQuery.ts`) for a public endpoint, not raw `useQuery`/`useQueries`/
  `useMutation`: they add the JWT and `reactQueryRetry`.
- An `onError` in `useAuthenticatedMutation`'s options replaces the hook's own, which
  refreshes the JWT after a 401. Put UI error handling in `mutate( vars, { onError } )`.
  Mutations do not retry, a 429 included.
