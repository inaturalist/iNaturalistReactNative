# API Layer

Wrapper functions in `src/api/` over `inaturalistjs`, with React Query hooks in
`src/sharedHooks/` on top. Instructions: `.claude/rules/api.md`. This doc is the
*why*.

## What a wrapper buys

`handleError` (`src/api/error.ts`) turns a failed request into an
`INatApiError` with a top-level `status`. `reactQueryRetry`
(`src/sharedHelpers/logging.js`) and callers branch on `error.status`, but a raw
`inatjs` error carries the status only on `error.response` — so a 404 from an
unwrapped call is retried instead of failing fast. `handleError` also sends 401s
and 429s to the remote log with `context.functionName`, stripping `api_token`
from `context.opts` first, which is why wrappers can pass `opts` as context.

## React Query hooks

`useAuthenticatedQuery` and `useAuthenticatedQueries` hold the query until the
async login check resolves, then inject the JWT. Raw `useQuery` fires first,
without a token. The authenticated hooks append auth state to the query key so a
signed-in and a signed-out cache never collide — which is also why an
exact-key cache call has to rebuild the key with `authenticatedQueryKey`.

`useAuthenticatedMutation` sets its own `onError` *before* spreading the
caller's options, so a caller's `onError` wins and the hook's 401 token refresh
and 429 logging never run. Callbacks passed to `mutate( vars, { onError } )`
run in addition to the hook's, so put UI handling there. Mutations have no
retry; a rate-limited mutation needs its own handling.

## Locale

The API answers in the account's language for a signed-in request and in English
for a signed-out one, and an explicit `locale` overrides the account setting.
So the app sends `locale` only when there is no current user.
`useAuthenticatedInfiniteQuery` does this itself; every other caller spreads
`...( !currentUser && { locale } )` into its params.

## Field filtering is not optional

Our users are frequently on slow or metered connections in the field, so an
unfiltered response — many times larger — is a user-visible cost, not a tidiness
question. Name exactly the fields a call needs, nested where the response is
nested (`default_photo: { url: true }`).
